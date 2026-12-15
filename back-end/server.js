require("dotenv").config();

const bcrypt = require("bcryptjs");
const crypto = require("crypto");
const express = require("express");
const session = require("express-session");
const mysql = require("mysql2/promise");
const path = require("path");
const { createBuildingRepository } = require("./buildings");
const { createChatHandler } = require("./chat");
const { createProjectRepository } = require("./projects");
const { createRateLimiter } = require("./rateLimiter");

const app = express();
const projectRoot = path.resolve(__dirname, "..");
const port = Number(process.env.PORT || 3000);
const sessionLifetimeMs = 12 * 60 * 60 * 1000;
const rememberedSessionLifetimeMs = 30 * 24 * 60 * 60 * 1000;

const pool = mysql.createPool({
  host: process.env.DB_HOST || "localhost",
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER || "root",
  password: process.env.DB_PASSWORD || "",
  database: process.env.DB_NAME || "website_db",
  waitForConnections: true,
  connectionLimit: 10,
  charset: "utf8mb4",
});

app.disable("x-powered-by");
app.use(express.json({ limit: "10kb" }));
app.use(
  session({
    name: "aluminium_session",
    secret:
      process.env.SESSION_SECRET || crypto.randomBytes(32).toString("hex"),
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      maxAge: sessionLifetimeMs,
    },
  }),
);

function publicUser(user) {
  return {
    id: user.id,
    email: user.email,
    name: user.name,
    role: user.role || "user",
  };
}

// Built React forside (run `npm run build` in frontend/forside). Serves / and /assets/*.
app.use(express.static(path.join(projectRoot, "frontend", "forside", "dist")));

app.get("/login", (request, response) => {
  response.redirect("/login.html");
});

app.get("/register", (request, response) => {
  response.redirect("/register.html");
});

app.get("/login.html", (request, response) => {
  response.sendFile(path.join(projectRoot, "frontend", "login.html"));
});

app.get("/prosjektD", (request, response) => {
  response.sendFile(
    path.join(projectRoot, "frontend", "prosjektD", "index.html"),
  );
});

// Built React app (run `npm run build` in frontend/prosjektA). Vite base is /prosjektA/.
app.use(
  "/prosjektA",
  express.static(path.join(projectRoot, "frontend", "prosjektA", "dist")),
);

app.use(
  "/prosjektB",
  express.static(path.join(projectRoot, "frontend", "prosjektB", "dist")),
);

app.get("/register.html", (request, response) => {
  response.sendFile(path.join(projectRoot, "frontend", "register.html"));
});

app.get("/MAIN.html", (request, response) => {
  response.sendFile(path.join(projectRoot, "MAIN.html"));
});

app.get("/back-end/login.js", (request, response) => {
  response.sendFile(path.join(__dirname, "login.js"));
});

app.get("/back-end/register.js", (request, response) => {
  response.sendFile(path.join(__dirname, "register.js"));
});

app.use("/frontend", express.static(path.join(projectRoot, "frontend")));
app.use("/bilder", express.static(path.join(projectRoot, "bilder")));

const chatRateLimit = createRateLimiter({
  maxRequests: Number(process.env.CHAT_RATE_LIMIT || 200),
  windowMs: 60 * 60 * 1000,
  message: "Du har sendt for mange meldinger. Prøv igjen senere.",
});

const projectRepository = createProjectRepository(pool);

app.get("/api/projects", async (request, response) => {
  try {
    response.json({ projects: await projectRepository.listProjects() });
  } catch (error) {
    console.error("Kunne ikke hente prosjekter:", error);
    response.status(500).json({ error: "Kunne ikke hente prosjektene." });
  }
});

const buildingRepository = createBuildingRepository(pool);

app.get("/api/buildings/:projectId", async (request, response) => {
  try {
    const building = await buildingRepository.getBuilding(
      request.params.projectId,
    );
    if (!building) {
      response.status(404).json({ error: "Fant ikke prosjektet." });
      return;
    }
    response.json(building);
  } catch (error) {
    console.error("Kunne ikke hente bygget:", error);
    response.status(500).json({ error: "Kunne ikke hente bygget." });
  }
});

app.post(
  "/api/chat",
  chatRateLimit,
  createChatHandler({ listProjects: projectRepository.listProjects }),
);

app.post("/api/register", async (request, response) => {
  const body = request.body || {};
  const name = typeof body.name === "string" ? body.name.trim() : "";
  const email =
    typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  const password = typeof body.password === "string" ? body.password : "";

  if (!name || name.length > 100 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    response
      .status(400)
      .json({ error: "Skriv inn gyldig navn og e-postadresse." });
    return;
  }
  if (password.length < 6 || Buffer.byteLength(password, "utf8") > 72) {
    response
      .status(400)
      .json({ error: "Passordet må være mellom 6 og 72 tegn." });
    return;
  }

  let connection;
  try {
    const passwordHash = await bcrypt.hash(password, 12);
    connection = await pool.getConnection();
    await connection.beginTransaction();

    const userId = crypto.randomUUID();
    await connection.execute(
      "INSERT INTO users (authUid, id, email, name, password_hash, created_at) VALUES (?, ?, ?, ?, ?, CURRENT_TIMESTAMP)",
      [crypto.randomUUID(), userId, email, name, passwordHash],
    );
    await connection.execute(
      "INSERT INTO roles (id, userId, roleName) VALUES (?, ?, ?)",
      [crypto.randomUUID(), userId, "user"],
    );

    await connection.commit();
    response.status(201).json({ message: "Brukeren ble registrert." });
  } catch (error) {
    if (connection) {
      try {
        await connection.rollback();
      } catch (rollbackError) {
        console.error(
          "Kunne ikke rulle tilbake registreringstransaksjonen:",
          rollbackError,
        );
      }
    }

    if (error.code === "ER_DUP_ENTRY") {
      response
        .status(409)
        .json({ error: "En bruker med denne e-postadressen finnes allerede." });
      return;
    }

    console.error("Registrering feilet:", error);
    response.status(500).json({ error: "Kunne ikke lagre brukeren i MySQL." });
  } finally {
    if (connection) {
      connection.release();
    }
  }
});

app.post("/api/login", async (request, response) => {
  const body = request.body || {};
  const email =
    typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  const password = typeof body.password === "string" ? body.password : "";

  try {
    const [users] = await pool.execute(
      `SELECT id, email, name, password_hash,
        COALESCE(
          (SELECT roleName FROM roles WHERE roles.userId = users.id ORDER BY roleName LIMIT 1),
          'user'
        ) AS role
       FROM users WHERE email = ? LIMIT 1`,
      [email],
    );
    const user = users[0];

    if (
      !user ||
      !user.password_hash ||
      !(await bcrypt.compare(password, user.password_hash))
    ) {
      response.status(401).json({ error: "Feil e-post eller passord." });
      return;
    }

    const remembered = body.remember === true;
    const lifetime = remembered
      ? rememberedSessionLifetimeMs
      : sessionLifetimeMs;
    await new Promise((resolve, reject) => {
      request.session.regenerate((error) =>
        error ? reject(error) : resolve(),
      );
    });
    request.session.user = publicUser(user);
    request.session.cookie.maxAge = lifetime;
    await new Promise((resolve, reject) => {
      request.session.save((error) => (error ? reject(error) : resolve()));
    });
    response.json({ user: publicUser(user) });
  } catch (error) {
    console.error("Innlogging feilet:", error);
    response
      .status(500)
      .json({ error: "Kunne ikke koble til MySQL-databasen." });
  }
});

app.get("/api/me", async (request, response) => {
  if (!request.session.user) {
    response.status(401).json({ error: "Du er ikke logget inn." });
    return;
  }

  response.json({ user: request.session.user });
});

app.post("/api/logout", async (request, response) => {
  request.session.destroy((error) => {
    if (error) {
      console.error("Utlogging feilet:", error);
      response.status(500).json({ error: "Kunne ikke logge ut." });
      return;
    }

    response.clearCookie("aluminium_session", {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
    });
    response.json({ message: "Du er logget ut." });
  });
});

app.use((request, response) => {
  response.status(404).json({ error: "Fant ikke endepunktet." });
});

async function startServer() {
  try {
    await pool.query("SELECT 1");
    app.listen(port, () => {
      console.log(`Serveren kjører på http://localhost:${port}`);
    });
  } catch (error) {
    console.error(
      "Kunne ikke starte. Kontroller at MySQL kjører og .env er riktig:",
      error.message,
    );
    process.exitCode = 1;
    await pool.end();
  }
}

startServer();

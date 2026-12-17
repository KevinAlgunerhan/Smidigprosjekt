require("dotenv").config();

const bcrypt = require("bcryptjs");
const express = require("express");
const session = require("express-session");
const path = require("path");
const { createBuildingRepository } = require("./buildings");
const { createChatHandler } = require("./chat");
const { createAdminRepository } = require("./admin");
const {
  createInterestRepository,
  DuplicateInterestError,
  InvalidInterestError,
  UnknownProjectError,
} = require("./interests");
const { createProfileRepository } = require("./profile");
const { ensureDefaultAdmin } = require("./seedAdmin");
const { defaultDatabaseFile, openDatabase } = require("./database");
const { createProjectRepository } = require("./projects");
const { createRateLimiter } = require("./rateLimiter");
const { loadSessionSecret, SqliteSessionStore } = require("./sessionStore");
const {
  createUserRepository,
  DuplicateEmailError,
  InvalidUserError,
  ProtectedUserError,
  UserNotFoundError,
} = require("./users");
const {
  createWishRepository,
  InvalidWishesError,
  WishListLockedError,
} = require("./wishes");

const app = express();
const projectRoot = path.resolve(__dirname, "..");
const port = Number(process.env.PORT || 3000);
const sessionLifetimeMs = 12 * 60 * 60 * 1000;
const rememberedSessionLifetimeMs = 30 * 24 * 60 * 60 * 1000;

const databaseFile = defaultDatabaseFile();

let database;
try {
  database = openDatabase(databaseFile);
} catch (error) {
  console.error("Kunne ikke åpne databasen:", error.message);
  process.exit(1);
}

app.disable("x-powered-by");
app.use(express.json({ limit: "10kb" }));
// Svar fra /api gjelder en bestemt bruker og skal aldri mellomlagres av nettleseren.
app.use("/api", (request, response, next) => {
  response.set("Cache-Control", "no-store");
  next();
});
app.use(
  session({
    name: "aluminium_session",
    secret: loadSessionSecret(database),
    store: new SqliteSessionStore(database),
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

// Built React app (run `npm run build` in frontend/prosjektC). Vite base is /prosjektC/.
app.use(
  "/prosjektC",
  express.static(path.join(projectRoot, "frontend", "prosjektC", "dist")),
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

// «Meld interesse» krever ikke innlogging, så det har egen hastighetsgrense mot spam.
const interestRateLimit = createRateLimiter({
  maxRequests: Number(process.env.INTEREST_RATE_LIMIT || 20),
  windowMs: 60 * 60 * 1000,
  message: "Du har sendt for mange forespørsler. Prøv igjen senere.",
});

const projectRepository = createProjectRepository(database);
const interestRepository = createInterestRepository(database);

// Innlogget bruker: navn, e-post og telefon hentes fra kontoen (aldri fra klienten), så
// ingen skjema trengs. Mangler kontoen telefon, må den sendes med og lagres på kontoen.
// Gjest: alt kommer fra skjemaet og valideres.
function buildInterestInput(request) {
  const body = request.body ?? {};
  const account = request.session.user
    ? userRepository.getAccount(request.session.user.id)
    : null;
  if (!account) return { input: body, options: {} };

  const phone = account.phone || userRepository.setPhone(request.session.user.id, body.phone);
  return {
    input: { projectId: body.projectId, fullName: account.name, email: account.email, phone },
    options: { fromAccount: true },
  };
}

app.post("/api/interest", interestRateLimit, (request, response) => {
  if (isAdminRequest(request)) {
    response.status(403).json({ error: "Admin kan ikke melde interesse." });
    return;
  }
  try {
    const { input, options } = buildInterestInput(request);
    interestRepository.register(input, options);
    response.status(201).json({ message: "Takk! Vi har mottatt interessen din." });
  } catch (error) {
    if (error instanceof InvalidInterestError || error instanceof InvalidUserError) {
      response.status(400).json({ error: error.message });
    } else if (error instanceof UnknownProjectError) {
      response.status(404).json({ error: error.message });
    } else if (error instanceof DuplicateInterestError) {
      response.status(409).json({ error: error.message });
    } else {
      console.error("Kunne ikke lagre interesse:", error);
      response.status(500).json({ error: "Kunne ikke sende inn. Prøv igjen senere." });
    }
  }
});

app.get("/api/projects", (request, response) => {
  try {
    response.json({ projects: projectRepository.listProjects() });
  } catch (error) {
    console.error("Kunne ikke hente prosjekter:", error);
    response.status(500).json({ error: "Kunne ikke hente prosjektene." });
  }
});

const buildingRepository = createBuildingRepository(database);

app.get("/api/buildings/:projectId", (request, response) => {
  try {
    const building = buildingRepository.getBuilding(request.params.projectId);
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

const wishRepository = createWishRepository(database);
const SQLITE_CONSTRAINT_FOREIGNKEY = 787;

function requireLogin(request, response, next) {
  if (!request.session.user) {
    response.status(401).json({ error: "Du er ikke logget inn." });
    return;
  }
  next();
}

// Kjører en ønskeoperasjon for innlogget bruker og oversetter kjente feil.
function handleWishRequest(operation) {
  return (request, response) => {
    try {
      response.json(operation(request.session.user.id, request.body));
    } catch (error) {
      if (error instanceof InvalidWishesError) {
        response.status(400).json({ error: error.message });
      } else if (error instanceof WishListLockedError) {
        response.status(409).json({ error: error.message });
      } else if (error?.errcode === SQLITE_CONSTRAINT_FOREIGNKEY) {
        // Brukeren i sesjonen finnes ikke lenger i databasen.
        response.status(401).json({ error: "Logg inn på nytt." });
      } else {
        console.error("Boligønsker feilet:", error);
        response.status(500).json({ error: "Kunne ikke behandle boligønskene." });
      }
    }
  };
}

// Admin håndterer kunder og skal ikke selv legge inn boligønsker eller melde interesse.
function forbidAdmin(message) {
  return (request, response, next) => {
    if (isAdminRequest(request)) {
      response.status(403).json({ error: message });
      return;
    }
    next();
  };
}
const adminCannotWish = forbidAdmin("Admin kan ikke legge inn boligønsker.");

app.get(
  "/api/wishes",
  requireLogin,
  handleWishRequest((userId) => wishRepository.getWishList(userId)),
);
app.put(
  "/api/wishes",
  requireLogin,
  adminCannotWish,
  handleWishRequest((userId, body) =>
    wishRepository.replaceWishes(userId, body?.wishes),
  ),
);
app.post(
  "/api/wishes/confirm",
  requireLogin,
  adminCannotWish,
  handleWishRequest((userId) => wishRepository.confirmWishes(userId)),
);
app.post(
  "/api/wishes/reset",
  requireLogin,
  adminCannotWish,
  handleWishRequest((userId) => wishRepository.resetWishes(userId)),
);

// ---------- Min side ----------
const profileRepository = createProfileRepository(database);

app.get("/api/profile", requireLogin, (request, response) => {
  try {
    const profile = profileRepository.getProfile(request.session.user.id);
    if (!profile) {
      response.status(401).json({ error: "Logg inn på nytt." });
      return;
    }
    response.json({ profile: { ...profile, isAdmin: isAdminRequest(request) } });
  } catch (error) {
    console.error("Kunne ikke hente profilen:", error);
    response.status(500).json({ error: "Kunne ikke hente profilen." });
  }
});

// ---------- Admin ----------
// Standard er nei: både sidene og API-et krever innlogging OG admin-rolle, som
// leses fra databasen for hver forespørsel (ikke fra sesjonen).
const adminRepository = createAdminRepository(database);
const userRepository = createUserRepository(database);

function isAdminRequest(request) {
  return Boolean(
    request.session.user && adminRepository.isAdmin(request.session.user.id),
  );
}

function requireAdminPage(request, response, next) {
  if (!request.session.user) {
    response.redirect("/login.html");
    return;
  }
  if (!isAdminRequest(request)) {
    response.redirect("/");
    return;
  }
  next();
}

function requireAdmin(request, response, next) {
  if (!request.session.user) {
    response.status(401).json({ error: "Du er ikke logget inn." });
    return;
  }
  if (!isAdminRequest(request)) {
    response.status(403).json({ error: "Du har ikke tilgang." });
    return;
  }
  next();
}

// Min side er for kunder. Gjester sendes til innlogging, admin til dashbordet.
app.get("/min-side", (request, response) => {
  if (!request.session.user) {
    response.redirect("/login.html");
    return;
  }
  if (isAdminRequest(request)) {
    response.redirect("/admin");
    return;
  }
  response.sendFile(path.join(projectRoot, "frontend", "min-side", "index.html"));
});

app.get("/admin", requireAdminPage, (request, response) => {
  response.sendFile(path.join(projectRoot, "frontend", "admin", "index.html"));
});

app.get("/admin/varsler", requireAdminPage, (request, response) => {
  response.sendFile(path.join(projectRoot, "frontend", "admin", "varsler.html"));
});

function handleAdminRequest(operation) {
  return (request, response) => {
    try {
      response.json(operation(request));
    } catch (error) {
      console.error("Admin-forespørsel feilet:", error);
      response.status(500).json({ error: "Kunne ikke hente data." });
    }
  };
}

app.get(
  "/api/admin/summary",
  requireAdmin,
  handleAdminRequest(() => {
    const summary = adminRepository.getSummary();
    const interestsByProject = interestRepository.countsByProject();
    return {
      ...summary,
      // «Uleste varsler» = uleste boligønsker + uleste interessemeldinger.
      unread: summary.unread + interestRepository.unreadCount(),
      interests: interestsByProject.reduce((sum, project) => sum + project.count, 0),
      interestsByProject,
    };
  }),
);
app.get(
  "/api/admin/interests",
  requireAdmin,
  handleAdminRequest(() => ({ interests: interestRepository.list() })),
);
app.post("/api/admin/interests/:id/seen", requireAdmin, (request, response) => {
  try {
    if (!interestRepository.markSeen(request.params.id)) {
      response.status(404).json({ error: "Fant ikke meldingen." });
      return;
    }
    response.json({ ok: true });
  } catch (error) {
    console.error("Kunne ikke markere interesse:", error);
    response.status(500).json({ error: "Kunne ikke lagre." });
  }
});
app.get(
  "/api/admin/customers",
  requireAdmin,
  handleAdminRequest(() => ({ customers: adminRepository.listCustomers() })),
);
app.get(
  "/api/admin/notifications",
  requireAdmin,
  handleAdminRequest(() => ({
    notifications: adminRepository.listNotifications(),
  })),
);
app.get("/admin/brukere", requireAdminPage, (request, response) => {
  response.sendFile(path.join(projectRoot, "frontend", "admin", "brukere.html"));
});

app.post("/api/admin/users", requireAdmin, async (request, response) => {
  try {
    const user = await userRepository.createCustomer(request.body);
    response.status(201).json({ user });
  } catch (error) {
    if (respondToUserError(error, response)) return;
    console.error("Admin kunne ikke opprette bruker:", error);
    response.status(500).json({ error: "Kunne ikke lagre brukeren." });
  }
});

app.delete("/api/admin/users/:userId", requireAdmin, (request, response) => {
  try {
    userRepository.deleteCustomer(request.params.userId);
    response.json({ ok: true });
  } catch (error) {
    if (respondToUserError(error, response)) return;
    console.error("Admin kunne ikke slette bruker:", error);
    response.status(500).json({ error: "Kunne ikke slette brukeren." });
  }
});

app.post("/api/admin/notifications/:userId/seen", requireAdmin, (request, response) => {
  try {
    if (!adminRepository.markNotificationSeen(request.params.userId)) {
      response.status(404).json({ error: "Fant ikke varselet." });
      return;
    }
    response.json({ ok: true });
  } catch (error) {
    console.error("Kunne ikke markere varselet:", error);
    response.status(500).json({ error: "Kunne ikke lagre." });
  }
});

// Oversetter kjente brukerfeil til HTTP-svar. Returnerer false for ukjente feil.
function respondToUserError(error, response) {
  if (error instanceof InvalidUserError) {
    response.status(400).json({ error: error.message });
  } else if (error instanceof DuplicateEmailError) {
    response.status(409).json({ error: error.message });
  } else if (error instanceof UserNotFoundError) {
    response.status(404).json({ error: error.message });
  } else if (error instanceof ProtectedUserError) {
    // 409, ikke 403: admin-sidene tolker 403 som «du har mistet tilgangen».
    response.status(409).json({ error: error.message });
  } else {
    return false;
  }
  return true;
}

app.post("/api/register", async (request, response) => {
  try {
    await userRepository.createCustomer(request.body);
    response.status(201).json({ message: "Brukeren ble registrert." });
  } catch (error) {
    if (respondToUserError(error, response)) return;
    console.error("Registrering feilet:", error);
    response.status(500).json({ error: "Kunne ikke lagre brukeren." });
  }
});

app.post("/api/login", async (request, response) => {
  const body = request.body || {};
  const email =
    typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  const password = typeof body.password === "string" ? body.password : "";

  try {
    const user = database
      .prepare(
        `SELECT id, email, name, password_hash,
          COALESCE(
            (SELECT roleName FROM roles WHERE roles.userId = users.id ORDER BY roleName LIMIT 1),
            'user'
          ) AS role
         FROM users WHERE email = ? LIMIT 1`,
      )
      .get(email);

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
    response.status(500).json({ error: "Kunne ikke lese fra databasen." });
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

async function start() {
  // Mislykkes opprettelsen av standard admin, skal serveren likevel starte.
  try {
    await ensureDefaultAdmin(userRepository);
  } catch (error) {
    console.error("Kunne ikke opprette standard admin:", error.message);
  }

  app.listen(port, () => {
    console.log(`Serveren kjører på http://localhost:${port}`);
    console.log(`Database: ${databaseFile}`);
  });
}

start();

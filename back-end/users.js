// Oppretting og sletting av brukere. Samme regler brukes av selvregistrering
// (POST /api/register) og av admin (POST/DELETE /api/admin/users).
const bcrypt = require("bcryptjs");
const crypto = require("crypto");
const { ADMIN_ROLE } = require("./admin");
const { isUniqueViolation, runInTransaction } = require("./database");

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MAX_NAME_LENGTH = 100;
const MIN_PASSWORD_LENGTH = 6;
const MAX_PASSWORD_BYTES = 72; // bcrypt ignorerer alt etter 72 byte
const BCRYPT_ROUNDS = 12;

class InvalidUserError extends Error {}
class DuplicateEmailError extends Error {
  constructor() {
    super("En bruker med denne e-postadressen finnes allerede.");
  }
}
class UserNotFoundError extends Error {
  constructor() {
    super("Fant ikke brukeren.");
  }
}
class ProtectedUserError extends Error {
  constructor() {
    super("Admin-brukere kan ikke slettes her.");
  }
}

// Klientdata er ikke betrodd: valideres her, uavhengig av nettsidens skjema.
function parseNewUser(body) {
  const name = typeof body?.name === "string" ? body.name.trim() : "";
  const email =
    typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";
  const password = typeof body?.password === "string" ? body.password : "";

  if (!name || name.length > MAX_NAME_LENGTH || !EMAIL_PATTERN.test(email)) {
    throw new InvalidUserError("Skriv inn gyldig navn og e-postadresse.");
  }
  if (
    password.length < MIN_PASSWORD_LENGTH ||
    Buffer.byteLength(password, "utf8") > MAX_PASSWORD_BYTES
  ) {
    throw new InvalidUserError("Passordet må være mellom 6 og 72 tegn.");
  }
  return { name, email, password };
}

function createUserRepository(database) {
  async function createUser(input, roleName) {
    const { name, email, password } = parseNewUser(input);
    const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);
    const userId = crypto.randomUUID();

    try {
      runInTransaction(database, () => {
        database
          .prepare(
            "INSERT INTO users (authUid, id, email, name, password_hash, created_at) VALUES (?, ?, ?, ?, ?, CURRENT_TIMESTAMP)",
          )
          .run(crypto.randomUUID(), userId, email, name, passwordHash);
        database
          .prepare("INSERT INTO roles (id, userId, roleName) VALUES (?, ?, ?)")
          .run(crypto.randomUUID(), userId, roleName);
      });
    } catch (error) {
      if (isUniqueViolation(error)) throw new DuplicateEmailError();
      throw error;
    }

    return { id: userId, name, email };
  }

  // Vanlig kunde (rolle «user»). Brukes av registrering og av admin-siden.
  const createCustomer = (input) => createUser(input, "user");

  // Admin. Ikke tilgjengelig fra noe API: bare fra serveroppstart (seedAdmin.js).
  const createAdmin = (input) => createUser(input, ADMIN_ROLE);

  function emailExists(email) {
    return Boolean(
      database.prepare("SELECT 1 FROM users WHERE email = ?").get(email),
    );
  }

  // Sletter en kunde. Ønsker, varsler og roller følger med (ON DELETE CASCADE),
  // og innloggingssesjonene fjernes så kunden logges ut med en gang.
  function deleteCustomer(userId) {
    const user = database.prepare("SELECT id FROM users WHERE id = ?").get(userId);
    if (!user) throw new UserNotFoundError();

    const isAdmin = database
      .prepare("SELECT 1 FROM roles WHERE userId = ? AND roleName = ?")
      .get(userId, ADMIN_ROLE);
    if (isAdmin) throw new ProtectedUserError();

    runInTransaction(database, () => {
      database.prepare("DELETE FROM users WHERE id = ?").run(userId);
      database
        .prepare("DELETE FROM sessions WHERE json_extract(data, '$.user.id') = ?")
        .run(userId);
    });
  }

  return { createCustomer, createAdmin, deleteCustomer, emailExists };
}

module.exports = {
  createUserRepository,
  InvalidUserError,
  DuplicateEmailError,
  UserNotFoundError,
  ProtectedUserError,
};

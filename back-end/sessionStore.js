// Sesjonslager i SQLite, slik at innlogging overlever omstart av serveren.
const crypto = require("crypto");
const session = require("express-session");

const SESSION_SECRET_NAME = "session_secret";
const DEFAULT_LIFETIME_MS = 12 * 60 * 60 * 1000;
const PRUNE_INTERVAL_MS = 15 * 60 * 1000;

function expiryOf(sessionData) {
  const expires = sessionData?.cookie?.expires;
  const time = expires ? new Date(expires).getTime() : NaN;
  return Number.isFinite(time) ? time : Date.now() + DEFAULT_LIFETIME_MS;
}

class SqliteSessionStore extends session.Store {
  constructor(database) {
    super();
    this.database = database;
    this.pruneExpired();
    setInterval(() => this.pruneExpired(), PRUNE_INTERVAL_MS).unref();
  }

  pruneExpired() {
    this.database.prepare("DELETE FROM sessions WHERE expiresAt <= ?").run(Date.now());
  }

  get(sid, callback) {
    try {
      const row = this.database
        .prepare("SELECT data FROM sessions WHERE sid = ? AND expiresAt > ?")
        .get(sid, Date.now());
      callback(null, row ? JSON.parse(row.data) : null);
    } catch (error) {
      callback(error);
    }
  }

  set(sid, sessionData, callback) {
    try {
      this.database
        .prepare(
          `INSERT INTO sessions (sid, data, expiresAt) VALUES (?, ?, ?)
           ON CONFLICT(sid) DO UPDATE SET data = excluded.data, expiresAt = excluded.expiresAt`,
        )
        .run(sid, JSON.stringify(sessionData), expiryOf(sessionData));
      callback(null);
    } catch (error) {
      callback(error);
    }
  }

  // Forlenger sesjonen når nettleseren er aktiv.
  touch(sid, sessionData, callback) {
    try {
      this.database
        .prepare("UPDATE sessions SET expiresAt = ? WHERE sid = ?")
        .run(expiryOf(sessionData), sid);
      callback(null);
    } catch (error) {
      callback(error);
    }
  }

  destroy(sid, callback) {
    try {
      this.database.prepare("DELETE FROM sessions WHERE sid = ?").run(sid);
      callback(null);
    } catch (error) {
      callback(error);
    }
  }
}

// SESSION_SECRET i .env har forrang. Ellers lages en tilfeldig nøkkel én gang og
// lagres i databasen. Endrer nøkkelen seg ved hver oppstart, blir alle
// eksisterende innloggingskapsler ugyldige.
function loadSessionSecret(database) {
  if (process.env.SESSION_SECRET) {
    return process.env.SESSION_SECRET;
  }

  const existing = database
    .prepare("SELECT value FROM app_secrets WHERE name = ?")
    .get(SESSION_SECRET_NAME);
  if (existing) {
    return existing.value;
  }

  const generated = crypto.randomBytes(32).toString("hex");
  database
    .prepare("INSERT OR IGNORE INTO app_secrets (name, value) VALUES (?, ?)")
    .run(SESSION_SECRET_NAME, generated);
  return database
    .prepare("SELECT value FROM app_secrets WHERE name = ?")
    .get(SESSION_SECRET_NAME).value;
}

module.exports = { SqliteSessionStore, loadSessionSecret };

// SQLite-databasen (Node sin innebygde node:sqlite, krever Node 22.13 eller nyere).
// Skjemaet i database/schema.sql kjøres ved hver oppstart og er trygt å kjøre om igjen.
const fs = require("fs");
const path = require("path");
const { DatabaseSync } = require("node:sqlite");

const schemaPath = path.join(__dirname, "..", "database", "schema.sql");

// Databasefilen: DB_FILE i .env, ellers database/aluminium.db i prosjektmappen.
function defaultDatabaseFile() {
  return (
    process.env.DB_FILE ||
    path.join(__dirname, "..", "database", "aluminium.db")
  );
}

// SQLITE_CONSTRAINT_UNIQUE: brukes for å skille «finnes allerede» fra andre feil.
const SQLITE_CONSTRAINT_UNIQUE = 2067;

function openDatabase(filePath) {
  if (filePath !== ":memory:") {
    fs.mkdirSync(path.dirname(filePath), { recursive: true });
  }

  const database = new DatabaseSync(filePath);
  // Fremmednøkler er av som standard i SQLite; uten dette virker ikke ON DELETE CASCADE.
  database.exec("PRAGMA foreign_keys = ON; PRAGMA journal_mode = WAL;");
  database.exec(fs.readFileSync(schemaPath, "utf8"));
  return database;
}

// Alt-eller-ingenting. `work` må være synkron: ingen await mellom BEGIN og COMMIT,
// ellers kan en annen forespørsel havne midt i transaksjonen.
function runInTransaction(database, work) {
  database.exec("BEGIN");
  try {
    const result = work();
    database.exec("COMMIT");
    return result;
  } catch (error) {
    try {
      database.exec("ROLLBACK");
    } catch (rollbackError) {
      console.error("Kunne ikke rulle tilbake transaksjonen:", rollbackError);
    }
    throw error;
  }
}

const isUniqueViolation = (error) => error?.errcode === SQLITE_CONSTRAINT_UNIQUE;

module.exports = {
  defaultDatabaseFile,
  openDatabase,
  runInTransaction,
  isUniqueViolation,
};

// Gjør en eksisterende bruker til admin:  npm run make-admin -- epost@eksempel.no
// Admin kan ikke opprettes via registrering eller nettsiden, bare herfra, fra
// maskinen der databasen ligger.
require("dotenv").config();

const crypto = require("crypto");
const { ADMIN_ROLE } = require("./admin");
const { defaultDatabaseFile, openDatabase } = require("./database");

const email = (process.argv[2] ?? "").trim().toLowerCase();
if (!email) {
  console.error("Bruk: npm run make-admin -- epost@eksempel.no");
  process.exit(1);
}

const database = openDatabase(defaultDatabaseFile());
const user = database
  .prepare("SELECT id, name FROM users WHERE email = ?")
  .get(email);

if (!user) {
  console.error(
    `Fant ingen bruker med e-post ${email}. Registrer brukeren på nettsiden først.`,
  );
  process.exit(1);
}

const result = database
  .prepare("INSERT OR IGNORE INTO roles (id, userId, roleName) VALUES (?, ?, ?)")
  .run(crypto.randomUUID(), user.id, ADMIN_ROLE);

console.log(
  result.changes > 0
    ? `${user.name} (${email}) er nå admin. Logg inn på nytt for å komme til dashbordet.`
    : `${user.name} (${email}) var allerede admin.`,
);

// Oppretter en standard admin første gang serveren starter, slik at en ny person
// kan logge rett inn på /admin uten ekstra steg. Finnes brukeren fra før, gjør
// den ingenting (passord og rolle røres ikke).
//
// Standard: admin@test.no / test123. Bytt med ADMIN_EMAIL og ADMIN_PASSWORD i .env.
// Et kjent standardpassord er bare ment for lokal utvikling, derfor lages ingen
// admin automatisk i produksjon (NODE_ENV=production) med mindre ADMIN_PASSWORD er satt.
const { DuplicateEmailError } = require("./users");

const DEFAULT_ADMIN_EMAIL = "admin@test.no";
const DEFAULT_ADMIN_PASSWORD = "test123";
const ADMIN_NAME = "Admin";

async function ensureDefaultAdmin(userRepository, log = console) {
  const email = (process.env.ADMIN_EMAIL || DEFAULT_ADMIN_EMAIL).trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD || DEFAULT_ADMIN_PASSWORD;
  const usesDefaultPassword = !process.env.ADMIN_PASSWORD;

  if (process.env.NODE_ENV === "production" && usesDefaultPassword) {
    log.warn("Oppretter ikke standard admin i produksjon uten ADMIN_PASSWORD i .env.");
    return "skipped-production";
  }

  if (userRepository.emailExists(email)) {
    return "exists";
  }

  try {
    await userRepository.createAdmin({ name: ADMIN_NAME, email, password });
  } catch (error) {
    // To servere som starter samtidig: den andre vant, og det er greit.
    if (error instanceof DuplicateEmailError) return "exists";
    throw error;
  }

  log.log(`Admin opprettet: ${email}`);
  if (usesDefaultPassword) {
    log.warn(
      "Admin bruker STANDARD-passordet. Sett ADMIN_PASSWORD i .env før du bruker dette utenfor lokal utvikling.",
    );
  }
  return "created";
}

module.exports = { ensureDefaultAdmin };

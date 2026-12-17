// «Meld interesse»: kontaktinfo fra besøkende som vil høre mer om et prosjekt.
// Skjemaet er åpent for alle (ingen innlogging), så alt valideres på serveren og
// endepunktet har hastighetsgrense (se server.js).
const crypto = require("crypto");
const { isUniqueViolation } = require("./database");
const { EMAIL_PATTERN } = require("./users");
const { normalizePhone, PHONE_ERROR_MESSAGE } = require("./validation");

const MAX_ROWS = 500;
const MAX_EMAIL_LENGTH = 254;

// Bokstaver (også æøå og aksenter), mellomrom, punktum, apostrof og bindestrek.
const NAME_PATTERN = /^\p{L}[\p{L}\p{M} .'’-]{1,99}$/u;
const PROJECT_ID_PATTERN = /^[A-Za-z0-9_-]{1,20}$/;

class InvalidInterestError extends Error {}
class UnknownProjectError extends Error {
  constructor() {
    super("Fant ikke prosjektet.");
  }
}
class DuplicateInterestError extends Error {
  constructor() {
    super("Du har allerede meldt interesse for dette prosjektet.");
  }
}

// fromAccount = navn og e-post kommer fra en innlogget konto (allerede validert da
// kontoen ble laget), så de sjekkes bare for lengde. Telefon sjekkes alltid.
function parseInterest(body, { fromAccount = false } = {}) {
  const projectId = typeof body?.projectId === "string" ? body.projectId.trim() : "";
  const fullName =
    typeof body?.fullName === "string" ? body.fullName.trim().replace(/\s+/g, " ") : "";
  const email = typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";
  const phone = typeof body?.phone === "string" ? body.phone.trim() : "";

  if (!PROJECT_ID_PATTERN.test(projectId)) {
    throw new InvalidInterestError("Velg et prosjekt.");
  }
  if (fromAccount ? !fullName || fullName.length > 100 : !NAME_PATTERN.test(fullName)) {
    throw new InvalidInterestError("Skriv inn fullt navn (bare bokstaver).");
  }
  if (email.length > MAX_EMAIL_LENGTH || !EMAIL_PATTERN.test(email)) {
    throw new InvalidInterestError("Skriv inn en gyldig e-postadresse.");
  }
  const normalizedPhone = normalizePhone(phone);
  if (!normalizedPhone) {
    throw new InvalidInterestError(PHONE_ERROR_MESSAGE);
  }
  return { projectId, fullName, email, phone: normalizedPhone };
}

function createInterestRepository(database) {
  function register(body, options) {
    const interest = parseInterest(body, options);

    const project = database
      .prepare("SELECT id FROM projects WHERE id = ?")
      .get(interest.projectId);
    if (!project) throw new UnknownProjectError();

    const id = crypto.randomUUID();
    try {
      database
        .prepare(
          "INSERT INTO interests (id, projectId, fullName, email, phone) VALUES (?, ?, ?, ?, ?)",
        )
        .run(id, interest.projectId, interest.fullName, interest.email, interest.phone);
    } catch (error) {
      if (isUniqueViolation(error)) throw new DuplicateInterestError();
      throw error;
    }
    return { id };
  }

  // Alle prosjekter, også de uten interesse (antall 0).
  function countsByProject() {
    return database
      .prepare(
        `SELECT p.id AS projectId, p.name AS projectName,
                COUNT(i.id) AS count,
                COALESCE(SUM(CASE WHEN i.id IS NOT NULL AND i.seenAt IS NULL THEN 1 ELSE 0 END), 0) AS unread
         FROM projects p
         LEFT JOIN interests i ON i.projectId = p.id
         GROUP BY p.id
         ORDER BY p.sortOrder, p.id`,
      )
      .all()
      .map((row) => ({
        projectId: row.projectId,
        projectName: row.projectName,
        count: row.count,
        unread: row.unread,
      }));
  }

  // Nyeste først.
  function list() {
    return database
      .prepare(
        `SELECT i.id, i.projectId, p.name AS projectName, i.fullName, i.email, i.phone,
                i.createdAt, i.seenAt IS NULL AS unread
         FROM interests i
         JOIN projects p ON p.id = i.projectId
         ORDER BY i.createdAt DESC, i.rowid DESC
         LIMIT ?`,
      )
      .all(MAX_ROWS)
      .map((row) => ({
        id: row.id,
        projectId: row.projectId,
        projectName: row.projectName,
        fullName: row.fullName,
        email: row.email,
        phone: row.phone,
        createdAt: row.createdAt,
        unread: Boolean(row.unread),
      }));
  }

  function unreadCount() {
    return database
      .prepare("SELECT COUNT(*) AS count FROM interests WHERE seenAt IS NULL")
      .get().count;
  }

  // Returnerer false hvis meldingen ikke finnes.
  function markSeen(id) {
    const result = database
      .prepare(
        "UPDATE interests SET seenAt = COALESCE(seenAt, CURRENT_TIMESTAMP) WHERE id = ?",
      )
      .run(id);
    return result.changes > 0;
  }

  return { register, countsByProject, list, unreadCount, markSeen };
}

module.exports = {
  createInterestRepository,
  InvalidInterestError,
  UnknownProjectError,
  DuplicateInterestError,
};

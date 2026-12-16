// Boligønsker for innlogget bruker. Hvert endepunkt får brukerens id fra sesjonen,
// aldri fra klienten, så en bruker kan ikke lese eller endre andres ønsker.
const { runInTransaction } = require("./database");

const MAX_WISHES = 50;
const IDENTIFIER_PATTERN = /^[A-Za-z0-9_-]{1,40}$/;

class WishListLockedError extends Error {
  constructor() {
    super("Ønskelisten er bekreftet og kan ikke endres.");
  }
}

class InvalidWishesError extends Error {}

function createWishRepository(database) {
  function isConfirmed(userId) {
    return Boolean(
      database.prepare("SELECT 1 FROM wish_lists WHERE userId = ?").get(userId),
    );
  }

  function getWishList(userId) {
    const wishes = database
      .prepare(
        `SELECT w.apartmentId AS id, w.projectId, p.name AS projectName
         FROM wishes w JOIN projects p ON p.id = w.projectId
         WHERE w.userId = ? ORDER BY w.position`,
      )
      .all(userId)
      .map((row) => ({
        id: row.id,
        projectId: row.projectId,
        projectName: row.projectName,
      }));

    // sentAt = når kunden bekreftet (sendte) listen, ellers null.
    const sent = database
      .prepare("SELECT confirmedAt FROM wish_lists WHERE userId = ?")
      .get(userId);

    return { wishes, confirmed: Boolean(sent), sentAt: sent?.confirmedAt ?? null };
  }

  // Validerer uttrykkelig: klientdata er ikke betrodd.
  function parseItems(items) {
    if (!Array.isArray(items) || items.length > MAX_WISHES) {
      throw new InvalidWishesError(`Maks ${MAX_WISHES} boligønsker.`);
    }

    const knownProjects = new Set(
      database
        .prepare("SELECT id FROM projects")
        .all()
        .map((row) => row.id),
    );
    const seen = new Set();
    const parsed = [];

    for (const item of items) {
      const id = item?.id;
      const projectId = item?.projectId;
      if (
        typeof id !== "string" ||
        typeof projectId !== "string" ||
        !IDENTIFIER_PATTERN.test(id) ||
        !knownProjects.has(projectId)
      ) {
        throw new InvalidWishesError("Ugyldig boligønske.");
      }
      const key = `${projectId}/${id}`;
      if (!seen.has(key)) {
        seen.add(key);
        parsed.push({ id, projectId });
      }
    }
    return parsed;
  }

  function replaceWishes(userId, items) {
    const parsed = parseItems(items);

    runInTransaction(database, () => {
      if (isConfirmed(userId)) {
        throw new WishListLockedError();
      }
      database.prepare("DELETE FROM wishes WHERE userId = ?").run(userId);
      const insert = database.prepare(
        "INSERT INTO wishes (userId, projectId, apartmentId, position) VALUES (?, ?, ?, ?)",
      );
      parsed.forEach((wish, index) => {
        insert.run(userId, wish.projectId, wish.id, index);
      });
    });

    return getWishList(userId);
  }

  function confirmWishes(userId) {
    runInTransaction(database, () => {
      const count = database
        .prepare("SELECT COUNT(*) AS count FROM wishes WHERE userId = ?")
        .get(userId).count;
      if (count === 0) {
        throw new InvalidWishesError("Legg til minst ett boligønske først.");
      }
      database
        .prepare("INSERT OR IGNORE INTO wish_lists (userId) VALUES (?)")
        .run(userId);
    });
    return getWishList(userId);
  }

  // «Start på nytt»: tømmer listen og låser den opp.
  function resetWishes(userId) {
    runInTransaction(database, () => {
      database.prepare("DELETE FROM wishes WHERE userId = ?").run(userId);
      database.prepare("DELETE FROM wish_lists WHERE userId = ?").run(userId);
    });
    return getWishList(userId);
  }

  return { getWishList, replaceWishes, confirmWishes, resetWishes };
}

module.exports = {
  createWishRepository,
  InvalidWishesError,
  WishListLockedError,
};

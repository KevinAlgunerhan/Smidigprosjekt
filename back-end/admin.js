// Data for admin-dashbordet. Hver funksjon her forutsetter at kallet allerede er
// autorisert som admin (se requireAdmin i server.js). password_hash hentes aldri.
const MAX_CUSTOMERS = 500;

const ADMIN_ROLE = "admin";

function createAdminRepository(database) {
  // Rollen leses fra databasen hver gang, ikke fra sesjonen, slik at en
  // fjernet admin-rolle gjelder med en gang.
  function isAdmin(userId) {
    return Boolean(
      database
        .prepare("SELECT 1 FROM roles WHERE userId = ? AND roleName = ?")
        .get(userId, ADMIN_ROLE),
    );
  }

  function listCustomers() {
    return database
      .prepare(
        `SELECT u.id, u.name, u.email, u.phoneNumber AS phone, u.created_at AS createdAt,
                (SELECT COUNT(*) FROM wishes w WHERE w.userId = u.id) AS wishCount,
                wl.confirmedAt AS sentAt
         FROM users u
         LEFT JOIN wish_lists wl ON wl.userId = u.id
         WHERE NOT EXISTS (
           SELECT 1 FROM roles r WHERE r.userId = u.id AND r.roleName = ?
         )
         ORDER BY u.created_at DESC, u.name
         LIMIT ?`,
      )
      .all(ADMIN_ROLE, MAX_CUSTOMERS)
      .map((row) => ({
        id: row.id,
        name: row.name,
        email: row.email,
        phone: row.phone,
        createdAt: row.createdAt,
        wishCount: row.wishCount,
        sentAt: row.sentAt,
      }));
  }

  // Bekreftede (sendte) ønskelister, nyeste først. `unread` = admin har ikke sett
  // akkurat denne bekreftelsen.
  function listNotifications() {
    const lists = database
      .prepare(
        `SELECT wl.userId, u.name, u.email, wl.confirmedAt AS sentAt,
                NOT EXISTS (
                  SELECT 1 FROM admin_seen s
                  WHERE s.userId = wl.userId AND s.confirmedAt = wl.confirmedAt
                ) AS unread
         FROM wish_lists wl
         JOIN users u ON u.id = wl.userId
         ORDER BY wl.confirmedAt DESC
         LIMIT ?`,
      )
      .all(MAX_CUSTOMERS);

    const wishesByUser = new Map();
    const wishRows = database
      .prepare(
        `SELECT w.userId, w.apartmentId AS id, w.projectId, p.name AS projectName
         FROM wishes w
         JOIN projects p ON p.id = w.projectId
         WHERE w.userId IN (SELECT userId FROM wish_lists)
         ORDER BY w.userId, w.position`,
      )
      .all();
    for (const row of wishRows) {
      if (!wishesByUser.has(row.userId)) wishesByUser.set(row.userId, []);
      wishesByUser.get(row.userId).push({
        id: row.id,
        projectId: row.projectId,
        projectName: row.projectName,
      });
    }

    return lists.map((list) => ({
      userId: list.userId,
      name: list.name,
      email: list.email,
      sentAt: list.sentAt,
      unread: Boolean(list.unread),
      wishes: wishesByUser.get(list.userId) ?? [],
    }));
  }

  function getSummary() {
    const count = (sql) => database.prepare(sql).get().count;
    return {
      customers: count(
        `SELECT COUNT(*) AS count FROM users u WHERE NOT EXISTS (
           SELECT 1 FROM roles r WHERE r.userId = u.id AND r.roleName = '${ADMIN_ROLE}')`,
      ),
      sentLists: count("SELECT COUNT(*) AS count FROM wish_lists"),
      unread: count(
        `SELECT COUNT(*) AS count FROM wish_lists wl WHERE NOT EXISTS (
           SELECT 1 FROM admin_seen s
           WHERE s.userId = wl.userId AND s.confirmedAt = wl.confirmedAt)`,
      ),
    };
  }

  // Returnerer false hvis kunden ikke har noen bekreftet liste.
  function markNotificationSeen(userId) {
    const list = database
      .prepare("SELECT confirmedAt FROM wish_lists WHERE userId = ?")
      .get(userId);
    if (!list) return false;

    database
      .prepare(
        `INSERT INTO admin_seen (userId, confirmedAt) VALUES (?, ?)
         ON CONFLICT(userId) DO UPDATE SET confirmedAt = excluded.confirmedAt`,
      )
      .run(userId, list.confirmedAt);
    return true;
  }

  return {
    isAdmin,
    listCustomers,
    listNotifications,
    getSummary,
    markNotificationSeen,
  };
}

module.exports = { createAdminRepository, ADMIN_ROLE };

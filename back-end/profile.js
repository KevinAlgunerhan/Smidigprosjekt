// Profilen til innlogget bruker («Min side»). Brukerens id kommer alltid fra
// sesjonen. password_hash hentes aldri.
function createProfileRepository(database) {
  // Returnerer null hvis brukeren ikke finnes (f.eks. slettet etter innlogging).
  function getProfile(userId) {
    const user = database
      .prepare(
        "SELECT name, email, phoneNumber, created_at AS createdAt FROM users WHERE id = ?",
      )
      .get(userId);
    if (!user) return null;

    return {
      name: user.name,
      email: user.email,
      phone: user.phoneNumber,
      createdAt: user.createdAt,
    };
  }

  return { getProfile };
}

module.exports = { createProfileRepository };

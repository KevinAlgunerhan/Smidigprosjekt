// Public housing-project data. Shared by the forside (GET /api/projects) and
// the AI chat so both always show the same facts. Never select user tables here.
function createProjectRepository(database) {
  function listProjects() {
    const rows = database
      .prepare(
        `SELECT id, name, place, homes, priceFrom, status, wallColor, roofColor
         FROM projects ORDER BY sortOrder, id`,
      )
      .all();

    return rows.map((row) => ({
      id: row.id,
      name: row.name,
      place: row.place,
      homes: row.homes,
      price: row.priceFrom,
      status: row.status,
      color: row.wallColor,
      roof: row.roofColor,
    }));
  }

  return { listProjects };
}

function describeProjectsForPrompt(projects) {
  return projects
    .map(
      (project) =>
        `- ${project.name} (${project.place}): ${project.homes} boliger, ` +
        `pris fra kr ${project.price}, status: ${project.status}`,
    )
    .join("\n");
}

module.exports = { createProjectRepository, describeProjectsForPrompt };

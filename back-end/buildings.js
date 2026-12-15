// Read-only data for the apartment picker (frontend/prosjektD). Public data
// only: never select from user tables here.
function createBuildingRepository(pool) {
  // Returns null when the project does not exist.
  async function getBuilding(projectId) {
    const [projects] = await pool.execute(
      "SELECT id, name FROM projects WHERE id = ? LIMIT 1",
      [projectId],
    );
    const project = projects[0];
    if (!project) {
      return null;
    }

    const [[apartments], [floorPlans], [amenities]] = await Promise.all([
      pool.execute(
        `SELECT id, floorNumber, slot, rooms, areaM2, price, marketValue,
                facing, sunLabel, viewLabel
         FROM apartments WHERE projectId = ? ORDER BY floorNumber, slot`,
        [projectId],
      ),
      pool.execute(
        `SELECT rooms, label, x, y, width, height, isBalcony
         FROM floor_plan_rooms ORDER BY rooms, sortOrder`,
      ),
      pool.execute(
        "SELECT label FROM project_amenities WHERE projectId = ? ORDER BY sortOrder",
        [projectId],
      ),
    ]);

    return {
      project: { id: project.id, name: project.name },
      apartments: apartments.map((row) => ({
        id: row.id,
        floor: row.floorNumber,
        slot: row.slot,
        rooms: row.rooms,
        area: row.areaM2,
        price: row.price,
        market: row.marketValue,
        facing: row.facing,
        sun: row.sunLabel,
        view: row.viewLabel,
      })),
      floorPlans: floorPlans.map((row) => ({
        rooms: row.rooms,
        label: row.label,
        x: row.x,
        y: row.y,
        width: row.width,
        height: row.height,
        isBalcony: Boolean(row.isBalcony),
      })),
      amenities: amenities.map((row) => row.label),
    };
  }

  return { getBuilding };
}

module.exports = { createBuildingRepository };

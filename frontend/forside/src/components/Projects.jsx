import House from "./House";

export default function Projects({
  projects,
  selectedId,
  selectedProject,
  onSelect,
  onInterest,
  canExpressInterest = true,
}) {
  return (
    <section className="projects" id="prosjekter">
      <h2>Velg prosjekt</h2>

      <div className="houses">
        {projects.map((project) => (
          <div id={`project-${project.id}`} key={project.id}>
            <House
              project={project}
              selected={project.id === selectedId}
              onSelect={onSelect}
            />
            {canExpressInterest && (
              <button
                type="button"
                className="interest-btn"
                onClick={() => onInterest(project)}
              >
                Meld interesse
              </button>
            )}
          </div>
        ))}
      </div>

      <p className="hint">
        Hold musa over et hus, eller hold inne venstre museknapp og dra for å
        snu det.
      </p>

      {selectedProject && (
        <article className="info">
          <div
            className="info-letter"
            style={{ background: selectedProject.roof }}
          >
            {selectedProject.id}
          </div>

          <div className="info-text">
            <h3>{selectedProject.name}</h3>
            <p>
              {selectedProject.place} · {selectedProject.homes} boliger ·{" "}
              {selectedProject.status}
            </p>
          </div>

          <div className="info-price">
            <small>Pris fra</small>
            <strong>kr {selectedProject.price.toLocaleString("nb-NO")}</strong>
          </div>

          {selectedProject.page ? (
            <a className="info-btn" href={selectedProject.page}>
              Se prosjekt
            </a>
          ) : (
            <span className="info-btn disabled" aria-disabled="true">
              Side kommer snart
            </span>
          )}
        </article>
      )}
    </section>
  );
}

import { useState } from "react";

// Hvert ord i søket må treffe starten på et ord i prosjektets navn, id, sted eller status.
function matchesProject(project, tokens) {
  const words = `${project.name} ${project.id} ${project.place} ${project.status}`
    .toLowerCase()
    .split(/\s+/);

  return tokens.every((token) => words.some((word) => word.startsWith(token)));
}

export default function SearchBar({ projects, onSelect }) {
  const [query, setQuery] = useState("");
  const [message, setMessage] = useState("");

  function handleSubmit(event) {
    event.preventDefault();

    const tokens = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
    if (tokens.length === 0) {
      setMessage("");
      return;
    }

    const results = projects.filter((project) => matchesProject(project, tokens));

    if (results.length === 0) {
      setMessage("Fant ingen boligprosjekter som matcher søket.");
      return;
    }

    const [first] = results;
    onSelect(first.id);
    setMessage(
      results.length === 1
        ? `Viser ${first.name}.`
        : `${results.length} treff. Viser ${first.name}.`,
    );

    document
      .getElementById(`project-${first.id}`)
      ?.scrollIntoView({ behavior: "smooth", block: "center" });
  }

  return (
    <>
      <form className="search" onSubmit={handleSubmit}>
        <input
          type="search"
          placeholder="Søk etter prosjekt, sted eller status"
          aria-label="Søk etter boligprosjekt"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />

        <button type="submit">Søk</button>
      </form>

      <p className="search-message" role="status">
        {message}
      </p>
    </>
  );
}

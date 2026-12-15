import { useState } from "react";

export default function SearchBar({ projects }) {
  const [query, setQuery] = useState("");

  function handleSubmit(event) {
    event.preventDefault();

    const search = query.trim().toLowerCase();

    if (!search) return;

    const result = projects.find((project) =>
      `${project.name} ${project.place}`.toLowerCase().includes(search),
    );

    if (result) {
      document
        .getElementById(`project-${result.id}`)
        ?.scrollIntoView({ behavior: "smooth" });
    } else {
      alert("Fant ingen boligprosjekter som matcher søket.");
    }
  }

  return (
    <form className="search" onSubmit={handleSubmit}>
      <input
        type="search"
        placeholder="Søk etter sted, prosjekt eller boligtype"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
      />

      <button type="submit">Søk</button>
    </form>
  );
}

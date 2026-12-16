import { useEffect, useState } from "react";
import Header from "./components/Header";
import Slideshow from "./components/Slideshow";
import SearchBar from "./components/SearchBar";
import Projects from "./components/Projects";
import Chatbot from "./components/chatbot/Chatbot";
import { slides, slideTime } from "./data";
import "./App.css";

export default function App() {
  const [projects, setProjects] = useState([]);
  const [projectsError, setProjectsError] = useState("");
  const [selectedId, setSelectedId] = useState(null);

  useEffect(() => {
    async function loadProjects() {
      try {
        const response = await fetch("/api/projects");
        if (!response.ok) throw new Error("Kunne ikke hente prosjektene.");

        const data = await response.json();
        setProjects(data.projects);
        setSelectedId((current) => current ?? data.projects[0]?.id ?? null);
      } catch (error) {
        setProjectsError(error.message);
      }
    }

    loadProjects();
  }, []);

  const selectedProject = projects.find((project) => project.id === selectedId);

  return (
    <div className="page">
      <Slideshow images={slides} time={slideTime} />

      <Header />

      <main className="hero">
        <h1>Finn hjemmet ditt i et nytt prosjekt</h1>

        <p className="lead">
          Utforsk fem nye boligprosjekter. Snu på husene, og velg det som
          frister.
        </p>

        {projectsError && <p className="lead">{projectsError}</p>}

        <SearchBar projects={projects} onSelect={setSelectedId} />

        <Projects
          projects={projects}
          selectedId={selectedId}
          selectedProject={selectedProject}
          onSelect={setSelectedId}
        />
      </main>

      <Chatbot />
    </div>
  );
}

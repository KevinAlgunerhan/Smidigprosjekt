import { useEffect, useState } from "react";
import Header from "./components/Header";
import Slideshow from "./components/Slideshow";
import SearchBar from "./components/SearchBar";
import Projects from "./components/Projects";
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

  const [chatMessage, setChatMessage] = useState("");
  const [chatAnswer, setChatAnswer] = useState("");
  const [chatLoading, setChatLoading] = useState(false);

  async function testChat(event) {
    event.preventDefault();

    if (!chatMessage.trim()) return;

    setChatLoading(true);
    setChatAnswer("");

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ message: chatMessage }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Noe gikk galt.");
      }

      setChatAnswer(data.answer);
    } catch (error) {
      setChatAnswer("Feil: " + error.message);
    } finally {
      setChatLoading(false);
    }
  }

  return (
    <div className="page">
      <Slideshow images={slides} time={slideTime} />

      <Header />

      <main className="hero">
        <h1>Finn hjemmet ditt i et nytt prosjekt</h1>

        <section
          style={{
            maxWidth: "600px",
            margin: "60px auto",
            padding: "25px",
            background: "#f4f4f4",
            borderRadius: "12px",
            color: "#222",
          }}
        >
          <h2>🤖 Test AI-assistenten</h2>

          <form onSubmit={testChat}>
            <input
              type="text"
              value={chatMessage}
              onChange={(e) => setChatMessage(e.target.value)}
              placeholder="Spør om våre boligprosjekter..."
              style={{
                width: "100%",
                padding: "12px",
                marginBottom: "10px",
                boxSizing: "border-box",
              }}
            />

            <button type="submit" disabled={chatLoading}>
              {chatLoading ? "AI tenker..." : "Send spørsmål"}
            </button>
          </form>

          {chatAnswer && (
            <div style={{ marginTop: "20px" }}>
              <strong>AI-assistenten:</strong>
              <p>{chatAnswer}</p>
            </div>
          )}
        </section>

        <p className="lead">
          Utforsk fem nye boligprosjekter. Snu på husene, og velg det som
          frister.
        </p>

        {projectsError && <p className="lead">{projectsError}</p>}

        <SearchBar projects={projects} />

        <Projects
          projects={projects}
          selectedId={selectedId}
          selectedProject={selectedProject}
          onSelect={setSelectedId}
        />
      </main>
    </div>
  );
}

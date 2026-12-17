import { useCallback, useEffect, useRef, useState } from "react";
import Header from "./components/Header";
import Slideshow from "./components/Slideshow";
import SearchBar from "./components/SearchBar";
import Projects from "./components/Projects";
import Chatbot from "./components/chatbot/Chatbot";
import InterestDialog from "./components/InterestDialog";
import { slides, slideTime } from "./data";
import "./App.css";

const NUMBER_WORDS = ["", "ett", "to", "tre", "fire", "fem", "seks", "sju", "åtte", "ni", "ti"];

// «fire nye boligprosjekter». Mens prosjektene lastes: «de nye boligprosjektene».
function projectCountText(count) {
  if (count === 0) return "de nye boligprosjektene";
  const noun = count === 1 ? "nytt boligprosjekt" : "nye boligprosjekter";
  return `${NUMBER_WORDS[count] ?? count} ${noun}`;
}

export default function App() {
  const [projects, setProjects] = useState([]);
  const [projectsError, setProjectsError] = useState("");
  const [selectedId, setSelectedId] = useState(null);
  const [interestProject, setInterestProject] = useState(null);
  // Innlogget bruker (navn, e-post, telefon) eller null for gjest.
  const [profile, setProfile] = useState(null);
  const [toast, setToast] = useState(null); // { kind: "ok" | "error", text }
  const sendingInterest = useRef(false);

  // Stabil funksjon, så popupen ikke setter opp tastelyttere på nytt ved hver tegning.
  const closeInterestDialog = useCallback(() => setInterestProject(null), []);

  useEffect(() => {
    async function loadProfile() {
      try {
        const response = await fetch("/api/profile");
        setProfile(response.ok ? (await response.json()).profile : null);
      } catch {
        setProfile(null);
      }
    }

    loadProfile();
  }, []);

  // Meldingen nederst forsvinner av seg selv.
  useEffect(() => {
    if (!toast) return undefined;
    const timer = setTimeout(() => setToast(null), 7000);
    return () => clearTimeout(timer);
  }, [toast]);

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

  // Innlogget med telefonnummer: alt vi trenger finnes på kontoen, så ingen popup.
  // Gjest, eller konto uten telefon: popup (kontoen bruker bare et forkortet skjema).
  async function handleInterest(project) {
    if (!profile?.phone) {
      setInterestProject(project);
      return;
    }
    if (sendingInterest.current) return;
    sendingInterest.current = true;

    try {
      const response = await fetch("/api/interest", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ projectId: project.id }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(data.error || "Kunne ikke sende inn. Prøv igjen senere.");
      }
      const firstName = profile.name.trim().split(" ")[0];
      setToast({
        kind: "ok",
        text: `Takk, ${firstName}! Interessen din for ${project.name} er sendt til oss.`,
      });
    } catch (caught) {
      setToast({
        kind: "error",
        text:
          caught instanceof TypeError
            ? "Fikk ikke kontakt med serveren. Prøv igjen."
            : caught.message,
      });
    } finally {
      sendingInterest.current = false;
    }
  }

  return (
    <div className="page">
      <Slideshow images={slides} time={slideTime} />

      <Header />

      <main className="hero">
        <h1>Finn hjemmet ditt i et nytt prosjekt</h1>

        <p className="lead">
          Utforsk {projectCountText(projects.length)}. Snu på husene, og velg
          det som frister.
        </p>

        {projectsError && <p className="lead">{projectsError}</p>}

        <SearchBar projects={projects} onSelect={setSelectedId} />

        <Projects
          projects={projects}
          selectedId={selectedId}
          selectedProject={selectedProject}
          onSelect={setSelectedId}
          onInterest={handleInterest}
          canExpressInterest={!profile?.isAdmin}
        />
      </main>

      {interestProject && (
        <InterestDialog
          project={interestProject}
          account={profile}
          onClose={closeInterestDialog}
          onPhoneSaved={(phone) => setProfile((current) => ({ ...current, phone }))}
        />
      )}

      {toast && (
        <div className={`toast ${toast.kind}`} role="status">
          <span>{toast.text}</span>
          <button type="button" aria-label="Lukk melding" onClick={() => setToast(null)}>
            ×
          </button>
        </div>
      )}

      <Chatbot />
    </div>
  );
}

import { useEffect, useState } from "react";

export default function Header() {
  // undefined = vet ikke ennå, null = ikke innlogget
  const [user, setUser] = useState(undefined);

  useEffect(() => {
    async function loadCurrentUser() {
      try {
        const response = await fetch("/api/me");
        setUser(response.ok ? (await response.json()).user : null);
      } catch {
        setUser(null);
      }
    }

    loadCurrentUser();
  }, []);

  async function handleLogout() {
    try {
      await fetch("/api/logout", { method: "POST" });
    } finally {
      // Last siden på nytt, så alt som hører til brukeren (som ønskelisten) nullstilles.
      window.location.reload();
    }
  }

  return (
    <header className="topbar">
      <div className="topbar-left">
        <a href="/" className="logo">
          Bolig<span>.</span>Velgerne
        </a>
        {user && <span className="welcome">Velkommen, {user.name}</span>}
      </div>

      <nav>
        <a href="#prosjekter">Nye prosjekter</a>
        {user === null && (
          <>
            <a href="/login" className="login">
              Logg inn
            </a>
            <a href="/register" className="register">
              Registrer deg
            </a>
          </>
        )}
        {user?.role === "admin" && <a href="/admin">Dashbord</a>}
        {user && user.role !== "admin" && (
          <a href="/min-side" className="login">
            Min side
          </a>
        )}
        {user && (
          <button type="button" className="login logout" onClick={handleLogout}>
            Logg ut
          </button>
        )}
      </nav>
    </header>
  );
}

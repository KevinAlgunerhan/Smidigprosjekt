export default function Header() {
  return (
    <header className="topbar">
      <a href="/" className="logo">
        Bolig<span>.</span>Velgerne
      </a>

      <nav>
        <a href="#eiendom">Eiendom</a>
        <a href="#prosjekter">Nye prosjekter</a>
        <a href="/login" className="login">
          Logg inn
        </a>
        <a href="/register" className="register">
          Registrer deg
        </a>
      </nav>
    </header>
  );
}

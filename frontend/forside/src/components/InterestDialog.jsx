import { useEffect, useRef, useState } from "react";

// Popup for «Meld interesse». Krever ikke innlogging. Valideringen her er bare til
// hjelp for brukeren; serveren validerer alt på nytt (POST /api/interest).
//
// account = innlogget bruker uten telefonnummer: navn og e-post hentes fra kontoen, så
// bare telefon spørres om (og lagres på kontoen, så neste gang trengs ingen popup).
export default function InterestDialog({ project, account, onClose, onPhoneSaved }) {
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [status, setStatus] = useState("idle"); // idle | sending | done
  const [error, setError] = useState("");
  const firstField = useRef(null);

  useEffect(() => {
    firstField.current?.focus();

    function handleKeyDown(event) {
      if (event.key === "Escape") onClose();
    }
    document.addEventListener("keydown", handleKeyDown);

    // Siden bak skal ikke rulle mens popupen er åpen.
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [onClose]);

  async function handleSubmit(event) {
    event.preventDefault();
    if (status === "sending") return;

    setStatus("sending");
    setError("");

    try {
      const response = await fetch("/api/interest", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          account ? { projectId: project.id, phone } : { projectId: project.id, fullName, email, phone },
        ),
      });
      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(data.error || "Kunne ikke sende inn. Prøv igjen senere.");
      }
      if (account) onPhoneSaved?.(phone.trim());
      setStatus("done");
    } catch (caught) {
      setError(
        caught instanceof TypeError
          ? "Fikk ikke kontakt med serveren. Prøv igjen."
          : caught.message,
      );
      setStatus("idle");
    }
  }

  const displayName = account ? account.name : fullName;
  const displayEmail = account ? account.email : email;
  const firstName = displayName.trim().split(" ")[0];

  return (
    <div
      className="dialog-overlay"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        className="interest-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="interest-title"
      >
        <button
          type="button"
          className="dialog-close"
          onClick={onClose}
          aria-label="Lukk"
        >
          ×
        </button>

        <h2 id="interest-title">Meld interesse</h2>

        <div className="interest-project">
          <strong>{project.name}</strong>
          <span>
            {project.place} · {project.homes} boliger · {project.status}
          </span>
          <span>Pris fra kr {project.price.toLocaleString("nb-NO")}</span>
        </div>

        {status === "done" ? (
          <div className="interest-done" role="status">
            <p>
              Takk{firstName ? `, ${firstName}` : ""}! Vi har mottatt interessen
              din for {project.name}. Vi tar kontakt på {displayEmail.trim()}.
            </p>
            <button type="button" className="interest-submit" onClick={onClose}>
              Lukk
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit}>
            {account ? (
              <p className="interest-lead">
                Du melder interesse som <strong>{account.name}</strong> ({account.email}).
                Vi mangler bare telefonnummeret ditt.
              </p>
            ) : (
              <>
                <p className="interest-lead">
                  Fyll inn kontaktinformasjonen din, så tar vi kontakt.
                </p>

                <label>
                  Fullt navn
                  <input
                    ref={firstField}
                    type="text"
                    name="fullName"
                    autoComplete="name"
                    required
                    minLength={2}
                    maxLength={100}
                    value={fullName}
                    onChange={(event) => setFullName(event.target.value)}
                  />
                </label>

                <label>
                  E-post
                  <input
                    type="email"
                    name="email"
                    autoComplete="email"
                    required
                    maxLength={254}
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                  />
                </label>
              </>
            )}

            <label>
              Telefonnummer
              <input
                ref={account ? firstField : null}
                type="tel"
                name="phone"
                autoComplete="tel"
                inputMode="tel"
                required
                maxLength={25}
                value={phone}
                onChange={(event) => setPhone(event.target.value)}
              />
            </label>

            {error && (
              <p className="interest-error" role="alert">
                {error}
              </p>
            )}

            <button
              type="submit"
              className="interest-submit"
              disabled={status === "sending"}
            >
              {status === "sending" ? "Sender …" : "Meld interesse"}
            </button>
          </form>
        )}
      </section>
    </div>
  );
}

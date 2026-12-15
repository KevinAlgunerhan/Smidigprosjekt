
import { useState } from "react";

import type {
  HousingWish,
  MoveDirection,
} from "../types/housing";

import "../styles/HousingWishes.css";

/* TYPEDEFINISJONER */

interface HousingWishesProps {
  wishes: HousingWish[];

  onMove: (
    index: number,
    direction: MoveDirection
  ) => void;

  onClose: () => void;

  onHome?: () => void;

  onSubmit?: (
    wishes: HousingWish[]
  ) => void | Promise<void>;

  canChoose?: boolean;
}

type WishStep = 1 | 2 | 3;

/* FELLES BOLIGØNSKESIDE */

export default function HousingWishes({
  wishes,
  onMove,
  onClose,
  onHome,
  onSubmit,
  canChoose = true,
}: HousingWishesProps) {

  const [step, setStep] =
    useState<WishStep>(1);

  const [sending, setSending] =
    useState<boolean>(false);

  const [error, setError] =
    useState<string>("");


  /* BEKREFT BOLIGØNSKER */

  const confirmWishes = (): void => {

    if (!canChoose || wishes.length === 0) {
      return;
    }

    setError("");
    setStep(2);
  };


  /* SEND BOLIGØNSKER */

  const sendWishes = async (): Promise<void> => {

    if (
      !canChoose ||
      wishes.length === 0 ||
      sending
    ) {
      return;
    }

    setSending(true);
    setError("");

    try {

      /* Klargjort for databasetilkobling */

      if (onSubmit) {
        await onSubmit([...wishes]);
      }

      setStep(3);

    } catch {

      setError(
        "Kunne ikke sende boligønskene. Prøv igjen."
      );

    } finally {

      setSending(false);

    }
  };


  return (
    <section
      className={`hw-page ${
        step === 2 ? "hw-review-page" : ""
      }`}
    >

      {/* 
          STEG 1 - MINE BOLIGØNSKER
       */}

      {step === 1 && (
        <>

          <button
            className="hw-back"
            onClick={onClose}
          >
            ← Tilbake til leilighetene
          </button>

          <section className="hw-wishes">

            <h1>Mine boligønsker</h1>

            {wishes.length === 0 ? (

              <p className="hw-empty">
                Du har ikke lagt til noen
                boligønsker ennå.
              </p>

            ) : (

              <div className="hw-list">

                {wishes.map((wish, index) => (

                  <div
                    key={`${wish.projectId}-${wish.id}`}
                    className={`hw-item ${
                      index === 0
                        ? "hw-first-choice"
                        : ""
                    }`}
                  >

                    {/* LEILIGHET OG PROSJEKTNAVN */}

                    <span className="hw-apartment-name">

                      {index + 1}. Leilighet {wish.id}
                      {" – "}
                      {wish.projectName}

                    </span>


                    {/* PRIORITERINGSPILER */}

                    <div className="hw-arrows">

                      {index > 0 && (

                        <button
                          disabled={!canChoose}
                          onClick={() =>
                            onMove(index, -1)
                          }
                          aria-label={`Flytt ${wish.id} opp`}
                        >
                          ↑
                        </button>

                      )}

                      {index < wishes.length - 1 && (

                        <button
                          disabled={!canChoose}
                          onClick={() =>
                            onMove(index, 1)
                          }
                          aria-label={`Flytt ${wish.id} ned`}
                        >
                          ↓
                        </button>

                      )}

                    </div>

                  </div>

                ))}


                {/* BEKREFT PRIORITERINGSLISTE */}

                <button
                  className="hw-confirm"
                  disabled={!canChoose}
                  onClick={confirmWishes}
                >
                  Bekreft boligønskene
                </button>

              </div>

            )}

          </section>

        </>
      )}


      {/* 
          STEG 2 - FØR DU SENDER INN
       */}

      {step === 2 && (

        <section className="hw-review">

          <h1>Før du sender inn</h1>

          <div className="hw-checklist">

            {/* ANTALL VALGTE BOLIGER */}

            <div className="hw-check-item">

              <span className="hw-check">
                ✓
              </span>

              <span>

                Du har valgt {wishes.length}{" "}

                {wishes.length === 1
                  ? "bolig"
                  : "boliger"}

              </span>

            </div>


            {/* KOSTNADER */}

            <div className="hw-check-item">

              <span className="hw-check">
                ✓
              </span>

              <span>
                Du har sett kostnadene
              </span>

            </div>


            {/* PRIORITERING */}

            <div className="hw-check-item">

              <span className="hw-check">
                ✓
              </span>

              <span>
                Du forstår prioriteringen
              </span>

            </div>

          </div>


          {/* SEND VALG */}

          <button
            className="hw-send"
            onClick={sendWishes}
            disabled={
              !canChoose ||
              wishes.length === 0 ||
              sending
            }
          >

            {sending
              ? "Sender..."
              : "Send valg ✓"}

          </button>


          {/* FEILMELDING */}

          {error && (

            <p
              className="hw-error"
              role="alert"
            >
              {error}
            </p>

          )}


          {/* AVBRYT */}

          <button
            className="hw-cancel"
            disabled={sending}
            onClick={() => setStep(1)}
          >
            Avbryt
          </button>

        </section>

      )}


      {/* 
          STEG 3 - VALG SENDT
       */}

      {step === 3 && (

        <section
          className="hw-success"
          aria-live="polite"
        >

          {/* GRØNT BEKREFTELSESIKON */}

          <svg
            className="hw-success-icon"
            viewBox="0 0 70 70"
            aria-hidden="true"
          >

            <circle
              cx="35"
              cy="35"
              r="29"
              fill="none"
              stroke="#08743b"
              strokeWidth="6"
            />

            <path
              d="M21 35 L31 46 L49 24"
              fill="none"
              stroke="#08743b"
              strokeWidth="6"
              strokeLinecap="round"
              strokeLinejoin="round"
            />

          </svg>


          {/* BEKREFTELSE */}

          <h1>Valg sendt!</h1>

          <p className="hw-success-message">
            Boligønskene dine er registrert.
          </p>

          <p className="hw-success-info">
            Du får beskjed om videre tildeling
            basert på ansiennitet.
          </p>


          {/* KOBLES TIL FORSIDEN SENERE */}

          <button
            className="hw-home"
            onClick={onHome}
            disabled={!onHome}
          >
            Tilbake til forsiden
          </button>


          {/* DEMONSTRASJON UTEN DATABASE */}

          {!onSubmit && (

            <p className="hw-demo-note">
              Lokal demonstrasjon. Ingen data
              er sendt til EIER.
            </p>

          )}

        </section>

      )}

    </section>
  );
}


import { useState } from "react";

import type {
  Apartment,
  ApartmentTab,
} from "../types/housing";

import {
  projectA,
  apartments,
} from "../data/projectAData";

import {
  FloorPlan,
  Model,
  SunView,
} from "../components/ApartmentVisuals";

import {
  useHousingWishes,
} from "../context/HousingWishesContext";

import "../styles/ProjectA.css";

/* TYPEDEFINISJONER */

interface ProjectAProps {
  canChoose?: boolean;
}

interface PriceProps {
  a: Apartment;
}

interface FilterOption {
  value: string;
  label: string;
}

interface FilterConfig {
  label: string;
  value: string;
  setter: (value: string) => void;
  options: FilterOption[];
}

interface ComparisonField {
  label: string;
  getValue: (apartment: Apartment) => string | number;
}

/* HJELPEFUNKSJONER */

const money = (n: number): string =>
  n.toLocaleString("nb-NO") + " kr";

const tabs: ApartmentTab[] = [
  "Oversikt",
  "3D-modell",
  "Sol og utsikt",
  "Pris og besparelse",
];

/* PRIS OG BESPARELSE */

function Price({ a }: PriceProps) {
  return (
    <div className="pa-price">
      <div>
        <small>Innkjøpspris</small>
        <strong>{money(a.price)}</strong>
      </div>

      <div>
        <small>Estimert markedspris</small>
        <strong>{money(a.marketPrice)}</strong>
      </div>

      <div>
        <small>Estimert besparelse</small>
        <strong className="pa-saving">
          {money(a.marketPrice - a.price)}
        </strong>
      </div>
    </div>
  );
}

/* SAMMENLIGNINGSFELTER */

const comparisonFields: ComparisonField[] = [
  {
    label: "Innkjøpspris",
    getValue: (a) => money(a.price),
  },
  {
    label: "Estimert markedspris",
    getValue: (a) => money(a.marketPrice),
  },
  {
    label: "Estimert besparelse",
    getValue: (a) =>
      money(a.marketPrice - a.price),
  },
  {
    label: "Areal",
    getValue: (a) => `${a.area} m²`,
  },
  {
    label: "Antall rom",
    getValue: (a) => a.rooms,
  },
  {
    label: "Soverom",
    getValue: (a) => a.bedrooms,
  },
  {
    label: "Etasje",
    getValue: (a) => a.floor,
  },
  {
    label: "Balkong",
    getValue: (a) => `${a.balcony} m²`,
  },
  {
    label: "Solforhold",
    getValue: (a) => a.sun,
  },
  {
    label: "Himmelretning",
    getValue: (a) => a.direction,
  },
];

/* PROSJEKT A - GRANSTANGEN 23 */

export default function ProjectA({
  canChoose = true,
}: ProjectAProps) {

  /* FILTRERING */

  const [budget, setBudget] =
    useState<string>("");

  const [rooms, setRooms] =
    useState<string>("");

  const [floor, setFloor] =
    useState<string>("");

  const [sun, setSun] =
    useState<string>("");


  /* DETALJSIDE */

  const [detail, setDetail] =
    useState<Apartment | null>(null);

  const [tab, setTab] =
    useState<ApartmentTab>("Oversikt");


  /* SAMMENLIGNING */

  const [compare, setCompare] =
    useState<string[]>([]);

  const [showCompare, setShowCompare] =
    useState<boolean>(false);


  /* FELLES BOLIGØNSKER (handlekurv i toppstolpen) */

  const {
    toggleWish,
    isWish,
    canWish,
    lockedMessage,
  } = useHousingWishes();

  /* FILTRERING */

  const filtered = apartments.filter(
    (a) =>
      a.available &&
      (!budget || a.price <= Number(budget)) &&
      (!rooms || a.rooms === Number(rooms)) &&
      (!floor || a.floor === Number(floor)) &&
      (!sun || a.sun === sun)
  );

  const resetFilters = (): void => {
    setBudget("");
    setRooms("");
    setFloor("");
    setSun("");
  };


  const filters: FilterConfig[] = [
    {
      label: "Budsjett",
      value: budget,
      setter: setBudget,
      options: [
        { value: "5500000", label: "Opptil 5,5 mill." },
        { value: "6000000", label: "Opptil 6 mill." },
        { value: "6500000", label: "Opptil 6,5 mill." },
        { value: "7000000", label: "Opptil 7 mill." },
        { value: "8000000", label: "Opptil 8 mill." },
        { value: "9000000", label: "Opptil 9 mill." },
        { value: "10000000", label: "Opptil 10 mill." },
      ],
    },

    {
      label: "Antall rom",
      value: rooms,
      setter: setRooms,
      options: [
        { value: "2", label: "2 rom" },
        { value: "3", label: "3 rom" },
      ],
    },

    {
      label: "Etasje",
      value: floor,
      setter: setFloor,
      options: [
        { value: "1", label: "1. etasje" },
        { value: "2", label: "2. etasje" },
        { value: "3", label: "3. etasje" },
      ],
    },

    {
      label: "Solforhold",
      value: sun,
      setter: setSun,
      options: [
        {
          value: "Morgensol",
          label: "Morgensol",
        },
        {
          value: "Ettermiddagssol",
          label: "Ettermiddagssol",
        },
        {
          value: "Kveldssol",
          label: "Kveldssol",
        },
      ],
    },
  ];

  /* ÅPNE DETALJSIDE */

  const openApartment = (
    apartment: Apartment
  ): void => {
    setDetail(apartment);
    setTab("Oversikt");
    window.scrollTo(0, 0);
  };

  /* SAMMENLIGNING */

  const toggleCompare = (id: string): void => {
    setCompare((previous) => {
      if (previous.includes(id)) {
        return previous.filter(
          (item) => item !== id
        );
      }

      if (previous.length >= 2) {
        return previous;
      }

      return [...previous, id];
    });
  };

  const comparedApartments = compare
    .map((id) =>
      apartments.find((a) => a.id === id)
    )
    .filter(
      (a): a is Apartment => a !== undefined
    );

  const compareButton = (a: Apartment) => (
    <label className="pa-check">
      <input
        type="checkbox"
        checked={compare.includes(a.id)}
        disabled={
          compare.length === 2 &&
          !compare.includes(a.id)
        }
        onChange={() => toggleCompare(a.id)}
      />

      Legg til i sammenligning
    </label>
  );

  /* PRIORITERINGSLISTE */

  const wishButton = (a: Apartment) => (
    <button
      className={canWish ? "pa-green" : "pa-green ab-wish-locked"}
      disabled={!canChoose}
      aria-disabled={!canWish}
      title={canWish ? undefined : lockedMessage || undefined}
      onClick={() => {
        if (canWish) toggleWish(a, projectA);
      }}
    >
      {isWish(a.id, projectA.id)
        ? "Fjern fra boligønsker"
        : "Legg til boligønske"}
    </button>
  );

  /* HOVEDSIDEN */

  return (
    <main className="pa">

      {/* 
          DETALJSIDE
       */}

      {detail ? (
        <>

          <button
            className="pa-back"
            onClick={() => {
              setDetail(null);
              window.scrollTo(0, 0);
            }}
          >
            ← Tilbake til Prosjekt A
          </button>


          <header className="pa-detail-header">
            <div>
              <h1>Leilighet {detail.id}</h1>

              <p>
                {detail.rooms} rom ·{" "}
                {detail.bedrooms} soverom ·{" "}
                {detail.floor}. etasje ·{" "}
                {detail.area} m² ·{" "}
                {money(detail.price)}
              </p>
            </div>

            {wishButton(detail)}
          </header>


          {/* DETALJFANER */}

          <div
            className="pa-tabs"
            role="tablist"
          >
            {tabs.map((item) => (
              <button
                key={item}
                role="tab"
                aria-selected={tab === item}
                className={
                  tab === item
                    ? "pa-tab-active"
                    : ""
                }
                onClick={() => setTab(item)}
              >
                {item}
              </button>
            ))}
          </div>


          {/* INNHOLD I DETALJFANENE */}

          <section
            className="pa-detail-body"
            key={detail.id + tab}
          >

            {tab === "Oversikt" ? (

              <div className="pa-overview">

                <FloorPlan apartment={detail} />

                <div>
                  <h2>Om leiligheten</h2>

                  <dl>
                    {[
                      ["Antall rom", detail.rooms],
                      ["Soverom", detail.bedrooms],
                      ["Areal", `${detail.area} m²`],
                      ["Etasje", detail.floor],
                      ["Balkong", `${detail.balcony} m²`],
                      ["Solforhold", detail.sun],
                      ["Himmelretning", detail.direction],
                      ["Innflytting", projectA.completion],
                    ].map(([label, value]) => (
                      <div key={label}>
                        <dt>{label}</dt>
                        <dd>{value}</dd>
                      </div>
                    ))}
                  </dl>

                  <Price a={detail} />
                </div>
              </div>

            ) : tab === "3D-modell" ? (

              <Model apartment={detail} />

            ) : tab === "Sol og utsikt" ? (

              <SunView apartment={detail} />

            ) : (

              <Price a={detail} />

            )}

          </section>

          {compareButton(detail)}

        </>

      ) : (

        <>

          {/* PROSJEKTINFORMASJON */}

          <header className="pa-heading">
            <h1>{projectA.name}</h1>

            <p>
              Ett bygg · {projectA.totalApartments}{" "}
              leiligheter · Utforsk og finn den som
              passer dine behov
            </p>

            <p>
              Bydel {projectA.district},{" "}
              {projectA.city} · Forventet
              innflytting {projectA.completion}
            </p>
          </header>


          {/* FILTRERINGSMENY */}

          <section className="pa-filters">

            {filters.map((filter) => (
              <label key={filter.label}>
                {filter.label}

                <select
                  value={filter.value}
                  onChange={(e) =>
                    filter.setter(e.target.value)
                  }
                >
                  <option value="">Alle</option>

                  {filter.options.map((option) => (
                    <option
                      key={option.value}
                      value={option.value}
                    >
                      {option.label}
                    </option>
                  ))}
                </select>
              </label>
            ))}

            <button
              className="pa-reset"
              onClick={resetFilters}
            >
              Nullstill filtre
            </button>

          </section>


          {/* INTERAKTIV BYGNINGSOVERSIKT */}

          <section className="pa-building-section">

            <h2>Bygget</h2>

            <p>
              Hold musepekeren over en leilighet
              for å se hvor den ligger. Klikk
              for detaljer. Nedtonede leiligheter
              matcher ikke filtrene.
            </p>

            <div className="pa-building">

              <div className="pa-roof" />

              {[3, 2, 1].map((f) => (
                <div
                  className="pa-building-row"
                  key={f}
                >

                  <small className="pa-floor-label">
                    {f}. et.
                  </small>

                  {apartments
                    .filter((a) => a.floor === f)
                    .map((a) => (
                      <button
                        key={a.id}
                        className={`pa-unit ${
                          filtered.includes(a)
                            ? ""
                            : "pa-muted"
                        }`}
                        disabled={
                          !filtered.includes(a)
                        }
                        onClick={() =>
                          openApartment(a)
                        }
                        aria-label={
                          `Leilighet ${a.id}, ` +
                          `${a.area} kvadratmeter, ` +
                          money(a.price)
                        }
                      >

                        <strong>{a.id}</strong>

                        <div className="pa-windows">
                          <i />
                          <i />
                          <i className="pa-door" />
                        </div>

                        <div className="pa-balcony" />

                        <span className="pa-tooltip">
                          <b>Leilighet {a.id}</b>

                          <br />

                          {a.bedrooms} soverom ·{" "}
                          {a.area} m²

                          <br />

                          {a.floor}. etasje ·{" "}
                          {money(a.price)}

                          <br />

                          {a.sun}
                        </span>

                      </button>
                    ))}
                </div>
              ))}

              <div className="pa-grass" />

            </div>
          </section>


          {/* TILGJENGELIGE LEILIGHETER */}

          <section>

            <h2 className="pa-center">
              Tilgjengelige leiligheter
            </h2>

            <p className="pa-center pa-note">
              {filtered.length} av{" "}
              {projectA.totalApartments} leiligheter
            </p>

            <div className="pa-grid">

              {filtered.map((a) => (
                <article
                  className="pa-card"
                  key={a.id}
                >

                  <FloorPlan apartment={a} />

                  <h3>Leilighet {a.id}</h3>

                  <p>
                    {a.rooms} rom ·{" "}
                    {a.bedrooms} soverom ·{" "}
                    {a.floor}. etasje
                  </p>

                  <p>
                    Pris:{" "}
                    <strong>{money(a.price)}</strong>
                  </p>

                  <p>Areal: {a.area} m²</p>

                  <p>
                    Solforhold:{" "}
                    <strong>{a.sun}</strong>
                  </p>

                  <p className="pa-saving">
                    Spar ca.{" "}
                    {money(a.marketPrice - a.price)}
                  </p>

                  <button
                    className="pa-blue"
                    onClick={() =>
                      openApartment(a)
                    }
                  >
                    Se detaljer
                  </button>

                  {compareButton(a)}

                </article>
              ))}

            </div>


            {filtered.length === 0 && (
              <div className="pa-center">

                <p>
                  Ingen leiligheter matcher
                  filtrene.
                </p>

                <button onClick={resetFilters}>
                  Vis alle
                </button>

              </div>
            )}

          </section>

        </>

      )}


      {/* 
          SAMMENLIGNINGSFELT
       */}

      {compare.length > 0 && (

        <aside className="pa-comparebar">

          <div>
            <strong>
              Sammenligning ({compare.length}/2)
            </strong>

            <div className="pa-controls">

              {compare.map((id) => (
                <button
                  key={id}
                  onClick={() =>
                    toggleCompare(id)
                  }
                  aria-label={`Fjern ${id}`}
                >
                  {id} ×
                </button>
              ))}

            </div>
          </div>

          {compare.length === 1 && (
            <p>Velg én leilighet til</p>
          )}

          <button
            className="pa-blue"
            disabled={
              comparedApartments.length !== 2
            }
            onClick={() =>
              setShowCompare(true)
            }
          >
            Se sammenligning
          </button>

          <button
            onClick={() => {
              setCompare([]);
              setShowCompare(false);
            }}
          >
            Fjern alle
          </button>

        </aside>

      )}


      {/* 
          SAMMENLIGNINGSVINDU
       */}

      {showCompare &&
        comparedApartments.length === 2 && (

        <div
          className="pa-overlay"
          onClick={() =>
            setShowCompare(false)
          }
        >

          <section
            className="pa-dialog"
            role="dialog"
            aria-modal="true"
            aria-label="Sammenlign leiligheter"
            onClick={(e) =>
              e.stopPropagation()
            }
          >

            <div className="pa-dialog-head">

              <h2>Sammenlign leiligheter</h2>

              <button
                onClick={() =>
                  setShowCompare(false)
                }
              >
                × Lukk sammenligning
              </button>

            </div>


            {/* PLANTEGNINGER */}

            <div className="pa-compare-grid">

              {comparedApartments.map((a) => (
                <div key={a.id}>
                  <h3>Leilighet {a.id}</h3>
                  <FloorPlan apartment={a} />
                </div>
              ))}

            </div>


            {/* SAMMENLIGN BOLIGINFORMASJON */}

            <table>

              <thead>
                <tr>
                  <th>Boliginformasjon</th>

                  {comparedApartments.map((a) => (
                    <th key={a.id}>{a.id}</th>
                  ))}
                </tr>
              </thead>

              <tbody>

                {comparisonFields.map((field) => (
                  <tr key={field.label}>

                    <th scope="row">
                      {field.label}
                    </th>

                    {comparedApartments.map((a) => (
                      <td
                        key={a.id}
                        className={
                          field.label ===
                          "Estimert besparelse"
                            ? "pa-saving"
                            : ""
                        }
                      >
                        {field.getValue(a)}
                      </td>
                    ))}

                  </tr>
                ))}

                <tr>

                  <th scope="row">
                    Boligønske
                  </th>

                  {comparedApartments.map((a) => (
                    <td key={a.id}>
                      {wishButton(a)}
                    </td>
                  ))}

                </tr>

              </tbody>

            </table>

            <button
              className="pa-blue"
              onClick={() =>
                setShowCompare(false)
              }
            >
              Lukk sammenligning
            </button>

          </section>

        </div>

      )}


      {/* FOOTER */}

      <footer className="pa-note pa-center">
        Fiktivt boligprosjekt · Illustrasjoner
        og priser er eksempler
      </footer>

    </main>
  );
}

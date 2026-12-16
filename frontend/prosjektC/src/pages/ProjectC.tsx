import { useState } from "react";

import type {
  Apartment,
  ApartmentTab,
  ApartmentFilters,
} from "../types/housing";

import { useHousingWishes } from "../context/useHousingWishes";

import {
  projectC,
  apartmentsC,
  formatPrice,
  calculateSaving,
  getApartmentsByFloor,
} from "../data/projectCData";

import { FloorPlan, Model, SunView } from "../components/ApartmentVisuals";

import "../styles/ProjectC.css";

// ========================================
// TYPEDEFINISJONER
// ========================================

interface ProjectCProps {
  canChoose?: boolean;
}

interface FilterOption {
  value: string;
  label: string;
}

interface FilterDefinition {
  key: keyof ApartmentFilters;
  label: string;
  options: FilterOption[];
}

// ========================================
// STANDARDVERDIER
// ========================================

const initialFilters: ApartmentFilters = {
  budget: "",
  bedrooms: "",
  floor: "",
  sun: "",
};

const tabs: ApartmentTab[] = [
  "Oversikt",
  "3D-modell",
  "Sol og utsikt",
  "Pris og besparelse",
];

const buildingFloors = Array.from(
  { length: projectC.floors },
  (_, index) => projectC.floors - index,
);

// ========================================
// FILTRERINGSALTERNATIVER
// ========================================

const filterDefinitions: FilterDefinition[] = [
  {
    key: "budget",
    label: "Budsjett",
    options: [
      { value: "5000000", label: "Opptil 5 mill." },
      { value: "5500000", label: "Opptil 5,5 mill." },
      { value: "6000000", label: "Opptil 6 mill." },
      { value: "6500000", label: "Opptil 6,5 mill." },
      { value: "7000000", label: "Opptil 7 mill." },
      { value: "7500000", label: "Opptil 7,5 mill." },
      { value: "8000000", label: "Opptil 8 mill." },
      { value: "9000000", label: "Opptil 9 mill." },
      { value: "10000000", label: "Opptil 10 mill." },
    ],
  },

  {
    key: "bedrooms",
    label: "Antall soverom",
    options: [
      { value: "1", label: "1 soverom" },
      { value: "2", label: "2 soverom" },
    ],
  },

  {
    key: "floor",
    label: "Etasje",
    options: Array.from({ length: projectC.floors }, (_, index) => ({
      value: String(index + 1),
      label: `${index + 1}. etasje`,
    })),
  },

  {
    key: "sun",
    label: "Solforhold",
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
      {
        value: "Sol hele dagen",
        label: "Sol hele dagen",
      },
    ],
  },
];

// ========================================
// PRIS OG BESPARELSE
// ========================================

function PriceInformation({ apartment }: { apartment: Apartment }) {
  const prices = [
    {
      label: "Innkjøpspris",
      value: apartment.price,
      saving: false,
    },
    {
      label: "Estimert markedspris",
      value: apartment.marketPrice,
      saving: false,
    },
    {
      label: "Estimert besparelse",
      value: calculateSaving(apartment),
      saving: true,
    },
  ];

  return (
    <div className="pc-price">
      {prices.map((price) => (
        <div key={price.label}>
          <small>{price.label}</small>

          <strong className={price.saving ? "pc-saving" : ""}>
            {formatPrice(price.value)}
          </strong>
        </div>
      ))}
    </div>
  );
}

// ========================================
// LEILIGHETSINFORMASJON
// ========================================

function getApartmentInformation(
  apartment: Apartment,
): [string, string | number][] {
  return [
    ["Antall rom", apartment.rooms],
    ["Soverom", apartment.bedrooms],
    ["Areal", `${apartment.area} m²`],
    ["Etasje", `${apartment.floor}. etasje`],
    ["Balkong", `${apartment.balcony} m²`],
    ["Solforhold", apartment.sun],
    ["Himmelretning", apartment.direction],
    ["Innflytting", projectC.completion],
  ];
}

// ========================================
// SAMMENLIGNINGSINFORMASJON
// ========================================

function getComparisonInformation(
  apartment: Apartment,
): [string, string | number][] {
  return [
    ["Innkjøpspris", formatPrice(apartment.price)],
    ["Estimert markedspris", formatPrice(apartment.marketPrice)],
    ["Estimert besparelse", formatPrice(calculateSaving(apartment))],
    ...getApartmentInformation(apartment),
  ];
}

// ========================================
// HOVEDSIDE FOR PROSJEKT C
// ========================================

export default function ProjectC({ canChoose = true }: ProjectCProps) {
  // FILTRERING

  const [filters, setFilters] = useState<ApartmentFilters>(initialFilters);

  // DETALJSIDE

  const [selectedApartment, setSelectedApartment] = useState<Apartment | null>(
    null,
  );

  const [activeTab, setActiveTab] = useState<ApartmentTab>("Oversikt");

  // SAMMENLIGNING

  const [comparisonIds, setComparisonIds] = useState<string[]>([]);

  const [comparisonOpen, setComparisonOpen] = useState<boolean>(false);

  // BOLIGØNSKER (felles liste i toppstolpen)

  const { isWish, toggleWish, canWish, lockedMessage } = useHousingWishes();

  // ========================================
  // OPPDATER FILTRE
  // ========================================

  function updateFilter(key: keyof ApartmentFilters, value: string): void {
    setFilters((previous) => ({
      ...previous,
      [key]: value,
    }));
  }

  function resetFilters(): void {
    setFilters({ ...initialFilters });
  }

  // ========================================
  // FILTRER TILGJENGELIGE LEILIGHETER
  // ========================================

  const filteredApartments = apartmentsC.filter((apartment) => {
    const matchesBudget =
      !filters.budget || apartment.price <= Number(filters.budget);

    const matchesBedrooms =
      !filters.bedrooms || apartment.bedrooms === Number(filters.bedrooms);

    const matchesFloor =
      !filters.floor || apartment.floor === Number(filters.floor);

    const matchesSun = !filters.sun || apartment.sun === filters.sun;

    return (
      apartment.available &&
      matchesBudget &&
      matchesBedrooms &&
      matchesFloor &&
      matchesSun
    );
  });

  const visibleIds = new Set(
    filteredApartments.map((apartment) => apartment.id),
  );

  // ========================================
  // ÅPNE LEILIGHETSDETALJER
  // ========================================

  function openApartment(apartment: Apartment): void {
    setSelectedApartment(apartment);
    setActiveTab("Oversikt");

    window.scrollTo({
      top: 0,
      behavior: "instant",
    });
  }

  function closeApartment(): void {
    setSelectedApartment(null);
    setActiveTab("Oversikt");

    window.scrollTo({
      top: 0,
      behavior: "instant",
    });
  }

  // ========================================
  // SAMMENLIGN MAKSIMALT TO LEILIGHETER
  // ========================================

  function toggleComparison(apartmentId: string): void {
    setComparisonIds((previous) => {
      if (previous.includes(apartmentId)) {
        return previous.filter((id) => id !== apartmentId);
      }

      if (previous.length >= 2) {
        return previous;
      }

      return [...previous, apartmentId];
    });
  }

  function clearComparison(): void {
    setComparisonIds([]);
    setComparisonOpen(false);
  }

  const comparisonApartments = comparisonIds
    .map((id) => apartmentsC.find((apartment) => apartment.id === id))
    .filter((apartment): apartment is Apartment => apartment !== undefined);

  // ========================================
  // AVKRYSNING FOR SAMMENLIGNING
  // ========================================

  function renderComparisonCheckbox(apartment: Apartment) {
    const checked = comparisonIds.includes(apartment.id);

    return (
      <label className="pc-check">
        <input
          type="checkbox"
          checked={checked}
          disabled={!checked && comparisonIds.length >= 2}
          onChange={() => toggleComparison(apartment.id)}
        />
        Legg til i sammenligning
      </label>
    );
  }

  // ========================================
  // BOLIGØNSKER
  // ========================================

  function apartmentIsSelected(apartmentId: string): boolean {
    return isWish(apartmentId, projectC.id);
  }

  function handleWish(apartment: Apartment): void {
    if (!canChoose || !canWish || !apartment.available) {
      return;
    }

    toggleWish(apartment, projectC);
  }

  // KNAPP FOR BOLIGØNSKER

  function renderWishButton(apartment: Apartment) {
    const alreadySelected = apartmentIsSelected(apartment.id);

    return (
      <button
        className={canWish ? "pc-green" : "pc-green ab-wish-locked"}
        disabled={!canChoose || !apartment.available}
        aria-disabled={!canWish}
        title={canWish ? undefined : lockedMessage || undefined}
        onClick={() => handleWish(apartment)}
      >
        {alreadySelected ? "Fjern fra boligønsker" : "Legg til boligønske"}
      </button>
    );
  }

  // ========================================
  // HOVEDINNHOLD
  // ========================================

  return (
    <main className="pc">
      {/* ========================================
          DETALJSIDE FOR LEILIGHET
      ======================================== */}

      {selectedApartment ? (
        <>
          <button className="pc-back" onClick={closeApartment}>
            ← Tilbake til Prosjekt C
          </button>

          {/* LEILIGHETSOVERSKRIFT */}

          <header className="pc-detail-header">
            <div>
              <h1>Leilighet {selectedApartment.id}</h1>

              <p>
                {selectedApartment.rooms} rom
                {" · "}
                {selectedApartment.bedrooms} soverom
                {" · "}
                {selectedApartment.floor}. etasje
                {" · "}
                {selectedApartment.area} m²
                {" · "}
                {formatPrice(selectedApartment.price)}
              </p>
            </div>

            {renderWishButton(selectedApartment)}
          </header>

          {/* DETALJFANER */}

          <div className="pc-tabs" role="tablist">
            {tabs.map((tab) => (
              <button
                key={tab}
                role="tab"
                aria-selected={activeTab === tab}
                className={activeTab === tab ? "pc-tab-active" : ""}
                onClick={() => setActiveTab(tab)}
              >
                {tab}
              </button>
            ))}
          </div>

          {/* INNHOLD I FANENE */}

          <section
            className="pc-detail-body"
            key={selectedApartment.id + activeTab}
          >
            {/* OVERSIKT */}

            {activeTab === "Oversikt" && (
              <div className="pc-overview">
                <div>
                  <FloorPlan apartment={selectedApartment} />

                  <p className="pc-note">
                    Illustrert plantegning. Ikke en faktisk arkitekttegning.
                  </p>
                </div>

                <div>
                  <h2>Om leiligheten</h2>

                  <dl>
                    {getApartmentInformation(selectedApartment).map(
                      ([label, value]) => (
                        <div key={label}>
                          <dt>{label}</dt>

                          <dd>{value}</dd>
                        </div>
                      ),
                    )}
                  </dl>

                  <PriceInformation apartment={selectedApartment} />
                </div>
              </div>
            )}

            {/* 3D-MODELL */}

            {activeTab === "3D-modell" && (
              <Model apartment={selectedApartment} />
            )}

            {/* SOL OG UTSIKT */}

            {activeTab === "Sol og utsikt" && (
              <SunView apartment={selectedApartment} />
            )}

            {/* PRIS OG BESPARELSE */}

            {activeTab === "Pris og besparelse" && (
              <>
                <h2>Pris og besparelse</h2>

                <PriceInformation apartment={selectedApartment} />

                <p className="pc-note">
                  Prisene og markedsverdiene er fiktive eksempler. Besparelsen
                  er differansen mellom estimert markedspris og innkjøpspris.
                </p>
              </>
            )}
          </section>

          {/* SAMMENLIGN LEILIGHET */}

          {renderComparisonCheckbox(selectedApartment)}
        </>
      ) : (
        <>
          {/* ========================================
              PROSJEKTOVERSIKT
          ======================================== */}

          {/* PROSJEKTINFORMASJON */}

          <header className="pc-heading">
            <h1>{projectC.name}</h1>

            <p>
              Ett bygg
              {" · "}
              {projectC.totalApartments} leiligheter
              {" · "}
              {projectC.floors} etasjer
            </p>

            <p>
              {projectC.city}
              {" · "}
              Forventet innflytting {projectC.completion}
            </p>

            <p>Utforsk leilighetene og finn boligen som passer dine behov.</p>
          </header>

          {/* ========================================
              FILTRERING
          ======================================== */}

          <section className="pc-filters">
            {filterDefinitions.map((filter) => (
              <label key={filter.key}>
                {filter.label}

                <select
                  value={filters[filter.key]}
                  onChange={(event) =>
                    updateFilter(filter.key, event.target.value)
                  }
                >
                  <option value="">Alle</option>

                  {filter.options.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </label>
            ))}

            <button className="pc-reset" onClick={resetFilters}>
              Nullstill filtre
            </button>
          </section>

          {/* ========================================
              INTERAKTIV BYGNINGSFASADE
          ======================================== */}

          <section className="pc-building-section">
            <h2>Bygget</h2>

            <p>
              Hold musepekeren over en leilighet for å se plassering og
              boliginformasjon. Klikk på leiligheten for å utforske den.
            </p>

            <div className="pc-building">
              {/* TAK */}

              <div className="pc-roof">
                <div className="pc-roof-detail" />
              </div>

              {/* ALLE FIRE ETASJER */}

              {buildingFloors.map((floor) => (
                <div key={floor} className="pc-building-row">
                  <span className="pc-floor-label">{floor}. et.</span>

                  {/* TRE LEILIGHETER PER ETASJE */}

                  {getApartmentsByFloor(floor).map((apartment, index) => {
                    const matchesFilter = visibleIds.has(apartment.id);

                    return (
                      <button
                        key={apartment.id}
                        className={[
                          "pc-unit",
                          index === 1 ? "pc-middle-unit" : "",
                          !matchesFilter ? "pc-muted" : "",
                        ].join(" ")}
                        disabled={!matchesFilter}
                        onClick={() => openApartment(apartment)}
                        aria-label={
                          `Leilighet ${apartment.id}, ` +
                          `${apartment.area} kvadratmeter, ` +
                          formatPrice(apartment.price)
                        }
                      >
                        <strong>{apartment.id}</strong>

                        {/* VINDUER */}

                        <div className="pc-windows">
                          <i />

                          <i className="pc-door" />

                          <i />
                        </div>

                        {/* BALKONG */}

                        <div className="pc-balcony" />

                        {/* HOVER-INFORMASJON */}

                        <span className="pc-tooltip">
                          <b>Leilighet {apartment.id}</b>
                          <br />
                          {apartment.area} m²
                          {" · "}
                          {apartment.bedrooms} soverom
                          <br />
                          {apartment.floor}. etasje
                          <br />
                          Balkong: {apartment.balcony} m²
                          <br />
                          {formatPrice(apartment.price)}
                          <br />
                          {apartment.sun}
                        </span>
                      </button>
                    );
                  })}
                </div>
              ))}

              {/* GRØNTOMRÅDE FORAN BYGGET */}

              <div className="pc-grass" />
            </div>

            {/* FORKLARING AV FARGENE */}

            <div className="pc-building-legend">
              <span>
                <i className="pc-legend-available" />
                Matcher filtrene
              </span>

              <span>
                <i className="pc-legend-muted" />
                Matcher ikke filtrene
              </span>
            </div>
          </section>

          {/* ========================================
              TILGJENGELIGE LEILIGHETER
          ======================================== */}

          <section>
            <h2 className="pc-center">Tilgjengelige leiligheter</h2>

            <p className="pc-center pc-note">
              Viser {filteredApartments.length}
              {" av "}
              {projectC.totalApartments}
              {" leiligheter"}
            </p>

            {/* LEILIGHETSKORT */}

            <div className="pc-grid">
              {filteredApartments.map((apartment) => (
                <article key={apartment.id} className="pc-card">
                  <FloorPlan apartment={apartment} />

                  <h3>Leilighet {apartment.id}</h3>

                  <p>
                    {apartment.rooms} rom
                    {" · "}
                    {apartment.bedrooms} soverom
                    {" · "}
                    {apartment.floor}. etasje
                  </p>

                  <p>
                    Pris: <strong>{formatPrice(apartment.price)}</strong>
                  </p>

                  <p>Areal: {apartment.area} m²</p>

                  <p>Balkong: {apartment.balcony} m²</p>

                  <p>
                    Solforhold: <strong>{apartment.sun}</strong>
                  </p>

                  <p className="pc-saving">
                    Spar ca. {formatPrice(calculateSaving(apartment))}
                  </p>

                  {/* SE LEILIGHETSDETALJER */}

                  <button
                    className="pc-blue"
                    onClick={() => openApartment(apartment)}
                  >
                    Se detaljer
                  </button>

                  {/* SAMMENLIGNING */}

                  {renderComparisonCheckbox(apartment)}
                </article>
              ))}
            </div>

            {/* INGEN RESULTATER */}

            {filteredApartments.length === 0 && (
              <div className="pc-empty">
                <h3>Ingen leiligheter funnet</h3>

                <p>Prøv å justere budsjettet eller endre filtrene.</p>

                <button className="pc-blue" onClick={resetFilters}>
                  Vis alle leiligheter
                </button>
              </div>
            )}
          </section>
        </>
      )}

      {/* ========================================
          SAMMENLIGNINGSFELT
      ======================================== */}

      {comparisonIds.length > 0 && (
        <aside className="pc-comparebar">
          <div>
            <strong>Sammenligning ({comparisonIds.length}/2)</strong>

            <div className="pc-controls">
              {comparisonIds.map((id) => (
                <button
                  key={id}
                  onClick={() => toggleComparison(id)}
                  aria-label={`Fjern ${id}`}
                >
                  {id} ×
                </button>
              ))}
            </div>
          </div>

          {comparisonIds.length === 1 && <p>Velg én leilighet til</p>}

          <button
            className="pc-blue"
            disabled={comparisonApartments.length !== 2}
            onClick={() => setComparisonOpen(true)}
          >
            Se sammenligning
          </button>

          <button className="pc-clear" onClick={clearComparison}>
            Fjern alle
          </button>
        </aside>
      )}

      {/* ========================================
          SAMMENLIGNINGSVINDU
      ======================================== */}

      {comparisonOpen && comparisonApartments.length === 2 && (
        <div className="pc-overlay" onClick={() => setComparisonOpen(false)}>
          <section
            className="pc-dialog"
            role="dialog"
            aria-modal="true"
            aria-label="Sammenlign leiligheter"
            onClick={(event) => event.stopPropagation()}
          >
            {/* OVERSKRIFT */}

            <div className="pc-dialog-head">
              <h2>Sammenlign leiligheter</h2>

              <button onClick={() => setComparisonOpen(false)}>
                × Lukk sammenligning
              </button>
            </div>

            {/* PLANTEGNINGER */}

            <div className="pc-compare-grid">
              {comparisonApartments.map((apartment) => (
                <div key={apartment.id}>
                  <h3>Leilighet {apartment.id}</h3>

                  <FloorPlan apartment={apartment} />
                </div>
              ))}
            </div>

            {/* SAMMENLIGNINGSTABELL */}

            <table>
              <thead>
                <tr>
                  <th>Boliginformasjon</th>

                  {comparisonApartments.map((apartment) => (
                    <th key={apartment.id}>{apartment.id}</th>
                  ))}
                </tr>
              </thead>

              <tbody>
                {getComparisonInformation(comparisonApartments[0]!).map(
                  ([label], rowIndex) => (
                    <tr key={label}>
                      <th scope="row">{label}</th>

                      {comparisonApartments.map((apartment) => (
                        <td
                          key={apartment.id}
                          className={
                            label === "Estimert besparelse" ? "pc-saving" : ""
                          }
                        >
                          {getComparisonInformation(apartment)[rowIndex]?.[1]}
                        </td>
                      ))}
                    </tr>
                  ),
                )}

                {/* LEGG TIL BOLIGØNSKER */}

                <tr>
                  <th scope="row">Boligønske</th>

                  {comparisonApartments.map((apartment) => (
                    <td key={apartment.id}>{renderWishButton(apartment)}</td>
                  ))}
                </tr>
              </tbody>
            </table>

            {/* LUKK SAMMENLIGNING */}

            <button
              className="pc-blue"
              onClick={() => setComparisonOpen(false)}
            >
              Lukk sammenligning
            </button>
          </section>
        </div>
      )}

      {/* FOOTER */}

      <footer className="pc-note pc-center">
        Fiktivt boligprosjekt · Solhøyveien 18
        {" · "}
        Illustrasjoner og priser er eksempler
      </footer>
    </main>
  );
}


import { useState } from "react";

import type {
  Apartment,
  ApartmentTab,
  ApartmentFilters,
} from "../types/housing";

import { useHousingWishes } from "../context/useHousingWishes";

import {
  projectB,
  apartmentsB,
  formatPrice,
  calculateSaving,
  getApartmentsByFloor,
} from "../data/projectBData";

import {
  FloorPlan,
  Model,
  SunView,
} from "../components/ApartmentVisuals";

import "../styles/ProjectB.css";



// TYPEDEFINISJONER


interface ProjectBProps {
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



// STANDARDVERDIER


const defaultFilters: ApartmentFilters = {
  budget: "",
  bedrooms: "",
  floor: "",
  sun: "",
};

const apartmentTabs: ApartmentTab[] = [
  "Oversikt",
  "3D-modell",
  "Sol og utsikt",
  "Pris og besparelse",
];

const buildingFloors = Array.from(
  { length: projectB.floors },
  (_, index) => projectB.floors - index
);



// FILTRERINGSALTERNATIVER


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
    options: Array.from(
      { length: projectB.floors },
      (_, index) => ({
        value: String(index + 1),
        label: `${index + 1}. etasje`,
      })
    ),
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



// PRISINFORMASJON


function PriceInformation({
  apartment,
}: {
  apartment: Apartment;
}) {

  const priceInformation = [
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
    <div className="pb-price">

      {priceInformation.map((item) => (

        <div key={item.label}>

          <small>{item.label}</small>

          <strong
            className={
              item.saving
                ? "pb-saving"
                : ""
            }
          >
            {formatPrice(item.value)}
          </strong>

        </div>

      ))}

    </div>
  );
}



// LEILIGHETSINFORMASJON


function getApartmentInformation(
  apartment: Apartment
): [string, string | number][] {

  return [
    ["Antall rom", apartment.rooms],
    ["Soverom", apartment.bedrooms],
    ["Areal", `${apartment.area} m²`],
    ["Etasje", `${apartment.floor}. etasje`],
    ["Balkong", `${apartment.balcony} m²`],
    ["Solforhold", apartment.sun],
    ["Himmelretning", apartment.direction],
    ["Innflytting", projectB.completion],
  ];

}



// SAMMENLIGNINGSINFORMASJON


function getComparisonInformation(
  apartment: Apartment
): [string, string | number][] {

  return [
    [
      "Innkjøpspris",
      formatPrice(apartment.price),
    ],
    [
      "Estimert markedspris",
      formatPrice(apartment.marketPrice),
    ],
    [
      "Estimert besparelse",
      formatPrice(calculateSaving(apartment)),
    ],
    ...getApartmentInformation(apartment),
  ];

}



// PROSJEKT B


export default function ProjectB({
  canChoose = true,
}: ProjectBProps) {

  // FILTRERING

  const [filters, setFilters] =
    useState<ApartmentFilters>(
      defaultFilters
    );


  // DETALJSIDE

  const [selectedApartment, setSelectedApartment] =
    useState<Apartment | null>(null);

  const [activeTab, setActiveTab] =
    useState<ApartmentTab>("Oversikt");


  // SAMMENLIGNING

  const [comparisonIds, setComparisonIds] =
    useState<string[]>([]);

  const [comparisonOpen, setComparisonOpen] =
    useState<boolean>(false);


  // BOLIGØNSKER (handlekurv i toppstolpen)

  const { isWish, toggleWish, canWish, lockedMessage } =
    useHousingWishes();

  function checkWish(apartmentId: string): boolean {

    return isWish(apartmentId, projectB.id);

  }

  function handleWish(apartment: Apartment): void {

    if (!canChoose || !canWish || !apartment.available) {
      return;
    }

    toggleWish(apartment, projectB);

  }



  // OPPDATER FILTRE
  

  function updateFilter(
    key: keyof ApartmentFilters,
    value: string
  ): void {

    setFilters((previous) => ({
      ...previous,
      [key]: value,
    }));

  }

  function resetFilters(): void {
    setFilters({ ...defaultFilters });
  }


  
  // FILTRER LEILIGHETENE
  

  const filteredApartments =
    apartmentsB.filter((apartment) => {

      if (!apartment.available) {
        return false;
      }

      if (
        filters.budget &&
        apartment.price >
          Number(filters.budget)
      ) {
        return false;
      }

      if (
        filters.bedrooms &&
        apartment.bedrooms !==
          Number(filters.bedrooms)
      ) {
        return false;
      }

      if (
        filters.floor &&
        apartment.floor !==
          Number(filters.floor)
      ) {
        return false;
      }

      if (
        filters.sun &&
        apartment.sun !== filters.sun
      ) {
        return false;
      }

      return true;

    });

  const visibleIds = new Set(
    filteredApartments.map(
      (apartment) => apartment.id
    )
  );


 
  /* ÅPNE OG LUKKE DETALJSIDEN */
  

  function openApartment(
    apartment: Apartment
  ): void {

    setSelectedApartment(apartment);
    setActiveTab("Oversikt");

    window.scrollTo({
      top: 0,
      behavior: "instant",
    });

  }

  function closeApartment(): void {

    setSelectedApartment(null);

    window.scrollTo({
      top: 0,
      behavior: "instant",
    });

  }


  
  // SAMMENLIGNING
  

  function toggleComparison(
    apartmentId: string
  ): void {

    setComparisonIds((current) => {

      if (current.includes(apartmentId)) {

        return current.filter(
          (id) => id !== apartmentId
        );

      }

      if (current.length >= 2) {
        return current;
      }

      return [...current, apartmentId];

    });

  }

  function clearComparison(): void {
    setComparisonIds([]);
    setComparisonOpen(false);
  }

  const comparisonApartments =
    comparisonIds
      .map((id) =>
        apartmentsB.find(
          (apartment) => apartment.id === id
        )
      )
      .filter(
        (apartment): apartment is Apartment =>
          apartment !== undefined
      );


  // AVKRYSNING FOR SAMMENLIGNING

  function renderComparisonCheckbox(
    apartment: Apartment
  ) {

    const checked = comparisonIds.includes(
      apartment.id
    );

    return (
      <label className="pb-check">

        <input
          type="checkbox"
          checked={checked}
          disabled={
            !checked &&
            comparisonIds.length >= 2
          }
          onChange={() =>
            toggleComparison(apartment.id)
          }
        />

        Legg til i sammenligning

      </label>
    );

  }


 
  // LEGG TIL BOLIGØNSKE
 

  function renderWishButton(
    apartment: Apartment
  ) {

    const alreadySelected = checkWish(
      apartment.id
    );

    return (
      <button
        className={canWish ? "pb-green" : "pb-green ab-wish-locked"}
        disabled={!canChoose || !apartment.available}
        aria-disabled={!canWish}
        title={canWish ? undefined : lockedMessage || undefined}
        onClick={() =>
          handleWish(apartment)
        }
      >

        {alreadySelected
          ? "Fjern fra boligønsker"
          : "Legg til boligønske"}

      </button>
    );

  }


  
  // HOVEDINNHOLD


  return (
    <main className="pb">

      {/*
          DETALJSIDE FOR LEILIGHET
       */}

      {selectedApartment ? (

        <>

          <button
            className="pb-back"
            onClick={closeApartment}
          >
            ← Tilbake til Prosjekt B
          </button>


          {/* OVERSKRIFT */}

          <header className="pb-detail-header">

            <div>

              <h1>
                Leilighet {selectedApartment.id}
              </h1>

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

          <div
            className="pb-tabs"
            role="tablist"
          >

            {apartmentTabs.map((tab) => (

              <button
                key={tab}
                role="tab"
                aria-selected={
                  activeTab === tab
                }
                className={
                  activeTab === tab
                    ? "pb-tab-active"
                    : ""
                }
                onClick={() =>
                  setActiveTab(tab)
                }
              >
                {tab}
              </button>

            ))}

          </div>


          {/* INNHOLD I DETALJFANENE */}

          <section
            className="pb-detail-body"
            key={
              selectedApartment.id +
              activeTab
            }
          >

            {/* OVERSIKT */}

            {activeTab === "Oversikt" && (

              <div className="pb-overview">

                <div>

                  <FloorPlan
                    apartment={selectedApartment}
                  />

                  <p className="pb-note">
                    Illustrert plantegning.
                    Ikke en faktisk arkitekttegning.
                  </p>

                </div>

                <div>

                  <h2>Om leiligheten</h2>

                  <dl>

                    {getApartmentInformation(
                      selectedApartment
                    ).map(([label, value]) => (

                      <div key={label}>

                        <dt>{label}</dt>

                        <dd>{value}</dd>

                      </div>

                    ))}

                  </dl>

                  <PriceInformation
                    apartment={selectedApartment}
                  />

                </div>

              </div>

            )}


            {/* 3D-MODELL */}

            {activeTab === "3D-modell" && (

              <Model
                apartment={selectedApartment}
              />

            )}


            {/* SOL OG UTSIKT */}

            {activeTab === "Sol og utsikt" && (

              <SunView
                apartment={selectedApartment}
              />

            )}


            {/* PRIS OG BESPARELSE */}

            {activeTab === "Pris og besparelse" && (

              <>

                <h2>Pris og besparelse</h2>

                <PriceInformation
                  apartment={selectedApartment}
                />

                <p className="pb-note">
                  Prisene og markedsverdiene er
                  fiktive eksempler.
                  Besparelsen er differansen mellom
                  estimert markedspris og innkjøpspris.
                </p>

              </>

            )}

          </section>


          {renderComparisonCheckbox(
            selectedApartment
          )}

        </>

      ) : (

        <>

          {/* 
              PROSJEKTOVERSIKT
           */}

          {/* PROSJEKTINFORMASJON */}

          <header className="pb-heading">

            <h1>{projectB.name}</h1>

            <p>
              Ett bygg · {projectB.totalApartments}
              {" leiligheter · "}
              {projectB.floors} etasjer
            </p>

            <p>
              {projectB.city} · Forventet innflytting
              {" "}
              {projectB.completion}
            </p>

            <p>
              Utforsk leilighetene og finn
              boligen som passer dine behov.
            </p>

          </header>


          {/* 
              FILTRERING
          */}

          <section className="pb-filters">

            {filterDefinitions.map(
              (filter) => (

                <label key={filter.key}>

                  {filter.label}

                  <select
                    value={filters[filter.key]}
                    onChange={(event) =>
                      updateFilter(
                        filter.key,
                        event.target.value
                      )
                    }
                  >

                    <option value="">
                      Alle
                    </option>

                    {filter.options.map(
                      (option) => (

                        <option
                          key={option.value}
                          value={option.value}
                        >
                          {option.label}
                        </option>

                      )
                    )}

                  </select>

                </label>

              )
            )}

            <button
              className="pb-reset"
              onClick={resetFilters}
            >
              Nullstill filtre
            </button>

          </section>


          {/* 
              INTERAKTIV BYGNINGSOVERSIKT
           */}

          <section className="pb-building-section">

            <h2>Bygget</h2>

            <p>
              Hold musepekeren over en leilighet
              for å se plassering og boliginformasjon.
              Klikk på leiligheten for å utforske den.
            </p>

            <div className="pb-building">

              {/* TAK */}

              <div className="pb-roof">

                <div className="pb-roof-detail" />

              </div>


              {/* ALLE FEM ETASJER */}

              {buildingFloors.map((floor) => (

                <div
                  className="pb-building-row"
                  key={floor}
                >

                  <span className="pb-floor-label">

                    {floor}. et.

                  </span>


                  {/* LEILIGHETER I ETASJEN */}

                  {getApartmentsByFloor(
                    floor
                  ).map((apartment, index) => {

                    const matchesFilter =
                      visibleIds.has(
                        apartment.id
                      );

                    return (

                      <button
                        key={apartment.id}
                        className={[
                          "pb-unit",
                          index === 1
                            ? "pb-middle-unit"
                            : "",
                          !matchesFilter
                            ? "pb-muted"
                            : "",
                        ].join(" ")}
                        disabled={!matchesFilter}
                        onClick={() =>
                          openApartment(apartment)
                        }
                        aria-label={
                          `Leilighet ${apartment.id}, ` +
                          `${apartment.area} kvadratmeter, ` +
                          formatPrice(apartment.price)
                        }
                      >

                        <strong>
                          {apartment.id}
                        </strong>


                        {/* VINDUER */}

                        <div className="pb-windows">

                          <i />

                          <i className="pb-door" />

                          <i />

                        </div>


                        {/* BALKONG */}

                        <div className="pb-balcony" />


                        {/* HOVER-INFORMASJON */}

                        <span className="pb-tooltip">

                          <b>
                            Leilighet {apartment.id}
                          </b>

                          <br />

                          {apartment.area} m²
                          {" · "}
                          {apartment.bedrooms} soverom

                          <br />

                          {apartment.floor}. etasje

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

              <div className="pb-grass" />

            </div>


            {/* FORKLARING AV FARGENE */}

            <div className="pb-building-legend">

              <span>
                <i className="pb-legend-available" />

                Matcher filtrene
              </span>

              <span>
                <i className="pb-legend-muted" />

                Matcher ikke filtrene
              </span>

            </div>

          </section>


          {/* 
              TILGJENGELIGE LEILIGHETER
           */}

          <section>

            <h2 className="pb-center">
              Tilgjengelige leiligheter
            </h2>

            <p className="pb-center pb-note">

              Viser {filteredApartments.length}
              {" av "}
              {projectB.totalApartments}
              {" leiligheter"}

            </p>


            {/* LEILIGHETSKORT */}

            <div className="pb-grid">

              {filteredApartments.map(
                (apartment) => (

                  <article
                    className="pb-card"
                    key={apartment.id}
                  >

                    <FloorPlan
                      apartment={apartment}
                    />

                    <h3>
                      Leilighet {apartment.id}
                    </h3>

                    <p>
                      {apartment.rooms} rom
                      {" · "}
                      {apartment.bedrooms} soverom
                      {" · "}
                      {apartment.floor}. etasje
                    </p>

                    <p>
                      Pris:{" "}

                      <strong>
                        {formatPrice(apartment.price)}
                      </strong>
                    </p>

                    <p>
                      Areal: {apartment.area} m²
                    </p>

                    <p>
                      Balkong: {apartment.balcony} m²
                    </p>

                    <p>
                      Solforhold:{" "}

                      <strong>
                        {apartment.sun}
                      </strong>

                    </p>

                    <p className="pb-saving">

                      Spar ca.{" "}

                      {formatPrice(
                        calculateSaving(apartment)
                      )}

                    </p>

                    <button
                      className="pb-blue"
                      onClick={() =>
                        openApartment(apartment)
                      }
                    >
                      Se detaljer
                    </button>

                    {renderComparisonCheckbox(
                      apartment
                    )}

                  </article>

                )
              )}

            </div>


            {/* INGEN RESULTATER */}

            {filteredApartments.length === 0 && (

              <div className="pb-empty">

                <h3>
                  Ingen leiligheter funnet
                </h3>

                <p>
                  Prøv å justere budsjettet
                  eller endre filtrene.
                </p>

                <button
                  className="pb-blue"
                  onClick={resetFilters}
                >
                  Vis alle leiligheter
                </button>

              </div>

            )}

          </section>

        </>

      )}


      {/*
          SAMMENLIGNINGSFELT
       */}

      {comparisonIds.length > 0 && (

        <aside className="pb-comparebar">

          <div>

            <strong>
              Sammenligning
              {" "}
              ({comparisonIds.length}/2)
            </strong>

            <div className="pb-controls">

              {comparisonIds.map((id) => (

                <button
                  key={id}
                  onClick={() =>
                    toggleComparison(id)
                  }
                  aria-label={`Fjern ${id}`}
                >

                  {id} ×

                </button>

              ))}

            </div>

          </div>


          {comparisonIds.length === 1 && (

            <p>
              Velg én leilighet til
            </p>

          )}


          <button
            className="pb-blue"
            disabled={
              comparisonApartments.length !== 2
            }
            onClick={() =>
              setComparisonOpen(true)
            }
          >
            Se sammenligning
          </button>

          <button
            className="pb-clear"
            onClick={clearComparison}
          >
            Fjern alle
          </button>

        </aside>

      )}


      {/* 
          SAMMENLIGNINGSVINDU
       */}

      {comparisonOpen &&
        comparisonApartments.length === 2 && (

          <div
            className="pb-overlay"
            onClick={() =>
              setComparisonOpen(false)
            }
          >

            <section
              className="pb-dialog"
              role="dialog"
              aria-modal="true"
              aria-label="Sammenlign leiligheter"
              onClick={(event) =>
                event.stopPropagation()
              }
            >

              <div className="pb-dialog-head">

                <h2>Sammenlign leiligheter</h2>

                <button
                  onClick={() =>
                    setComparisonOpen(false)
                  }
                >
                  × Lukk sammenligning
                </button>

              </div>


              {/* SAMMENLIGN PLANTEGNINGENE */}

              <div className="pb-compare-grid">

                {comparisonApartments.map(
                  (apartment) => (

                    <div key={apartment.id}>

                      <h3>
                        Leilighet {apartment.id}
                      </h3>

                      <FloorPlan
                        apartment={apartment}
                      />

                    </div>

                  )
                )}

              </div>


              {/* SAMMENLIGN BOLIGDATA */}

              <table>

                <thead>

                  <tr>

                    <th>
                      Boliginformasjon
                    </th>

                    {comparisonApartments.map(
                      (apartment) => (

                        <th key={apartment.id}>

                          {apartment.id}

                        </th>

                      )
                    )}

                  </tr>

                </thead>

                <tbody>

                  {getComparisonInformation(
                    comparisonApartments[0]!
                  ).map(([label], rowIndex) => (

                    <tr key={label}>

                      <th scope="row">

                        {label}

                      </th>

                      {comparisonApartments.map(
                        (apartment) => (

                          <td
                            key={apartment.id}
                            className={
                              label ===
                              "Estimert besparelse"
                                ? "pb-saving"
                                : ""
                            }
                          >

                            {
                              getComparisonInformation(
                                apartment
                              )[rowIndex]?.[1]
                            }

                          </td>

                        )
                      )}

                    </tr>

                  ))}


                  {/* LEGG TIL BOLIGØNSKER */}

                  <tr>

                    <th scope="row">

                      Boligønske

                    </th>

                    {comparisonApartments.map(
                      (apartment) => (

                        <td key={apartment.id}>

                          {renderWishButton(
                            apartment
                          )}

                        </td>

                      )
                    )}

                  </tr>

                </tbody>

              </table>


              {/* LUKK UTEN Å MISTE VALGENE */}

              <button
                className="pb-blue"
                onClick={() =>
                  setComparisonOpen(false)
                }
              >
                Lukk sammenligning
              </button>

            </section>

          </div>

        )}


      {/* FOOTER */}

      <footer className="pb-note pb-center">

        Fiktivt boligprosjekt · Harald Sohlbergsvei 7
        {" · "}
        Illustrasjoner og priser er eksempler

      </footer>

    </main>
  );
}
import { useState } from "react";
import type { CSSProperties } from "react";

import type {
  Apartment,
  RoomLayout,
  Season,
  Direction,
} from "../types/housing";



// TYPEDEFINISJONER


interface ApartmentProps {
  apartment: Apartment;
}


// PLANTEGNINGER FOR PROSJEKT B


export function getRoomLayout(
  apartment: Apartment
): RoomLayout[] {

  if (apartment.bedrooms === 2) {
    return [
      ["Sov 1", 0, 0, 34, 34],
      ["Sov 2", 34, 0, 35, 34],
      ["Bad", 69, 0, 31, 20],
      ["Entré", 69, 20, 31, 14],
      ["Kjøkken", 0, 34, 32, 41],
      ["Stue", 32, 34, 68, 41],
    ];
  }

  if (apartment.area >= 54) {
    return [
      ["Soverom", 0, 0, 42, 32],
      ["Bad", 42, 0, 28, 32],
      ["Entré", 70, 0, 30, 32],
      ["Kjøkken", 0, 32, 32, 43],
      ["Stue", 32, 32, 68, 43],
    ];
  }

  return [
    ["Soverom", 0, 0, 46, 37],
    ["Entré", 46, 0, 26, 37],
    ["Bad", 72, 0, 28, 37],
    ["Stue/kjøkken", 0, 37, 100, 38],
  ];
}



// VISUELL PLANTEGNING


export function FloorPlan({
  apartment,
}: ApartmentProps) {

  const rooms = getRoomLayout(apartment);

  const balconyWidth = Math.min(
    76,
    28 + apartment.balcony * 2.5
  );

  const balconyX =
    (100 - balconyWidth) / 2;

  return (
    <svg
      className="pb-plan"
      viewBox="-5 -5 110 100"
      role="img"
      aria-label={`Illustrert plantegning for ${apartment.id}`}
    >

      {/* BALKONG */}

      <rect
        x={balconyX}
        y="75"
        width={balconyWidth}
        height="13"
        fill="#e5eef2"
        stroke="#657786"
        strokeDasharray="2 2"
      />

      <text
        x="50"
        y="82"
        textAnchor="middle"
        dominantBaseline="middle"
        fontSize="4"
        fill="#425460"
      >
        Balkong {apartment.balcony} m²
      </text>


      {/* ROM */}

      {rooms.map(
        ([name, x, y, width, height]) => (
          <g key={name}>

            <rect
              x={x}
              y={y}
              width={width}
              height={height}
              fill={
                name === "Bad"
                  ? "#e4edf0"
                  : name === "Kjøkken"
                    ? "#ede8df"
                    : "#f8f9f7"
              }
              stroke="#435460"
              strokeWidth="1.2"
            />

            <text
              x={x + width / 2}
              y={y + height / 2}
              textAnchor="middle"
              dominantBaseline="middle"
              fontSize="4.5"
              fill="#425460"
            >
              {name}
            </text>

          </g>
        )
      )}


      {/* VINDUER */}

      <path
        d="M8 0H27 M42 0H58 M8 75H23 M77 75H93"
        stroke="#8faebf"
        strokeWidth="2.5"
      />


      {/* BALKONGDØR */}

      <path
        d="M43 75H57"
        stroke="#8faebf"
        strokeWidth="3"
      />

    </svg>
  );
}



// INTERAKTIV 3D-MODELL


export function Model({
  apartment,
}: ApartmentProps) {

  const [rotation, setRotation] =
    useState<number>(30);

  const [automatic, setAutomatic] =
    useState<boolean>(false);

  const [showWalls, setShowWalls] =
    useState<boolean>(true);

  const [topView, setTopView] =
    useState<boolean>(false);

  const rooms = getRoomLayout(apartment);

  const modelStyle: CSSProperties & {
    "--angle": string;
  } = {
    "--angle": `${rotation}deg`,
  };


  // NULLSTILL MODELL

  const resetModel = (): void => {
    setRotation(30);
    setAutomatic(false);
    setShowWalls(true);
    setTopView(false);
  };

  return (
    <section className="pb-model">

      {/* KONTROLLER */}

      <div className="pb-controls">

        <label>
          Roter

          <input
            type="range"
            min="0"
            max="360"
            value={rotation}
            onChange={(event) => {
              setAutomatic(false);
              setRotation(
                Number(event.target.value)
              );
            }}
          />

          {rotation}°
        </label>


        {/* AUTOMATISK Roter */}

        <button
          onClick={() =>
            setAutomatic((value) => !value)
          }
        >
          {automatic
            ? "Stopp rotasjon"
            : "Auto-roter"}
        </button>


        {/* VIS ELLER SKJUL VEGGER */}

        <button
          onClick={() =>
            setShowWalls((value) => !value)
          }
        >
          {showWalls
            ? "Skjul vegger"
            : "Vis vegger"}
        </button>


        {/* VISNING OVENFRA */}

        <button
          onClick={() =>
            setTopView((value) => !value)
          }
        >
          {topView
            ? "Perspektiv"
            : "Ovenfra"}
        </button>


        {/* NULLSTILL */}

        <button onClick={resetModel}>
          Nullstill modell
        </button>

      </div>


      {/* 3D-VISNING */}

      <div className="pb-model-stage">

        <div
          className={`pb-model-tilt ${
            topView ? "pb-top" : ""
          }`}
        >

          <div
            className={`pb-model-rotation ${
              automatic ? "pb-spin" : ""
            }`}
            style={modelStyle}
          >

            <div className="pb-model-floor">

              {rooms.map(
                ([name, x, y, width, height]) => (

                  <div
                    key={name}
                    className="pb-model-room"
                    style={{
                      left: `${x}%`,
                      top: `${(y / 75) * 100}%`,
                      width: `${width}%`,
                      height: `${
                        (height / 75) * 100
                      }%`,
                      backgroundColor:
                        name === "Bad"
                          ? "#dbe7eb"
                          : name === "Kjøkken"
                            ? "#e5d8c6"
                            : "#eee5d7",
                    }}
                  >

                    <span>{name}</span>

                    {showWalls && (
                      <>
                        <i className="pb-wall-x" />
                        <i className="pb-wall-y" />
                      </>
                    )}

                  </div>

                )
              )}


              {/* BALKONG */}

              <div
                className="pb-model-balcony"
                style={{
                  width: `${
                    Math.min(
                      76,
                      28 + apartment.balcony * 2.5
                    )
                  }%`,
                }}
              >
                Balkong
              </div>

            </div>

          </div>

        </div>

      </div>

      <p className="pb-note">
        Forenklet 3D-illustrasjon basert på en
        fiktiv plantegning.
      </p>

    </section>
  );
}


// 
// ÅRSTIDER OG SOLFORHOLD
// 

interface SeasonInformation {
  sunrise: number;
  sunset: number;
  sunlight: number;
  sky: string;
  ground: string;
  trees: string;
}

const seasonInformation: Record<
  Season,
  SeasonInformation
> = {

  Vår: {
    sunrise: 6,
    sunset: 20,
    sunlight: 6,
    sky: "#bbdce9",
    ground: "#a2b88a",
    trees: "#83a96b",
  },

  Sommer: {
    sunrise: 4.5,
    sunset: 22,
    sunlight: 9,
    sky: "#8bc8e8",
    ground: "#85a66d",
    trees: "#42774d",
  },

  Høst: {
    sunrise: 7,
    sunset: 18,
    sunlight: 4.5,
    sky: "#bdcdd8",
    ground: "#c8a372",
    trees: "#b47b42",
  },

  Vinter: {
    sunrise: 9,
    sunset: 15,
    sunlight: 2,
    sky: "#d6e4ed",
    ground: "#edf2f5",
    trees: "#899b98",
  },

};

const seasons: Season[] = [
  "Vår",
  "Sommer",
  "Høst",
  "Vinter",
];



// RETNING OG SOLTID


const directionOffsets: Record<
  Direction,
  number
> = {
  Nord: 0.4,
  Nordøst: 0.1,
  Øst: 0,
  Sørøst: 0.15,
  Sør: 0.5,
  Sørvest: 0.75,
  Vest: 1,
  Nordvest: 0.9,
};

function calculateSunlight(
  apartment: Apartment,
  season: Season
) {

  const data = seasonInformation[season];

  const daylight =
    data.sunset - data.sunrise;

  const floorBonus =
    (apartment.floor - 1) * 0.5;

  const directionFactor =
    apartment.direction === "Sør"
      ? 1.2
      : apartment.direction === "Nord"
        ? 0.3
        : apartment.direction === "Nordøst" ||
            apartment.direction === "Nordvest"
          ? 0.55
          : 0.9;

  const estimatedHours =
    (data.sunlight + floorBonus) *
    directionFactor;

  const hours = Math.min(
    daylight,
    Math.max(
      0,
      Math.round(estimatedHours * 2) / 2
    )
  );

  const availableTime = daylight - hours;

  const directStart =
    data.sunrise +
    availableTime *
      directionOffsets[apartment.direction];

  return {
    hours,
    start: directStart,
    end: directStart + hours,
  };
}



// FORMATER KLOKKESLETT


function formatTime(value: number): string {

  const totalMinutes =
    Math.round(value * 60);

  const hour = Math.floor(
    totalMinutes / 60
  );

  const minutes =
    totalMinutes % 60;

  return (
    String(hour).padStart(2, "0") +
    ":" +
    String(minutes).padStart(2, "0")
  );
}



// SOL OG UTSIKT


export function SunView({
  apartment,
}: ApartmentProps) {

  const [season, setSeason] =
    useState<Season>("Sommer");

  const [time, setTime] =
    useState<number>(12);

  const data = seasonInformation[season];

  const sunlight = calculateSunlight(
    apartment,
    season
  );

  const isDaylight =
    time >= data.sunrise &&
    time <= data.sunset;

  const hasDirectSun =
    isDaylight &&
    time >= sunlight.start &&
    time <= sunlight.end;

  const sunProgress =
    (time - data.sunrise) /
    (data.sunset - data.sunrise);

  const heightOffset =
    (apartment.floor - 1) * 7;


  return (
    <section className="pb-sun-section">

      {/* ÅRSTIDER OG KLOKKESLETT */}

      <div className="pb-controls">

        {seasons.map((item) => (

          <button
            key={item}
            className={
              season === item
                ? "pb-active"
                : ""
            }
            onClick={() => setSeason(item)}
          >
            {item}
          </button>

        ))}

        <label className="pb-time">

          Klokkeslett

          <input
            type="range"
            min="4"
            max="23"
            step="0.5"
            value={time}
            onChange={(event) =>
              setTime(
                Number(event.target.value)
              )
            }
          />

          {formatTime(time)}

        </label>

      </div>


      {/* ILLUSTRERT UTSIKT FRA BALKONG */}

      <svg
        className="pb-scene"
        viewBox="0 0 800 330"
        role="img"
        aria-label={`Illustrert utsikt fra ${apartment.id} om ${season.toLowerCase()} klokken ${formatTime(time)}`}
      >

        {/* HIMMEL */}

        <rect
          width="800"
          height="330"
          fill={
            isDaylight
              ? data.sky
              : "#26384c"
          }
        />


        {/* SOL */}

        {isDaylight && (

          <circle
            cx={65 + sunProgress * 670}
            cy={
              150 -
              Math.sin(
                sunProgress * Math.PI
              ) * 115
            }
            r="23"
            fill="#ffe391"
          />

        )}


        {/* MÅNE */}

        {!isDaylight && (

          <circle
            cx="670"
            cy="48"
            r="17"
            fill="#e7edf3"
          />

        )}


        {/* LANDSKAP */}

        <path
          d={`M0 ${170 + heightOffset}
              L100 ${105 + heightOffset}
              L195 ${145 + heightOffset}
              L310 ${85 + heightOffset}
              L420 ${145 + heightOffset}
              L550 ${95 + heightOffset}
              L680 ${155 + heightOffset}
              L800 ${105 + heightOffset}
              V330H0Z`}
          fill={data.ground}
        />

        <rect
          x="0"
          y="215"
          width="800"
          height="115"
          fill={data.ground}
        />


        {/* BOLIGOMRÅDE */}

        {[80, 210, 490, 630].map(
          (x, index) => (

            <g
              key={x}
              transform={`translate(
                ${x},
                ${145 + heightOffset}
              )`}
            >

              <rect
                width="90"
                height="100"
                fill={
                  index % 2 === 0
                    ? "#d5c5b3"
                    : "#c0c9cc"
                }
                stroke="#a6a9a5"
              />

              <path
                d="M-5 0L45 -28L95 0Z"
                fill="#596b75"
              />

              {[0, 1, 2].map((row) =>
                [0, 1].map((column) => (

                  <rect
                    key={`${row}-${column}`}
                    x={13 + column * 38}
                    y={15 + row * 26}
                    width="24"
                    height="18"
                    fill={
                      isDaylight
                        ? "#9fbccb"
                        : "#e9cf8a"
                    }
                    stroke="#ffffff"
                    strokeWidth="1.5"
                  />

                ))
              )}

            </g>

          )
        )}


        {/* TRÆR OG GRØNTOMRÅDE */}

        {Array.from(
          { length: 17 },
          (_, index) => {

            const x = 20 + index * 48;

            const y =
              205 +
              (index % 3) * 12 +
              heightOffset / 2;

            return (
              <g
                key={index}
                transform={`translate(${x} ${y})`}
              >

                <rect
                  x="-3"
                  y="0"
                  width="6"
                  height="40"
                  fill="#80664c"
                />

                <circle
                  cx="0"
                  cy="-8"
                  r="20"
                  fill={data.trees}
                />

                <circle
                  cx="-10"
                  cy="3"
                  r="13"
                  fill={data.trees}
                />

                <circle
                  cx="10"
                  cy="3"
                  r="14"
                  fill={data.trees}
                />

              </g>
            );
          }
        )}


        {/* SNØ PÅ TAKENE */}

        {season === "Vinter" &&
          [80, 210, 490, 630].map((x) => (

            <path
              key={x}
              d={`M${x - 5}
                ${145 + heightOffset}
                L${x + 45}
                ${117 + heightOffset}
                L${x + 95}
                ${145 + heightOffset}Z`}
              fill="#f9fcff"
            />

          ))
        }


        {/* NATTVISNING */}

        {!isDaylight && (

          <rect
            y="95"
            width="800"
            height="235"
            fill="#182737"
            opacity="0.35"
          />

        )}


        {/* BALKONGGULV */}

        <rect
          y="300"
          width="800"
          height="30"
          fill="#b4aa9e"
        />


        {/* BALKONGREKKVERK */}

        <rect
          y="255"
          width="800"
          height="49"
          fill="#a7c0cd"
          opacity="0.35"
        />

        <path
          d="M0 255H800M0 304H800"
          stroke="#465762"
          strokeWidth="6"
        />

        {Array.from(
          { length: 17 },
          (_, index) => (

            <path
              key={index}
              d={`M${index * 50} 255v49`}
              stroke="#465762"
              strokeWidth="3"
            />

          )
        )}

      </svg>


      <p className="pb-note">
        Fiktiv illustrasjon av utsikt fra
        leiligheten i {apartment.floor}. etasje.
        Landskapet og solforholdene er ikke
        basert på faktiske målinger.
      </p>


      {/* SOLINFORMASJON */}

      <div className="pb-sun-info">

        <div>

          <h3>Balkong og solforhold</h3>

          <p>
            Himmelretning:{" "}
            <strong>
              {apartment.direction}
            </strong>
          </p>

          <p>
            Balkong:{" "}
            <strong>
              {apartment.balcony} m²
            </strong>
          </p>

          <p>
            Klokken {formatTime(time)}:{" "}

            <strong>
              {hasDirectSun
                ? "Direkte sol"
                : "Ingen direkte sol"}
            </strong>

          </p>

        </div>


        {/* TIDSLINJE */}

        <div>

          <h3>
            Sol gjennom dagen
          </h3>

          <div className="pb-timeline">

            <i
              style={{
                left: `${
                  (data.sunrise / 24) * 100
                }%`,
                width: `${
                  ((data.sunset - data.sunrise) /
                    24) * 100
                }%`,
                background: "#b8c5ce",
              }}
            />

            <i
              style={{
                left: `${
                  (sunlight.start / 24) * 100
                }%`,
                width: `${
                  (sunlight.hours / 24) * 100
                }%`,
                background: "#e6b94f",
              }}
            />

            <b
              style={{
                left: `${(time / 24) * 100}%`,
              }}
            />

          </div>

          <div className="pb-hours">
            <span>00</span>
            <span>06</span>
            <span>12</span>
            <span>18</span>
            <span>24</span>
          </div>

          <p>
            Direkte sol fra{" "}
            {formatTime(sunlight.start)}
            {" til "}
            {formatTime(sunlight.end)}
          </p>

          <p>
            Estimert soltid:{" "}
            <strong>
              {sunlight.hours.toLocaleString(
                "nb-NO"
              )} timer
            </strong>
          </p>

        </div>

      </div>


      {/* SAMMENLIGN ÅRSTIDENE */}

      <h3>Solforhold gjennom året</h3>

      <div className="pb-season-grid">

        {seasons.map((item) => {

          const result = calculateSunlight(
            apartment,
            item
          );

          return (

            <button
              key={item}
              className={
                season === item
                  ? "pb-active"
                  : ""
              }
              onClick={() => setSeason(item)}
            >

              <span>{item}</span>

              <strong>
                {result.hours.toLocaleString(
                  "nb-NO"
                )} t
              </strong>

              <small>Estimert direkte sol</small>

            </button>

          );
        })}

      </div>

      <p className="pb-note">
        Solberegningene er illustrative og
        tar utgangspunkt i årstid, himmelretning
        og etasje. De er ikke faktiske
        solberegninger for eiendommen.
      </p>

    </section>
  );
}
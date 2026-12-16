
import { useState } from "react";
import type { CSSProperties } from "react";

import type {
  Apartment,
  RoomLayout,
  Season,
  Direction,
} from "../types/housing";


// ========================================
// TYPEDEFINISJONER
// ========================================

interface ApartmentProps {
  apartment: Apartment;
}


// ========================================
// PLANTEGNINGER FOR PROSJEKT C
// ========================================

export function getRoomLayout(
  apartment: Apartment
): RoomLayout[] {

  // Leiligheter med to soverom

  if (apartment.bedrooms === 2) {
    return [
      ["Sov 1", 0, 0, 40, 32],
      ["Sov 2", 40, 0, 35, 32],
      ["Bad", 75, 0, 25, 20],
      ["Entré", 75, 20, 25, 12],
      ["Stue", 0, 32, 65, 43],
      ["Kjøkken", 65, 32, 35, 43],
    ];
  }


  // Større leiligheter med ett soverom

  if (apartment.area >= 53) {
    return [
      ["Soverom", 0, 0, 40, 35],
      ["Bad", 40, 0, 25, 35],
      ["Entré", 65, 0, 35, 35],
      ["Stue", 0, 35, 65, 40],
      ["Kjøkken", 65, 35, 35, 40],
    ];
  }


  // Mindre leiligheter med ett soverom

  return [
    ["Soverom", 0, 0, 42, 38],
    ["Bad", 42, 0, 30, 38],
    ["Entré", 72, 0, 28, 38],
    ["Stue/kjøkken", 0, 38, 100, 37],
  ];
}


// ========================================
// VISUELL PLANTEGNING
// ========================================

export function FloorPlan({
  apartment,
}: ApartmentProps) {

  const rooms = getRoomLayout(apartment);

  const balconyWidth = Math.min(
    78,
    30 + apartment.balcony * 2.5
  );

  const balconyX =
    (100 - balconyWidth) / 2;

  return (
    <svg
      className="pc-plan"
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


      {/* ROMINNDELING */}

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
        d="M10 0H30 M48 0H65 M8 75H25 M75 75H92"
        stroke="#8faebf"
        strokeWidth="2.5"
      />


      {/* BALKONGDØR */}

      <path
        d="M40 75H60"
        stroke="#8faebf"
        strokeWidth="3"
      />

    </svg>
  );
}


// ========================================
// INTERAKTIV 3D-MODELL
// ========================================

export function Model({
  apartment,
}: ApartmentProps) {

  const [angle, setAngle] =
    useState<number>(40);

  const [autoRotate, setAutoRotate] =
    useState<boolean>(false);

  const [showWalls, setShowWalls] =
    useState<boolean>(true);

  const [topView, setTopView] =
    useState<boolean>(false);

  const rooms = getRoomLayout(apartment);

  const rotationStyle: CSSProperties & {
    "--angle": string;
  } = {
    "--angle": `${angle}deg`,
  };



  return (
    <section className="pc-model">

      {/* KONTROLLER */}

      <div className="pc-controls">

        <label>
          Roter

          <input
            type="range"
            min="0"
            max="360"
            value={angle}
            onChange={(event) => {
              setAutoRotate(false);
              setAngle(
                Number(event.target.value)
              );
            }}
          />

        </label>


        {/* AUTOMATISK ROTASJON */}

        <button
          onClick={() =>
            setAutoRotate((previous) => !previous)
          }
        >
          {autoRotate
            ? "Stopp rotasjon"
            : "Auto-roter"}
        </button>


        {/* VIS ELLER SKJUL VEGGER */}

        <button
          onClick={() =>
            setShowWalls((previous) => !previous)
          }
        >
          {showWalls
            ? "Skjul vegger"
            : "Vis vegger"}
        </button>


        {/* VISNING OVENFRA */}

        <button
          onClick={() =>
            setTopView((previous) => !previous)
          }
        >
          {topView
            ? "Perspektiv"
            : "Ovenfra"}
        </button>


      </div>


      {/* 3D-VISNING */}

      <div className="pc-model-stage">

        <div
          className={`pc-model-tilt ${
            topView ? "pc-top" : ""
          }`}
        >

          <div
            className={`pc-model-rotation ${
              autoRotate ? "pc-spin" : ""
            }`}
            style={rotationStyle}
          >

            <div className="pc-model-floor">

              {rooms.map(
                ([name, x, y, width, height]) => (

                  <div
                    key={name}
                    className="pc-model-room"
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
                        <i className="pc-wall-x" />
                        <i className="pc-wall-y" />
                      </>
                    )}

                  </div>

                )
              )}


              {/* BALKONG */}

              <div
                className="pc-model-balcony"
                style={{
                  width: `${
                    Math.min(
                      78,
                      30 + apartment.balcony * 2.5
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


      <p className="pc-note">
        Forenklet interaktiv 3D-prototype basert på
        illustrert plantegning, ikke en arkitektmodell.
      </p>

    </section>
  );
}


// ========================================
// ÅRSTIDER OG SOLFORHOLD
// ========================================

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
    sunlight: 6.5,
    sky: "#bcdce9",
    ground: "#a4bd88",
    trees: "#86ad70",
  },

  Sommer: {
    sunrise: 4.5,
    sunset: 22,
    sunlight: 8.5,
    sky: "#86c6e8",
    ground: "#83a56d",
    trees: "#477b50",
  },

  Høst: {
    sunrise: 7,
    sunset: 18,
    sunlight: 5,
    sky: "#bdcdd8",
    ground: "#c5a16b",
    trees: "#b77e45",
  },

  Vinter: {
    sunrise: 9,
    sunset: 15,
    sunlight: 2.5,
    sky: "#d5e3ed",
    ground: "#edf2f5",
    trees: "#879b94",
  },

};

const seasons: Season[] = [
  "Vår",
  "Sommer",
  "Høst",
  "Vinter",
];


// ========================================
// HIMMELRETNING OG SOLTID
// ========================================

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

function getSunConditions(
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

  const availableTime =
    daylight - hours;

  const directStart =
    data.sunrise +
    availableTime *
      directionOffsets[apartment.direction];

  const directEnd =
    directStart + hours;

  return {
    hours,
    directStart,
    directEnd,
  };
}


// ========================================
// FORMATER KLOKKESLETT
// ========================================

function formatTime(value: number): string {

  const totalMinutes =
    Math.round(value * 60);

  const hour =
    Math.floor(totalMinutes / 60);

  const minutes =
    totalMinutes % 60;

  return (
    String(hour).padStart(2, "0") +
    ":" +
    String(minutes).padStart(2, "0")
  );
}


// ========================================
// SOL OG UTSIKT
// ========================================

export function SunView({
  apartment,
}: ApartmentProps) {

  const [season, setSeason] =
    useState<Season>("Sommer");

  const [time, setTime] =
    useState<number>(13);

  const data =
    seasonInformation[season];

  const sunlight =
    getSunConditions(apartment, season);

  const daylight =
    time >= data.sunrise &&
    time <= data.sunset;

  const directSun =
    daylight &&
    time >= sunlight.directStart &&
    time <= sunlight.directEnd;

  const sunProgress =
    (time - data.sunrise) /
    (data.sunset - data.sunrise);

  const floorOffset =
    (apartment.floor - 1) * 9;


  return (
    <section className="pc-sun-section">

      {/* VELG ÅRSTID OG KLOKKESLETT */}

      <div className="pc-controls">

        {seasons.map((item) => (

          <button
            key={item}
            className={
              season === item
                ? "pc-active"
                : ""
            }
            onClick={() => setSeason(item)}
          >
            {item}
          </button>

        ))}


        <label className="pc-time">

          Klokkeslett

          <input
            type="range"
            min="4"
            max="22"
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


      {/* ========================================
          ILLUSTRERT UTSIKT FRA BALKONG
      ======================================== */}

      <svg
        className="pc-scene"
        viewBox="0 0 800 330"
        role="img"
        aria-label={`Illustrert utsikt fra ${apartment.id} om ${season.toLowerCase()} klokken ${formatTime(time)}`}
      >

        {/* HIMMEL */}

        <rect
          width="800"
          height="330"
          fill={
            daylight
              ? data.sky
              : "#26384c"
          }
        />


        {/* SOL */}

        {daylight && (

          <circle
            cx={55 + sunProgress * 690}
            cy={
              150 -
              Math.sin(
                sunProgress * Math.PI
              ) * 115
            }
            r="22"
            fill="#ffe391"
          />

        )}


        {/* MÅNE OM NATTEN */}

        {!daylight && (

          <circle
            cx="685"
            cy="48"
            r="16"
            fill="#e7edf3"
          />

        )}


        {/* SKYER */}

        {daylight && (

          <g
            fill="#ffffff"
            opacity="0.65"
          >

            <ellipse
              cx="130"
              cy="55"
              rx="40"
              ry="12"
            />

            <ellipse
              cx="110"
              cy="48"
              rx="20"
              ry="14"
            />

            <ellipse
              cx="520"
              cy="70"
              rx="43"
              ry="12"
            />

            <ellipse
              cx="500"
              cy="62"
              rx="22"
              ry="15"
            />

          </g>

        )}


        {/* LANDSKAP */}

        <path
          d={`M0 ${170 + floorOffset}
              L110 ${120 + floorOffset}
              L230 ${150 + floorOffset}
              L350 ${95 + floorOffset}
              L470 ${140 + floorOffset}
              L590 ${110 + floorOffset}
              L700 ${155 + floorOffset}
              L800 ${115 + floorOffset}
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


        {/* NABOBYGNINGER */}

        {[45, 175, 585, 700].map(
          (x, index) => (

            <g
              key={x}
              transform={`translate(${x} ${
                125 + floorOffset +
                (index % 2) * 15
              })`}
            >

              <rect
                width="95"
                height="120"
                fill={
                  index % 2 === 0
                    ? "#ded5c7"
                    : "#c4cec6"
                }
                stroke="#a6aaa7"
              />


              {/* TAK */}

              <rect
                x="-5"
                y="-7"
                width="105"
                height="10"
                fill="#596b75"
              />


              {/* VINDUER */}

              {[0, 1, 2].map((row) =>
                [0, 1].map((column) => (

                  <rect
                    key={`${row}-${column}`}
                    x={14 + column * 40}
                    y={16 + row * 32}
                    width="26"
                    height="23"
                    fill={
                      daylight
                        ? "#9fbccb"
                        : "#e9cf8a"
                    }
                    stroke="#ffffff"
                    strokeWidth="2"
                  />

                ))
              )}


              {/* SNØ PÅ TAKENE */}

              {season === "Vinter" && (

                <rect
                  x="-5"
                  y="-9"
                  width="105"
                  height="5"
                  fill="#f9fcff"
                />

              )}

            </g>

          )
        )}


        {/* PARKOMRÅDE */}

        <path
          d="M320 330L375 220H425L490 330Z"
          fill={
            season === "Vinter"
              ? "#d4dce0"
              : "#d0c5b3"
          }
        />


        {/* TRÆR */}

        {Array.from(
          { length: 16 },
          (_, index) => {

            const x =
              25 + index * 50;

            const y =
              205 +
              (index % 3) * 12 +
              floorOffset / 2;

            return (

              <g
                key={index}
                transform={`translate(${x} ${y})`}
              >

                <rect
                  x="-3"
                  y="0"
                  width="6"
                  height="38"
                  fill="#80664c"
                />


                {/* TREKRONER */}

                {season === "Vinter" ? (

                  <>

                    <path
                      d="M0 5L-15 -12M0 0L15 -19M0 -5V-28"
                      fill="none"
                      stroke="#80664c"
                      strokeWidth="4"
                      strokeLinecap="round"
                    />

                  </>

                ) : (

                  <>

                    <circle
                      cx="0"
                      cy="-12"
                      r="19"
                      fill={data.trees}
                    />

                    <circle
                      cx="-11"
                      cy="0"
                      r="14"
                      fill={data.trees}
                    />

                    <circle
                      cx="11"
                      cy="0"
                      r="14"
                      fill={data.trees}
                    />

                  </>

                )}

              </g>

            );

          }
        )}


        {/* MØRKERE LANDSKAP OM NATTEN */}

        {!daylight && (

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


      <p className="pc-note">
        Fiktiv illustrasjon av utsikt fra
        leiligheten i {apartment.floor}. etasje.
        Landskapet og solforholdene er ikke
        basert på faktiske målinger.
      </p>


      {/* ========================================
          BALKONG OG SOLFORHOLD
      ======================================== */}

      <div className="pc-sun-info">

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
              {directSun
                ? "Direkte sol"
                : "Ingen direkte sol"}
            </strong>

          </p>

        </div>


        {/* SOL GJENNOM DAGEN */}

        <div>

          <h3>Sol gjennom dagen</h3>

          <div className="pc-timeline">

            {/* DAGSLYS */}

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


            {/* DIREKTE SOL */}

            <i
              style={{
                left: `${
                  (sunlight.directStart / 24) *
                  100
                }%`,
                width: `${
                  (sunlight.hours / 24) * 100
                }%`,
                background: "#e6b94f",
              }}
            />


            {/* VALGT KLOKKESLETT */}

            <b
              style={{
                left: `${(time / 24) * 100}%`,
              }}
            />

          </div>


          {/* KLOKKESLETT PÅ TIDSLINJEN */}

          <div className="pc-hours">

            <span>00</span>
            <span>06</span>
            <span>12</span>
            <span>18</span>
            <span>24</span>

          </div>

          <p>
            Direkte sol fra{" "}
            {formatTime(sunlight.directStart)}
            {" til "}
            {formatTime(sunlight.directEnd)}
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


      {/* ========================================
          SOLFORHOLD GJENNOM ÅRET
      ======================================== */}

      <h3>Solforhold gjennom året</h3>

      <div className="pc-season-grid">

        {seasons.map((item) => {

          const result =
            getSunConditions(apartment, item);

          return (

            <button
              key={item}
              className={
                season === item
                  ? "pc-active"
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

              <small>
                Estimert direkte sol
              </small>

            </button>

          );

        })}

      </div>


      <p className="pc-note">
        Solberegningene er illustrative og
        tar utgangspunkt i årstid, himmelretning
        og etasje. De er ikke faktiske
        solberegninger for eiendommen.
      </p>

    </section>
  );
}

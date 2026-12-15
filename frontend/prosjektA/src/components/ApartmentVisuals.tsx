
import { useState } from "react";
import type { CSSProperties } from "react";

import type {
  Apartment,
  RoomLayout,
  Season,
} from "../types/housing";

/* TYPEDEFINISJONER */

interface ApartmentProps {
  apartment: Apartment;
}

/* PLANTEGNINGER */

export function roomLayout(
  apartment: Apartment
): RoomLayout[] {
  return apartment.bedrooms === 2
    ? [
        ["Sov 1", 0, 0, 38, 36],
        ["Sov 2", 38, 0, 37, 36],
        ["Bad", 75, 0, 25, 18],
        ["Entré", 75, 18, 25, 18],
        ["Stue/kjøkken", 0, 36, 100, 39],
      ]
    : [
        ["Sov 1", 0, 0, 45, 36],
        ["Bad", 45, 0, 28, 36],
        ["Entré", 73, 0, 27, 36],
        ["Stue/kjøkken", 0, 36, 100, 39],
      ];
}

/* VISUELL PLANTEGNING */

export function FloorPlan({
  apartment,
}: ApartmentProps) {

  return (
    <svg
      viewBox="-4 -4 108 94"
      className="pa-plan"
      aria-label={`Illustrert plantegning ${apartment.id}`}
    >

      {/* BALKONG */}

      <rect
        x="24"
        y="75"
        width="52"
        height="11"
        fill="#e5eef2"
        stroke="#657786"
        strokeDasharray="2 2"
      />

      <text
        x="50"
        y="82"
        textAnchor="middle"
        fontSize="4"
      >
        Balkong
      </text>


      {/* ROM */}

      {roomLayout(apartment).map(
        ([name, x, y, w, h]) => (

          <g key={name}>

            <rect
              x={x}
              y={y}
              width={w}
              height={h}
              fill="#f8f9f7"
              stroke="#435460"
              strokeWidth="1.2"
            />

            <text
              x={x + w / 2}
              y={y + h / 2}
              textAnchor="middle"
              dominantBaseline="middle"
              fontSize="4.7"
              fill="#425460"
            >
              {name}
            </text>

          </g>

        )
      )}

    </svg>
  );
}

/* 3D-MODELL */

export function Model({
  apartment,
}: ApartmentProps) {

  const [angle, setAngle] =
    useState<number>(35);

  const [auto, setAuto] =
    useState<boolean>(false);

  const [walls, setWalls] =
    useState<boolean>(true);

  const [top, setTop] =
    useState<boolean>(false);

  const rotationStyle: CSSProperties & {
    "--angle": string;
  } = {
    "--angle": `${angle}deg`,
  };

  return (
    <>

      {/* KONTROLLER */}

      <div className="pa-controls">

        <label>
          Roter

          <input
            type="range"
            min="0"
            max="360"
            value={angle}
            onChange={(e) => {
              setAuto(false);
              setAngle(Number(e.target.value));
            }}
          />

        </label>


        {/* AUTOMATISK ROTASJON */}

        <button onClick={() => setAuto(!auto)}>
          {auto ? "Stopp rotasjon" : "Auto-roter"}
        </button>


        {/* VIS ELLER SKJUL VEGGER */}

        <button onClick={() => setWalls(!walls)}>
          {walls ? "Skjul vegger" : "Vis vegger"}
        </button>


        {/* VISNING OVENFRA */}

        <button onClick={() => setTop(!top)}>
          {top ? "Perspektiv" : "Ovenfra"}
        </button>

      </div>


      {/* 3D-MODELL */}

      <div className="pa-model-stage">

        <div
          className={`pa-model-tilt ${
            top ? "pa-top" : ""
          }`}
        >

          <div
            className={`pa-model-rotation ${
              auto ? "pa-spin" : ""
            }`}
            style={rotationStyle}
          >

            <div className="pa-model-floor">

              {roomLayout(apartment).map(
                ([name, x, y, w, h]) => (

                  <div
                    className="pa-model-room"
                    key={name}
                    style={{
                      left: `${x}%`,
                      top: `${(y / 75) * 100}%`,
                      width: `${w}%`,
                      height: `${(h / 75) * 100}%`,
                    }}
                  >

                    <span>{name}</span>

                    {walls && (
                      <>
                        <i className="pa-wall-x" />
                        <i className="pa-wall-y" />
                      </>
                    )}

                  </div>

                )
              )}


              {/* BALKONG */}

              <div className="pa-model-balcony">
                Balkong
              </div>

            </div>

          </div>

        </div>

      </div>

      <p className="pa-note">
        Forenklet interaktiv 3D-prototype basert på
        illustrert plantegning, ikke en arkitektmodell.
      </p>

    </>
  );
}

/* SOLFORHOLD OG ÅRSTIDER */


const seasons: Season[] = [
  "Vår",
  "Sommer",
  "Høst",
  "Vinter",
];

interface SeasonData {
  sky: string;
  ground: string;
  tree: string;
  start: number;
  end: number;
  sunHours: number;
}

const seasonData: Record<Season, SeasonData> = {

  Vår: {
    sky: "#b8d8e7",
    ground: "#9caf77",
    tree: "#81a65d",
    start: 6,
    end: 20,
    sunHours: 6,
  },

  Sommer: {
    sky: "#82c5e9",
    ground: "#77975f",
    tree: "#3f734a",
    start: 4.5,
    end: 22,
    sunHours: 8,
  },

  Høst: {
    sky: "#b8cbd5",
    ground: "#c29b55",
    tree: "#b46b36",
    start: 7,
    end: 18,
    sunHours: 4.5,
  },

  Vinter: {
    sky: "#cbdde8",
    ground: "#e9eff3",
    tree: "#8d9d99",
    start: 9,
    end: 15,
    sunHours: 2,
  },

};

/* BEREGNING AV ILLUSTRERTE SOLFORHOLD */

function getSunConditions(
  apartment: Apartment,
  season: Season
) {

  const data = seasonData[season];

  const hours = Math.max(
    1,
    data.sunHours +
      (apartment.floor - 2) * 0.5
  );

  const directStart =
    apartment.direction === "Øst"
      ? data.start
      : apartment.direction === "Vest"
        ? Math.max(
            data.start,
            data.end - hours
          )
        : Math.max(data.start, 12);

  const directEnd = Math.min(
    data.end,
    directStart + hours
  );

  return {
    directStart,
    directEnd,
    hours: Math.max(
      0,
      directEnd - directStart
    ),
  };
}


/* FORMATER KLOKKESLETT */

function formatTime(value: number): string {

  const hour = String(
    Math.floor(value)
  ).padStart(2, "0");

  const minute = value % 1 ? "30" : "00";

  return `${hour}:${minute}`;
}

/* SOL OG UTSIKT */

export function SunView({
  apartment,
}: ApartmentProps) {

  const [season, setSeason] =
    useState<Season>("Sommer");

  const [time, setTime] =
    useState<number>(12);

  const {
    sky,
    ground,
    tree,
    start,
    end,
  } = seasonData[season];

  const {
    directStart,
    directEnd,
    hours,
  } = getSunConditions(apartment, season);

  const daylight =
    time >= start && time <= end;

  const direct =
    daylight &&
    time >= directStart &&
    time <= directEnd;

  return (
    <>

      {/* VELG ÅRSTID OG KLOKKESLETT */}

      <div className="pa-controls">

        {seasons.map((item) => (

          <button
            key={item}
            className={
              season === item ? "pa-active" : ""
            }
            onClick={() => setSeason(item)}
          >
            {item}
          </button>

        ))}

        <label className="pa-time">

          Klokkeslett

          <input
            type="range"
            min="4"
            max="22"
            step="0.5"
            value={time}
            onChange={(e) =>
              setTime(Number(e.target.value))
            }
          />

          {formatTime(time)}

        </label>

      </div>


      {/* VISUALISERING AV UTSIKTEN */}

      <svg
        viewBox="0 0 800 300"
        className="pa-scene"
        role="img"
        aria-label={`Illustrert utsikt ${season} klokken ${formatTime(time)}`}
      >

        {/* HIMMEL */}

        <rect
          width="800"
          height="300"
          fill={daylight ? sky : "#25374d"}
        />


        {/* SOLENS PLASSERING */}

        {daylight && (

          <circle
            cx={
              50 +
              ((time - start) /
                (end - start)) *
                700
            }
            cy={
              145 -
              115 *
                Math.sin(
                  (Math.PI *
                    (time - start)) /
                    (end - start)
                )
            }
            r="19"
            fill="#ffe391"
          />

        )}


        {/* LANDSKAP */}

        <path
          d="M0 175L100 100 200 160 320 88 450 170 580 105 690 150 800 95V300H0Z"
          fill={ground}
        />

        <rect
          y="205"
          width="800"
          height="95"
          fill={ground}
        />


        {/* TRÆR */}

        {Array.from(
          { length: 15 },
          (_, i) => (

            <g
              key={i}
              transform={`translate(${
                40 + i * 51
              } ${170 + (i % 3) * 13})`}
            >

              <rect
                x="-2"
                y="5"
                width="5"
                height="42"
                fill="#80664c"
              />

              <path
                d="M0 -25L-17 24H17Z"
                fill={tree}
              />

            </g>

          )
        )}


        {/* NABOBYGNINGER */}

        {[0, 705].map((x) => (

          <g key={x}>

            <rect
              x={x}
              y="120"
              width="95"
              height="140"
              fill="#d9c8b7"
            />

            {[0, 1, 2].map((i) =>
              [0, 1].map((j) => (

                <rect
                  key={`${i}-${j}`}
                  x={x + 13 + j * 41}
                  y={134 + i * 36}
                  width="24"
                  height="23"
                  fill="#a9c5d4"
                />

              ))
            )}

          </g>

        ))}


        {/* BALKONG */}

        <rect
          y="258"
          width="800"
          height="42"
          fill="#687784"
          opacity=".25"
        />

        <path
          d="M0 255H800M0 292H800"
          stroke="#384957"
          strokeWidth="6"
        />

        {Array.from(
          { length: 33 },
          (_, i) => (

            <path
              key={i}
              d={`M${i * 25} 255v45`}
              stroke="#384957"
              strokeWidth="3"
            />

          )
        )}

      </svg>

      <p className="pa-note">
        Fiktiv utsikt og forenklet solsimulering –
        ikke faktiske solberegninger.
      </p>


      {/*
          BALKONG OG SOLFORHOLD
           */}

      <div className="pa-sun-info">

        <div>

          <strong>
            Balkong og solforhold
          </strong>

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
              {direct
                ? "Direkte sol"
                : "Ingen direkte sol"}
            </strong>
          </p>

        </div>


        {/* SOL GJENNOM DAGEN */}

        <div>

          <strong>
            Sol gjennom dagen
          </strong>

          <div className="pa-timeline">

            {/* DAGSLYS */}

            <i
              style={{
                left: `${(start / 24) * 100}%`,
                width: `${
                  ((end - start) / 24) * 100
                }%`,
                background: "#b8c5ce",
              }}
            />


            {/* DIREKTE SOL */}

            <i
              style={{
                left: `${
                  (directStart / 24) * 100
                }%`,
                width: `${
                  ((directEnd - directStart) /
                    24) *
                  100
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

          <div className="pa-hours">

            <span>00</span>
            <span>06</span>
            <span>12</span>
            <span>18</span>
            <span>24</span>

          </div>

          <p>
            Direkte sol fra{" "}
            {formatTime(directStart)}
            {" til "}
            {formatTime(directEnd)}
          </p>

          <p>
            Estimert soltid:{" "}
            <strong>
              {hours.toLocaleString("nb-NO")} timer
            </strong>
          </p>

        </div>

      </div>


      {/* 
          SOLFORHOLD GJENNOM ÅRET
       */}

      <h3>Solforhold gjennom året</h3>

      <div className="pa-season-grid">

        {seasons.map((item) => {

          const sun = getSunConditions(
            apartment,
            item
          );

          return (

            <button
              key={item}
              className={
                season === item
                  ? "pa-active"
                  : ""
              }
              onClick={() => setSeason(item)}
            >

              <span>{item}</span>

              <strong>
                {sun.hours.toLocaleString("nb-NO")} t
              </strong>

              <small>
                Estimert direkte sol
              </small>

            </button>

          );
        })}

      </div>

      <p className="pa-note">
        Illustrative sesongverdier
      </p>

    </>
  );
}

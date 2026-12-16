/* EIER Boligvelger – Prosjekt D (prototype v2)
   Ett prosjekt = ett bygg med 10 leiligheter.
   Detaljsiden har: 3D-modell, sol/utsikt/årstider og pris/besparelse.
   Alt er generert i kode (SVG + CSS 3D) slik at det kjører uten bygg-steg.
   Ekte AI-bilder/3D-modeller kan kobles inn via `media` på hver leilighet. */
/* Boligønsker ligger i den felles handlekurven (frontend/shared/shared.js). */
const wishStore = window.AluminiumWishes;
/* ================= DATA ================= */
/* Bygg, leiligheter, planløsninger og nærområde hentes fra databasen
   (/api/buildings/:projectId) av loadBuilding() lenger ned.
   Tekst fra databasen escapes der den leses inn, siden den settes inn som HTML. */
const PROJECT_ID = "D";
let PROJECT = null;
let APARTMENTS = [];
/* Planløsninger per antall rom (viewBox 0 0 200 160). "b" = balkong. */
let LAYOUTS = {};
let AMENITIES = [];
let FLOORS = 0;
const FACING_AZ = { Øst: 90, Sør: 180, Vest: 270 };
const BUDGETS = [
  { value: "", label: "Alle budsjett" },
  { value: "lt35", label: "Under 3,5 mill", test: (p) => p < 3500000 },
  {
    value: "35-45",
    label: "3,5 – 4,5 mill",
    test: (p) => p >= 3500000 && p <= 4500000,
  },
  { value: "gt45", label: "Over 4,5 mill", test: (p) => p > 4500000 },
];
const SEASONS = {
  Vår: { rise: 6, set: 20, maxAlt: 32, spread: 105 },
  Sommer: { rise: 4.5, set: 22, maxAlt: 50, spread: 140 },
  Høst: { rise: 7, set: 18, maxAlt: 26, spread: 90 },
  Vinter: { rise: 9, set: 15.5, maxAlt: 10, spread: 55 },
};
/* Skygge fra nabobygg (grader over horisonten) per etasje 1–5 */
const OBSTRUCTION = [16, 11, 7, 4, 2];
/* ================= STATE ================= */
const state = {
  view: "project", // project | detail
  selected: null,
  filters: { budget: "", rooms: "", floor: "", sun: "" },
};
const defaultUi = () => ({
  tab: "oversikt",
  rot: 32,
  tilt: 58,
  walls: true,
  auto: false,
  timer: null,
  season: "Sommer",
  time: 14,
});
let ui = defaultUi();
/* ================= HELPERS ================= */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const app = $("#app");
const fmtFull = (n) =>
  n.toLocaleString("nb-NO").replace(/\u00a0/g, " ") + " kr";
const fmtMill = (n) => (n / 1e6).toFixed(1).replace(".", ",") + " mill";
const fmtHours = (h) => h.toFixed(1).replace(".", ",") + " t";
const fmtTime = (t) => {
  const h = Math.floor(t),
    m = Math.round((t - h) * 60);
  return String(h).padStart(2, "0") + ":" + String(m).padStart(2, "0");
};
const findApt = (id) => APARTMENTS.find((a) => a.id === id);
const bedLabel = (a) => `${a.bedrooms} soverom`;
function hashStr(s) {
  let h = 0;
  for (const ch of s) h = (Math.imul(31, h) + ch.charCodeAt(0)) | 0;
  return h;
}
function mulberry32(a) {
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function stopAuto() {
  if (ui.timer) clearInterval(ui.timer);
  ui.timer = null;
  ui.auto = false;
}
function navigate(view, selected = null) {
  stopAuto();
  state.view = view;
  state.selected = selected;
  if (view === "detail") ui = defaultUi();
  render();
  window.scrollTo({ top: 0 });
}
/* ================= DATA FRA DATABASEN ================= */
const escapeHtml = (value) =>
  String(value).replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
async function fetchJson(url) {
  const response = await fetch(url);
  const body = await response.json().catch(() => ({}));
  if (!response.ok)
    throw new Error(body.error || "Kunne ikke hente data fra serveren.");
  return body;
}
const toApartment = (row) => ({
  id: escapeHtml(row.id),
  floor: row.floor,
  pos: row.slot,
  rooms: row.rooms,
  area: row.area,
  price: row.price,
  market: row.market,
  facing: escapeHtml(row.facing),
  bedrooms: row.rooms - 1,
  sun: escapeHtml(row.sun),
  view: escapeHtml(row.view),
  /* Plugg inn ekte AI-bilder her, f.eks. media: { views: { Vinter: "img/d101-vinter.jpg" } } */
  media: { views: {} },
});
async function loadBuilding(projectId) {
  const building = await fetchJson(
    `/api/buildings/${encodeURIComponent(projectId)}`,
  );
  PROJECT = {
    id: escapeHtml(building.project.id),
    name: escapeHtml(building.project.name),
    /* Uescapet navn lagres i handlekurven (vises med textContent). */
    rawName: building.project.name,
  };
  APARTMENTS = building.apartments.map(toApartment);
  FLOORS = Math.max(0, ...APARTMENTS.map((a) => a.floor));
  LAYOUTS = {};
  for (const room of building.floorPlans) {
    (LAYOUTS[room.rooms] ??= []).push([
      escapeHtml(room.label),
      room.x,
      room.y,
      room.width,
      room.height,
      room.isBalcony ? "b" : undefined,
    ]);
  }
  AMENITIES = building.amenities.map(escapeHtml);
}
/* ================= SOL-SIMULERING ================= */
function sunAt(season, t) {
  const s = SEASONS[season];
  const noon = (s.rise + s.set) / 2,
    half = (s.set - s.rise) / 2;
  const p = (t - s.rise) / (s.set - s.rise);
  const alt =
    t >= s.rise && t <= s.set ? s.maxAlt * Math.sin(Math.PI * p) : -10;
  const az = 180 + ((t - noon) / half) * s.spread;
  return { alt, az, p };
}
function isLit(a, season, t) {
  const { alt, az } = sunAt(season, t);
  if (alt <= (OBSTRUCTION[a.floor - 1] ?? 2)) return false;
  const d = ((az - FACING_AZ[a.facing] + 540) % 360) - 180;
  return Math.abs(d) <= 85;
}
function sunHours(a, season) {
  let n = 0;
  for (let t = 0; t < 24; t += 0.25) if (isLit(a, season, t)) n += 0.25;
  return n;
}
/* ================= SVG: PLANTEGNING ================= */
function planSvg(rooms, { sel = -1, clickable = false } = {}) {
  const parts = LAYOUTS[rooms]
    .map(([label, x, y, w, h, type], i) => {
      const cls = [
        type === "b" ? "balcony" : "",
        i === sel ? "sel" : "",
        clickable && type !== "b" ? "clickable" : "",
      ].join(" ");
      const data = clickable && type !== "b" ? ` data-room="${i}"` : "";
      return (
        `<g class="room ${cls}"${data}><rect x="${x + 1}" y="${y + 1}" width="${w - 2}" height="${h - 2}"></rect>` +
        `<text x="${x + w / 2}" y="${y + h / 2}">${label}</text></g>`
      );
    })
    .join("");
  return `<svg class="plan" viewBox="0 0 200 160" role="img" aria-label="Plantegning ${rooms} rom">${parts}</svg>`;
}
/* ================= SVG: BYGGET (fasade) ================= */
function tipHtml(a) {
  return `<strong>Leilighet ${a.id}</strong><br>${bedLabel(a)} · ${a.area} m²<br>${a.floor}. etasje · ${fmtMill(a.price)}<br>${a.sun}`;
}
function facadeHtml({ selected = null, matches = null } = {}) {
  const UW = 150,
    FH = 52,
    X0 = 60,
    Y0 = 44;
  const H = Y0 + FLOORS * FH + 46;
  let s = `<svg class="facade" viewBox="0 0 420 ${H}" role="img" aria-label="Oversikt over bygget">`;
  s += `<rect width="420" height="${H}" fill="#eaf2f9"/>`;
  s += `<rect x="0" y="${Y0 + FLOORS * FH}" width="420" height="46" fill="#b9d3a8"/>`;
  s += `<rect x="${X0 - 8}" y="${Y0 - 14}" width="${2 * UW + 16}" height="14" fill="#7d8799"/>`;
  s += `<rect x="${X0}" y="${Y0}" width="${2 * UW}" height="${FLOORS * FH}" fill="#f6f7fa" stroke="#9aa3b5"/>`;
  for (let f = 1; f <= FLOORS; f++) {
    s += `<text class="flr" x="${X0 - 10}" y="${Y0 + (FLOORS - f) * FH + FH / 2 + 3}" text-anchor="end">${f}. et.</text>`;
  }
  APARTMENTS.forEach((a) => {
    const x = X0 + a.pos * UW,
      y = Y0 + (FLOORS - a.floor) * FH;
    const cls = [
      "unit",
      selected === a.id ? "sel" : "",
      matches && !matches.has(a.id) ? "dim" : "",
    ].join(" ");
    s +=
      `<g class="${cls}" data-unit="${a.id}" tabindex="0" role="button" aria-label="Leilighet ${a.id}">` +
      `<rect class="body" x="${x + 3}" y="${y + 3}" width="${UW - 6}" height="${FH - 6}" rx="3"/>` +
      `<rect class="win" x="${x + 16}" y="${y + 16}" width="34" height="20" rx="2"/>` +
      `<rect class="win" x="${x + 58}" y="${y + 16}" width="34" height="20" rx="2"/>` +
      `<rect class="door" x="${x + 102}" y="${y + 12}" width="22" height="30" rx="2"/>` +
      `<rect class="rail" x="${x + 98}" y="${y + FH - 12}" width="46" height="4"/>` +
      `<text x="${x + 10}" y="${y + 14}">${a.id}</text></g>`;
  });
  s += `</svg>`;
  return `<div class="facade-wrap">${s}<div class="tip" hidden></div></div>`;
}
function bindFacade(root) {
  const wrap = $(".facade-wrap", root),
    tip = $(".tip", root);
  $$(".unit", root).forEach((g) => {
    const a = findApt(g.dataset.unit);
    g.addEventListener("mouseenter", () => {
      tip.innerHTML = tipHtml(a);
      tip.hidden = false;
    });
    g.addEventListener("mousemove", (e) => {
      const r = wrap.getBoundingClientRect();
      tip.style.left =
        Math.max(0, Math.min(e.clientX - r.left + 14, r.width - 180)) + "px";
      tip.style.top = e.clientY - r.top + 14 + "px";
    });
    g.addEventListener("mouseleave", () => {
      tip.hidden = true;
    });
    const go = () => {
      if (state.selected !== a.id) navigate("detail", a.id);
    };
    g.addEventListener("click", go);
    g.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        go();
      }
    });
  });
}
function highlightUnit(id, on) {
  const el = $(`.facade .unit[data-unit="${id}"]`);
  if (el) el.classList.toggle("hover", on);
}
/* ================= SVG: UTSIKT / SESONG ================= */
const PAL = {
  Sommer: {
    sky1: "#6db6ee",
    sky2: "#d8effc",
    far: "#7da38f",
    hill: "#5f9150",
    tree: ["#2f6b3a", "#3f8a48", "#2a5d34"],
    ground: "#7fb069",
    water: "#5aa0d0",
    bld: "#e8d9c4",
  },
  Vår: {
    sky1: "#8cc8f0",
    sky2: "#e6f4fb",
    far: "#9fbfa8",
    hill: "#8dbb6c",
    tree: ["#6fae55", "#86c06a", "#5e9b49"],
    ground: "#a3cf7f",
    water: "#74b0d8",
    bld: "#efe0cc",
  },
  Høst: {
    sky1: "#9db8d0",
    sky2: "#f3e2c6",
    far: "#b59a7d",
    hill: "#b9803a",
    tree: ["#d9822b", "#a8431f", "#e0b43a", "#8f5a2a"],
    ground: "#a98a4f",
    water: "#6f93ad",
    bld: "#dcc7ac",
  },
  Vinter: {
    sky1: "#b3c3d3",
    sky2: "#eef3f8",
    far: "#c9d3de",
    hill: "#eef2f6",
    tree: ["#2f4a43", "#3a5a50"],
    ground: "#f5f8fb",
    water: "#a9bfd0",
    bld: "#dfe5ec",
  },
};
function viewSceneSvg(a, season, t) {
  const P = PAL[season],
    sun = sunAt(season, t),
    r = mulberry32(hashStr(a.id + season));
  const S = SEASONS[season];
  const gy = 238 + a.floor * 8;
  let o = `<svg class="scene" viewBox="0 0 800 360" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Utsikt fra ${a.id} (${season})">`;
  o += `<defs><linearGradient id="skyg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${P.sky1}"/><stop offset="1" stop-color="${P.sky2}"/></linearGradient></defs>`;
  o += `<rect width="800" height="360" fill="url(#skyg)"/>`;
  if (sun.alt > 0) {
    const x = 80 + sun.p * 640,
      y = gy - 30 - Math.sin(Math.PI * sun.p) * S.maxAlt * 3.2;
    o += `<circle cx="${x}" cy="${y}" r="34" fill="#fff6c8" opacity=".35"/><circle cx="${x}" cy="${y}" r="17" fill="#ffe27a"/>`;
  } else {
    o += `<circle cx="620" cy="70" r="16" fill="#f4f1e0"/><circle cx="628" cy="66" r="14" fill="#1b2a4a" opacity=".35"/>`;
  }
  const hills = (x0, x1, col, amp, base) => {
    let d = `M${x0},${base}`;
    for (let x = x0; x <= x1; x += 60)
      d += ` L${x},${(base - 20 - r() * amp).toFixed(1)}`;
    return `<path d="${d} L${x1},${base} Z" fill="${col}"/>`;
  };
  const city = (x0, x1) => {
    let s = "";
    for (let x = x0; x < x1; x += 22) {
      const w = 14 + r() * 10,
        h = 18 + r() * 50;
      s += `<rect x="${x}" y="${gy - 22 - h}" width="${w}" height="${h + 22}" fill="${P.far}" opacity=".9"/>`;
    }
    s += `<rect x="${x0}" y="${gy - 22}" width="${x1 - x0}" height="22" fill="${P.water}"/>`;
    for (let i = 0; i < 6; i++)
      s += `<line x1="${x0 + r() * (x1 - x0 - 40)}" y1="${gy - 18 + r() * 14}" x2="${x0 + 40 + r() * (x1 - x0 - 40)}" y2="${gy - 18 + r() * 14}" stroke="#fff" opacity=".4" stroke-width="1.5"/>`;
    const bx = x0 + 60 + r() * (x1 - x0 - 140);
    s += `<polygon points="${bx},${gy - 12} ${bx + 14},${gy - 12} ${bx + 7},${gy - 30}" fill="#fff"/><rect x="${bx - 2}" y="${gy - 11}" width="20" height="3" fill="#7a5c3a"/>`;
    return s;
  };
  const treeAt = (x, y, sc, kind) => {
    const col = P.tree[Math.floor(r() * P.tree.length)];
    if (kind === "spruce") {
      let s = `<rect x="${x - 2 * sc}" y="${y - 8 * sc}" width="${4 * sc}" height="${8 * sc}" fill="#4a3426"/>`;
      s += `<polygon points="${x},${y - 56 * sc} ${x - 14 * sc},${y - 8 * sc} ${x + 14 * sc},${y - 8 * sc}" fill="${col}"/>`;
      if (season === "Vinter")
        s += `<polygon points="${x},${y - 56 * sc} ${x - 6 * sc},${y - 40 * sc} ${x + 6 * sc},${y - 40 * sc}" fill="#fff"/>`;
      return s;
    }
    let s = `<rect x="${x - 2 * sc}" y="${y - 24 * sc}" width="${4 * sc}" height="${24 * sc}" fill="#5a4030"/>`;
    if (season === "Vinter") {
      s += `<g stroke="#5a4030" stroke-width="${1.5 * sc}"><line x1="${x}" y1="${y - 22 * sc}" x2="${x - 12 * sc}" y2="${y - 42 * sc}"/><line x1="${x}" y1="${y - 22 * sc}" x2="${x + 12 * sc}" y2="${y - 42 * sc}"/><line x1="${x}" y1="${y - 28 * sc}" x2="${x}" y2="${y - 48 * sc}"/></g>`;
      return s;
    }
    s += `<circle cx="${x}" cy="${y - 34 * sc}" r="${16 * sc}" fill="${col}"/>`;
    if (season === "Vår")
      s += `<circle cx="${x - 6 * sc}" cy="${y - 38 * sc}" r="${3 * sc}" fill="#f4b6c8"/><circle cx="${x + 7 * sc}" cy="${y - 30 * sc}" r="${3 * sc}" fill="#f4b6c8"/>`;
    return s;
  };
  const reg =
    a.facing === "Øst"
      ? { hills: [0, 800], city: null }
      : a.facing === "Vest"
        ? { hills: null, city: [0, 800] }
        : { hills: [0, 420], city: [420, 800] };
  if (reg.hills) {
    o += hills(reg.hills[0], reg.hills[1], P.far, 90, gy);
    o += hills(reg.hills[0], reg.hills[1], P.hill, 50, gy + 4);
  }
  if (reg.city) o += city(reg.city[0], reg.city[1]);
  o += `<rect x="0" y="${gy}" width="800" height="${360 - gy}" fill="${P.ground}"/>`;
  if (reg.hills) {
    const n = Math.round((reg.hills[1] - reg.hills[0]) / 28);
    for (let i = 0; i < n; i++)
      o += treeAt(
        reg.hills[0] + r() * (reg.hills[1] - reg.hills[0]),
        gy - 4 + r() * 22,
        0.45 + r() * 0.3,
        r() > 0.45 ? "spruce" : "round",
      );
  }
  o += `<polygon points="0,${gy + 58} 800,${gy + 50} 800,${gy + 72} 0,${gy + 82}" fill="${season === "Vinter" ? "#d5dce4" : "#8b909a"}"/>`;
  const bld = (x, w, top) => {
    let s = `<rect x="${x}" y="${top}" width="${w}" height="${380 - top}" fill="${P.bld}" stroke="#0002"/>`;
    s += `<rect x="${x - 4}" y="${top - 8}" width="${w + 8}" height="9" fill="${season === "Vinter" ? "#fff" : "#9a5a44"}"/>`;
    for (let yy = top + 14; yy < 330; yy += 34)
      for (let xx = x + 12; xx < x + w - 18; xx += 34)
        s += `<rect x="${xx}" y="${yy}" width="18" height="20" fill="#bcd3e4" stroke="#fff" stroke-width="1.5"/>`;
    return s;
  };
  o += bld(-10, 120, gy - 80) + bld(700, 110, gy - 50);
  for (let i = 0; i < 7; i++)
    o += treeAt(
      150 + r() * 500,
      gy + 38 + r() * 70,
      0.9 + r() * 0.7,
      r() > 0.5 ? "spruce" : "round",
    );
  if (season === "Vinter")
    for (let i = 0; i < 55; i++)
      o += `<circle cx="${(r() * 800).toFixed(0)}" cy="${(r() * 340).toFixed(0)}" r="${(1.2 + r() * 1.8).toFixed(1)}" fill="#fff" opacity=".9"/>`;
  if (season === "Høst")
    for (let i = 0; i < 16; i++)
      o += `<ellipse cx="${(r() * 800).toFixed(0)}" cy="${(r() * 330).toFixed(0)}" rx="4" ry="2.4" fill="${P.tree[i % 4]}" transform="rotate(${(r() * 90).toFixed(0)})" opacity=".9"/>`;
  if (season === "Vår")
    for (let i = 0; i < 18; i++)
      o += `<circle cx="${(r() * 800).toFixed(0)}" cy="${(r() * 330).toFixed(0)}" r="2.2" fill="#f4b6c8" opacity=".9"/>`;
  const dark =
    sun.alt >= 8 ? 0 : sun.alt <= -2 ? 0.62 : (0.62 * (8 - sun.alt)) / 10;
  const warm = sun.alt > 0 && sun.alt < 10 ? 0.22 * (1 - sun.alt / 10) : 0;
  if (warm)
    o += `<rect width="800" height="360" fill="#ff9a3c" opacity="${warm.toFixed(2)}"/>`;
  if (dark)
    o += `<rect width="800" height="360" fill="#0b1b3a" opacity="${dark.toFixed(2)}"/>`;
  if (dark > 0.4)
    for (let i = 0; i < 25; i++)
      o += `<circle cx="${(r() * 800).toFixed(0)}" cy="${(r() * 150).toFixed(0)}" r="1.2" fill="#fff"/>`;
  o += `<rect y="318" width="800" height="42" fill="#2a3144" opacity=".25"/><rect y="312" width="800" height="7" fill="#3a4256"/>`;
  for (let x = 6; x < 800; x += 18)
    o += `<rect x="${x}" y="319" width="3" height="41" fill="#3a4256"/>`;
  o += `</svg>`;
  return o;
}
function compassSvg(a, sun) {
  const cx = 80,
    cy = 80,
    R = 62,
    f = FACING_AZ[a.facing];
  const pt = (az, r) => [
    cx + r * Math.sin((az * Math.PI) / 180),
    cy - r * Math.cos((az * Math.PI) / 180),
  ];
  const [x1, y1] = pt(f - 85, R),
    [x2, y2] = pt(f + 85, R),
    [fx, fy] = pt(f, R - 12);
  let o = `<svg class="compass" viewBox="0 0 160 160" role="img" aria-label="Balkong mot ${a.facing}">`;
  o += `<circle cx="${cx}" cy="${cy}" r="${R}" fill="#f4f6f9" stroke="#c9d2dc"/>`;
  o += `<path d="M${cx},${cy} L${x1},${y1} A${R},${R} 0 0 1 ${x2},${y2} Z" fill="#cfe3f5" opacity=".8"/>`;
  o += `<line x1="${cx}" y1="${cy}" x2="${fx}" y2="${fy}" stroke="#2f6fb0" stroke-width="3"/><circle cx="${fx}" cy="${fy}" r="4" fill="#2f6fb0"/>`;
  if (sun.alt > 0) {
    const [sx, sy] = pt(sun.az, R - 6);
    o += `<line x1="${cx}" y1="${cy}" x2="${sx}" y2="${sy}" stroke="#f6c445" stroke-dasharray="3 3"/><circle cx="${sx}" cy="${sy}" r="8" fill="#ffd54a" stroke="#e0a800"/>`;
  }
  o += `<text x="80" y="12" text-anchor="middle">N</text><text x="150" y="84" text-anchor="middle">Ø</text><text x="80" y="156" text-anchor="middle">S</text><text x="10" y="84" text-anchor="middle">V</text></svg>`;
  return o;
}
function timelineSvg(a, season, t) {
  const x0 = 4,
    x1 = 23,
    W = 760,
    sx = W / (x1 - x0);
  let o = `<svg class="timeline" viewBox="0 0 ${W} 64" role="img" aria-label="Sol gjennom dagen">`;
  for (let h = x0; h < x1; h += 0.25) {
    const s = sunAt(season, h);
    const col =
      s.alt <= 0 ? "#39435a" : isLit(a, season, h) ? "#f6c445" : "#c3ccd8";
    o += `<rect x="${(h - x0) * sx}" y="10" width="${0.25 * sx + 0.5}" height="26" fill="${col}"/>`;
  }
  for (let h = x0; h <= x1; h += 2)
    o += `<text x="${(h - x0) * sx}" y="54" text-anchor="middle">${String(h).padStart(2, "0")}</text>`;
  const mx = (t - x0) * sx;
  o += `<line x1="${mx}" y1="4" x2="${mx}" y2="42" stroke="#d33" stroke-width="3"/></svg>`;
  return o;
}
/* ================= 3D (CSS) ================= */
const S3 = 2.2;
function stage3dHtml(a) {
  const parts = LAYOUTS[a.rooms]
    .map(([label, x, y, w, h, type]) => {
      const bal = type === "b";
      const L = x * S3,
        T = y * S3,
        W = w * S3,
        H = h * S3;
      const hv = bal ? "var(--bh)" : "var(--wh)";
      let s = `<div class="floor ${bal ? "bal" : ""}" style="left:${L}px;top:${T}px;width:${W}px;height:${H}px"><span class="lbl">${label}</span></div>`;
      if (!bal)
        s += `<div class="wall ns" style="left:${L}px;top:${T}px;width:${W}px;height:${hv}"></div>`;
      s += `<div class="wall ns" style="left:${L}px;top:${T + H}px;width:${W}px;height:${hv}"></div>`;
      s += `<div class="wall ew" style="left:${L}px;top:${T}px;width:${hv};height:${H}px"></div>`;
      s += `<div class="wall ew" style="left:${L + W}px;top:${T}px;width:${hv};height:${H}px"></div>`;
      return s;
    })
    .join("");
  return `<div class="stage3d" id="stage3d">
    <div class="world ${ui.walls ? "" : "nowalls"}" id="world" style="--rot:${ui.rot}deg;--tilt:${ui.tilt}deg;width:${200 * S3}px;height:${160 * S3}px">${parts}</div>
  </div>`;
}
function setRot(v) {
  ui.rot = ((v % 360) + 360) % 360;
  const w = $("#world");
  if (w) w.style.setProperty("--rot", ui.rot + "deg");
  const sl = $("#rot-slider");
  if (sl) sl.value = ui.rot;
}
function setTilt(v) {
  ui.tilt = Math.max(20, Math.min(80, v));
  const w = $("#world");
  if (w) w.style.setProperty("--tilt", ui.tilt + "deg");
}
/* ================= VIEWS: PROSJEKT D ================= */
function filteredApartments() {
  const { budget, rooms, floor, sun } = state.filters;
  const bt = BUDGETS.find((b) => b.value === budget)?.test;
  return APARTMENTS.filter(
    (a) =>
      (!bt || bt(a.price)) &&
      (!rooms || a.rooms === Number(rooms)) &&
      (!floor || a.floor === Number(floor)) &&
      (!sun || a.sun === sun),
  );
}
function select(name, label, options) {
  return `<label>${label}<select data-filter="${name}">${options
    .map(
      (o) =>
        `<option value="${o.value}" ${String(state.filters[name]) === String(o.value) ? "selected" : ""}>${o.label}</option>`,
    )
    .join("")}</select></label>`;
}
function renderProject() {
  const uniq = (key) => [...new Set(APARTMENTS.map((a) => a[key]))].sort();
  const sunOpts = [
    { value: "", label: "Alle" },
    ...uniq("sun").map((s) => ({ value: s, label: s })),
  ];
  const floorOpts = [
    { value: "", label: "Alle" },
    ...uniq("floor").map((f) => ({ value: f, label: `${f}. etasje` })),
  ];
  const roomOpts = [
    { value: "", label: "Alle" },
    ...uniq("rooms").map((r) => ({
      value: r,
      label: `${r} rom (${r - 1} soverom)`,
    })),
  ];
  app.innerHTML = `
    <h1>${PROJECT.name}</h1>
    <p class="sub">Ett bygg · ${APARTMENTS.length} leiligheter · Utforsk og finn den som passer dine behov</p>
    <div class="filters">
      ${select("budget", "Budsjett", BUDGETS)}
      ${select("rooms", "Antall rom", roomOpts)}
      ${select("floor", "Etasje", floorOpts)}
      ${select("sun", "Solforhold", sunOpts)}
    </div>
    <h2>Bygget</h2>
    <p class="hint center">Hold musepekeren over en leilighet for å se hvor den ligger. Klikk for detaljer. Nedtonede leiligheter matcher ikke filtrene.</p>
    <div id="facade-box" class="facade-box"></div>
    <h2>Tilgjengelige leiligheter</h2>
    <div class="grid" id="apt-grid"></div>`;
  $$("[data-filter]").forEach((el) =>
    el.addEventListener("change", () => {
      state.filters[el.dataset.filter] = el.value;
      refreshProject();
    }),
  );
  refreshProject();
}
function refreshProject() {
  const list = filteredApartments();
  const ids = new Set(list.map((a) => a.id));
  const box = $("#facade-box");
  box.innerHTML = facadeHtml({ matches: ids });
  bindFacade(box);
  const grid = $("#apt-grid");
  if (!list.length) {
    grid.innerHTML = `<p class="empty" style="grid-column:1/-1">Ingen leiligheter matcher filtrene dine.</p>`;
    return;
  }
  grid.innerHTML = list
    .map(
      (a) => `
    <article class="card" data-card="${a.id}">
      ${planSvg(a.rooms)}
      <h3>Leilighet ${a.id}</h3>
      <p><strong>${a.rooms} rom · ${bedLabel(a)} · ${a.floor}. etasje</strong></p>
      <p>Pris: <strong>${fmtMill(a.price)}</strong> · ${a.area} m²</p>
      <p>Solforhold: <strong>${a.sun}</strong></p>
      <button class="btn" data-apt="${a.id}">Se detaljer</button>
    </article>`,
    )
    .join("");
  $$("[data-apt]", grid).forEach((b) =>
    b.addEventListener("click", () => navigate("detail", b.dataset.apt)),
  );
  $$("[data-card]", grid).forEach((c) => {
    c.addEventListener("mouseenter", () => highlightUnit(c.dataset.card, true));
    c.addEventListener("mouseleave", () =>
      highlightUnit(c.dataset.card, false),
    );
  });
}
/* ================= VIEWS: DETALJER ================= */
const TABS = [
  ["oversikt", "Oversikt"],
  ["3d", "3D-modell"],
  ["sol", "Sol og utsikt"],
  ["pris", "Pris og besparelse"],
];
function renderDetail() {
  const a = findApt(state.selected);
  const inList = wishStore?.has(a.id, PROJECT.id) ?? false;
  const access = wishStore?.access() ?? "anonymous";
  const canWish = access === "open";
  /* Forklaring ved hover når knappen er låst (ikke innlogget / bekreftet). */
  const lockedMessage =
    wishStore?.accessMessage() ||
    (access === "anonymous"
      ? "Du må være innlogget for å legge til boligønsker"
      : "");
  app.innerHTML = `
    <div class="detail">
      <button class="link" id="back-project">← Tilbake til Prosjekt ${PROJECT.id}</button>
      <div class="detail-head">
        <div>
          <h1 class="left">Leilighet ${a.id}</h1>
          <p class="sub left">${a.rooms} rom · ${bedLabel(a)} · ${a.floor}. etasje · ${a.area} m² · ${fmtMill(a.price)}</p>
        </div>
        <div class="actions">
          <button class="btn green${canWish ? "" : " ab-wish-locked"}" id="add-wish"
            aria-disabled="${!canWish}" ${canWish || !lockedMessage ? "" : `title="${escapeHtml(lockedMessage)}"`}>
            ${inList ? "Fjern fra boligønsker ✓" : "Legg til boligønske"}</button>
          <p class="note left" id="detail-note">${
            access === "locked" ? "Ønskene dine er bekreftet og kan ikke endres." : ""
          }</p>
        </div>
      </div>
      <nav class="tabs" role="tablist">
        ${TABS.map(([id, label]) => `<button role="tab" class="tab ${ui.tab === id ? "active" : ""}" data-tab="${id}">${label}</button>`).join("")}
      </nav>
      <section id="tab-body"></section>
    </div>`;
  $("#back-project").addEventListener("click", () => navigate("project"));
  $("#add-wish").addEventListener("click", () => {
    if (!canWish) return;
    wishStore.toggle({
      id: a.id,
      projectId: PROJECT.id,
      projectName: PROJECT.rawName,
    });
  });
  $$(".tab").forEach((t) =>
    t.addEventListener("click", () => {
      stopAuto();
      ui.tab = t.dataset.tab;
      $$(".tab").forEach((x) => x.classList.toggle("active", x === t));
      renderTab();
    }),
  );
  renderTab();
}
function renderTab() {
  const a = findApt(state.selected);
  const body = $("#tab-body");
  if (ui.tab === "oversikt") tabOversikt(a, body);
  else if (ui.tab === "3d") tab3d(a, body);
  else if (ui.tab === "sol") tabSol(a, body);
  else tabPris(a, body);
}
/* ---- Oversikt ---- */
function tabOversikt(a, body) {
  body.innerHTML = `
    <div class="two-col">
      <div><h3>Plantegning</h3>${planSvg(a.rooms)}</div>
      <dl class="facts">
        <div><dt>Pris</dt><dd>${fmtFull(a.price)}</dd></div>
        <div><dt>Areal</dt><dd>${a.area} m²</dd></div>
        <div><dt>Antall rom</dt><dd>${a.rooms} rom</dd></div>
        <div><dt>Soverom</dt><dd>${a.bedrooms}</dd></div>
        <div><dt>Etasje</dt><dd>${a.floor}. etasje</dd></div>
        <div><dt>Solforhold</dt><dd>${a.sun}</dd></div>
        <div><dt>Balkong mot</dt><dd>${a.facing}</dd></div>
        <div><dt>Utsikt</dt><dd>${a.view}</dd></div>
      </dl>
    </div>
    <h3>Plassering i bygget</h3>
    <p class="hint">Hold musepekeren over de andre leilighetene for å sammenligne. Klikk for å bytte.</p>
    <div id="facade-box" class="facade-box">${facadeHtml({ selected: a.id })}</div>`;
  bindFacade($("#facade-box"));
}
/* ---- 3D ---- */
function tab3d(a, body) {
  body.innerHTML = `
    <div class="controls">
      <label>Roter <input type="range" id="rot-slider" min="0" max="360" value="${ui.rot}"></label>
      <button class="btn small" id="btn-auto">${ui.auto ? "Stopp rotasjon" : "Auto-rotér"}</button>
      <button class="btn small" id="btn-walls">${ui.walls ? "Skjul vegger" : "Vis vegger"}</button>
      <button class="btn small" id="btn-top">Ovenfra</button>
    </div>
    ${stage3dHtml(a)}
    <p class="note">Dra i modellen for å rotere. <span class="ai-tag">AI-visualisering (prototype)</span> Forenklet 3D bygget fra plantegningen – her kan en AI-generert 3D-modell kobles inn.</p>`;
  $("#rot-slider").addEventListener("input", (e) => setRot(+e.target.value));
  $("#btn-auto").addEventListener("click", (e) => {
    if (ui.auto) {
      stopAuto();
      e.target.textContent = "Auto-rotér";
      return;
    }
    ui.auto = true;
    e.target.textContent = "Stopp rotasjon";
    ui.timer = setInterval(() => setRot(ui.rot + 0.8), 40);
  });
  $("#btn-walls").addEventListener("click", (e) => {
    ui.walls = !ui.walls;
    $("#world").classList.toggle("nowalls", !ui.walls);
    e.target.textContent = ui.walls ? "Skjul vegger" : "Vis vegger";
  });
  $("#btn-top").addEventListener("click", () =>
    setTilt(ui.tilt > 70 ? 58 : 80),
  );
  const stage = $("#stage3d");
  let drag = null;
  stage.addEventListener("pointerdown", (e) => {
    drag = { x: e.clientX, y: e.clientY };
    stage.setPointerCapture(e.pointerId);
  });
  stage.addEventListener("pointermove", (e) => {
    if (!drag) return;
    setRot(ui.rot + (e.clientX - drag.x) * 0.6);
    setTilt(ui.tilt - (e.clientY - drag.y) * 0.3);
    drag = { x: e.clientX, y: e.clientY };
  });
  const end = () => {
    drag = null;
  };
  stage.addEventListener("pointerup", end);
  stage.addEventListener("pointercancel", end);
}
/* ---- Sol og utsikt ---- */
function tabSol(a, body) {
  body.innerHTML = `
    <div class="controls wrap">
      <div class="chips">${Object.keys(SEASONS)
        .map((s) => `<button class="chip-btn" data-season="${s}">${s}</button>`)
        .join("")}</div>
      <label class="grow">Klokkeslett <input type="range" id="time-slider" min="4" max="23" step="0.5" value="${ui.time}"> <strong id="time-out">${fmtTime(ui.time)}</strong></label>
    </div>
    <div id="sun-out"></div>
    <h3>I nærheten</h3>
    <div class="chips static">
      ${AMENITIES.map((label) => `<span class="chip">${label}</span>`).join("")}
    </div>
    <p class="note">Eksempeldata for nærområdet – kobles til ekte kart/data senere.</p>`;
  const syncSeason = () =>
    $$(".chip-btn[data-season]", body).forEach((b) =>
      b.classList.toggle("active", b.dataset.season === ui.season),
    );
  $$(".chip-btn[data-season]", body).forEach((b) =>
    b.addEventListener("click", () => {
      ui.season = b.dataset.season;
      syncSeason();
      updateSun(a);
    }),
  );
  $("#time-slider").addEventListener("input", (e) => {
    ui.time = +e.target.value;
    updateSun(a);
  });
  $("#sun-out").addEventListener("click", (e) => {
    const c = e.target.closest("[data-season-card]");
    if (c) {
      ui.season = c.dataset.seasonCard;
      syncSeason();
      updateSun(a);
    }
  });
  syncSeason();
  updateSun(a);
}
function updateSun(a) {
  const { season, time } = ui;
  const sun = sunAt(season, time),
    lit = isLit(a, season, time);
  $("#time-out").textContent = fmtTime(time);
  const img = a.media?.views?.[season];
  const status =
    sun.alt <= 0
      ? ["night", "Natt – solen er under horisonten"]
      : lit
        ? ["lit", "Balkongen har direkte sol nå"]
        : ["shade", "Balkongen er i skygge nå"];
  $("#sun-out").innerHTML = `
    <div class="scene-box">
      ${img ? `<img src="${img}" alt="Utsikt fra ${a.id}">` : viewSceneSvg(a, season, time)}
      <div class="scene-tag">${season} · ${fmtTime(time)} · Utsikt: ${a.view}</div>
    </div>
    <p class="note"><span class="ai-tag">AI-visualisering (prototype)</span> Illustrert utsikt som endrer seg med årstid og tid på døgnet.</p>
    <div class="sun-grid">
      <div class="panel"><h3>Balkong mot ${a.facing.toLowerCase()}</h3>${compassSvg(a, sun)}
        <p class="status ${status[0]}">${status[1]}</p></div>
      <div class="panel wide"><h3>Sol gjennom dagen (${season.toLowerCase()})</h3>${timelineSvg(a, season, time)}
        <p class="legend"><i class="lg sun"></i> direkte sol <i class="lg dim"></i> dagslys uten direkte sol <i class="lg night"></i> natt</p>
        <p class="note left">Direkte sol på balkongen: <strong>${fmtHours(sunHours(a, season))}</strong>. Simulering basert på retning og etasje (skygge fra nabobygg).</p></div>
    </div>
    <div class="season-cards">${Object.keys(SEASONS)
      .map(
        (s) => `
      <button class="season-card ${s === season ? "active" : ""}" data-season-card="${s}">
        <span>${s}</span><strong>${fmtHours(sunHours(a, s))}</strong><small>direkte sol</small></button>`,
      )
      .join("")}</div>`;
}
/* ---- Pris ---- */
function tabPris(a, body) {
  const saving = a.market - a.price,
    pct = (saving / a.market) * 100;
  const perM2 = (n) => fmtFull(Math.round(n / a.area / 100) * 100);
  body.innerHTML = `
    <div class="price-grid">
      <div class="price-card"><span>Kjøpesum via Boligvelgeren</span><strong>${fmtFull(a.price)}</strong><small>${perM2(a.price)} / m²</small></div>
      <div class="price-card"><span>Estimert markedsverdi</span><strong>${fmtFull(a.market)}</strong><small>${perM2(a.market)} / m²</small></div>
      <div class="price-card save"><span>Mulig besparelse</span><strong>${fmtFull(saving)}</strong><small>${pct.toFixed(1).replace(".", ",")} % under markedsverdi</small></div>
    </div>
    <div class="bars">
      <div class="bar-row"><span>Boligvelgeren</span><div class="bar"><i style="width:${(a.price / a.market) * 100}%"></i></div><b>${fmtMill(a.price)}</b></div>
      <div class="bar-row"><span>Markedsverdi</span><div class="bar"><i class="m" style="width:100%"></i></div><b>${fmtMill(a.market)}</b></div>
    </div>
    <p class="note">Estimert markedsverdi og besparelse er eksempeltall i prototypen og må kobles til en reell verdivurdering.</p>`;
}
/* ================= ROUTER ================= */
function render() {
  switch (state.view) {
    case "detail":
      return renderDetail();
    default:
      return renderProject();
  }
}
/* Handlekurven kan endres fra toppstolpen eller en annen side. */
wishStore?.subscribe(() => {
  if (state.view === "detail") renderDetail();
});
async function init() {
  app.innerHTML = `<p class="empty">Laster prosjektet …</p>`;
  try {
    await loadBuilding(PROJECT_ID);
    render();
  } catch (error) {
    app.innerHTML = `<p class="empty">${escapeHtml(error.message)}</p>
      <p class="note"><button class="link" id="retry">Prøv igjen</button></p>`;
    $("#retry").addEventListener("click", init);
  }
}
init();

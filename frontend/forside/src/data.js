// ============================================================
//  HER BYTTER DU BILDER OG PROSJEKTER
// ============================================================

// 1) Bakgrunnsbilder (lysbilder)
//    Legg bildene dine i mappen  public/bilder/
//    og skriv filnavnene her. Rekkefølgen her = rekkefølgen de vises.
export const slides = [
  "bilder/slide1.jpg",
  "bilder/slide2.jpg",
  "bilder/slide3.jpg",
  "bilder/slide4.jpg",
  "bilder/slide5.jpg",
];

// Hvor lenge hvert bilde vises (millisekunder). 5000 = 5 sekunder.
export const slideTime = 5000;

// Prosjektene (navn, pris, status, farger) hentes nå fra databasen via
// /api/projects. Endre dem i tabellen `projects`, ikke her.

// 2) Egen side per prosjekt. Nøkkel = prosjekt-id fra databasen (A–E).
//    Legg til en linje her når et nytt prosjekt får en side i server.js.
export const projectPages = {
  A: "/prosjektA",
  B: "/prosjektB",
  C: "/prosjektC",
  D: "/prosjektD",
};

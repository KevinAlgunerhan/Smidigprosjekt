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
// /api/projects. Det gjelder også antall boliger og adressen til prosjektets egen
// side. Endre dem i tabellen `projects`, ikke her.

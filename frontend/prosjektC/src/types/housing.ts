
/* ========================================
   SOLFORHOLD
======================================== */

export type SunCondition =
  | "Morgensol"
  | "Ettermiddagssol"
  | "Kveldssol"
  | "Sol hele dagen";


/* ========================================
   HIMMELRETNINGER
======================================== */

export type Direction =
  | "Nord"
  | "Sør"
  | "Øst"
  | "Vest"
  | "Nordøst"
  | "Nordvest"
  | "Sørøst"
  | "Sørvest";


/* ========================================
   PROSJEKTSTATUS
======================================== */

export type ProjectStatus =
  | "Planleggingsfase"
  | "Salgsfase"
  | "Utsolgt";


/* ========================================
   PROSJEKTINFORMASJON
======================================== */

export interface Project {
  id: string;
  name: string;
  address: string;
  district: string;
  city: string;
  completion: string;
  status: ProjectStatus;
  totalApartments: number;
  floors: number;
}


/* ========================================
   LEILIGHETSINFORMASJON
======================================== */

export interface Apartment {
  id: string;
  floor: number;
  rooms: number;
  bedrooms: number;
  area: number;
  price: number;
  marketPrice: number;
  balcony: number;
  sun: SunCondition;
  direction: Direction;
  available: boolean;
}


/* ========================================
   FELLES BOLIGØNSKER
======================================== */

export interface HousingWish {
  id: string;
  projectId: string;
  projectName: string;
}

export type MoveDirection = -1 | 1;


/* ========================================
   DETALJFANER
======================================== */

export type ApartmentTab =
  | "Oversikt"
  | "3D-modell"
  | "Sol og utsikt"
  | "Pris og besparelse";


/* ========================================
   ÅRSTIDER
======================================== */

export type Season =
  | "Vår"
  | "Sommer"
  | "Høst"
  | "Vinter";


/* ========================================
   PLANTEGNINGER OG ROMINNDELING
======================================== */

export type RoomLayout = [
  name: string,
  x: number,
  y: number,
  width: number,
  height: number
];


/* ========================================
   FILTRERING AV LEILIGHETER
======================================== */

export interface ApartmentFilters {
  budget: string;
  bedrooms: string;
  floor: string;
  sun: string;
}

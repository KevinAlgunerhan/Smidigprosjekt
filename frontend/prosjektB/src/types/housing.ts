// Felles typedefinisjoner for Boligvelgeren

export type SunCondition =
  | "Morgensol"
  | "Ettermiddagssol"
  | "Kveldssol"
  | "Sol hele dagen";

export type Direction =
  | "Nord"
  | "Sør"
  | "Øst"
  | "Vest"
  | "Nordøst"
  | "Nordvest"
  | "Sørøst"
  | "Sørvest";

export type ProjectStatus =
  | "Planleggingsfase"
  | "Salgsfase"
  | "Utsolgt";

// Prosjektinformasjon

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

// Leilighetsinformasjon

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

// Felles prioriteringsliste

export interface HousingWish {
  id: string;
  projectId: string;
  projectName: string;
}

// Detaljfaner

export type ApartmentTab =
  | "Oversikt"
  | "3D-modell"
  | "Sol og utsikt"
  | "Pris og besparelse";

// Årstider

export type Season =
  | "Vår"
  | "Sommer"
  | "Høst"
  | "Vinter";

// Plantegning og 3D-modell

export type RoomLayout = [
  name: string,
  x: number,
  y: number,
  width: number,
  height: number
];

// Prioritering av boligønsker

export type MoveDirection = -1 | 1;

// Filtrering av leiligheter

export interface ApartmentFilters {
  budget: string;
  bedrooms: string;
  floor: string;
  sun: string;
}
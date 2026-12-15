
/* Felles typedefinisjoner for Boligvelgeren */

/* Solforhold */
export type SunCondition =
  | "Morgensol"
  | "Ettermiddagssol"
  | "Kveldssol"
  | "Sol hele dagen";

/* Himmelretning */
export type Direction =
  | "Nord"
  | "Sør"
  | "Øst"
  | "Vest"
  | "Nordøst"
  | "Nordvest"
  | "Sørøst"
  | "Sørvest";

/* Prosjektstatus */
export type ProjectStatus =
  | "Planleggingsfase"
  | "Salgsfase"
  | "Utsolgt";

/* Informasjon om boligprosjekt */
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

/* Informasjon om leiligheter */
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

/* Felles boligønsker */
export interface HousingWish {
  id: string;
  projectId: string;
  projectName: string;
}

/* Faner på detaljsiden */
export type ApartmentTab =
  | "Oversikt"
  | "3D-modell"
  | "Sol og utsikt"
  | "Pris og besparelse";

/* Årstider */
export type Season =
  | "Vår"
  | "Sommer"
  | "Høst"
  | "Vinter";

/* Interiørstiler */
export type InteriorStyle =
  | "Skandinavisk"
  | "Moderne"
  | "Klassisk";

/* Plantegninger */
export type RoomLayout = [
  name: string,
  x: number,
  y: number,
  width: number,
  height: number
];

/* Prioriteringsretning */
export type MoveDirection = -1 | 1;

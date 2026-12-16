
import type {
  Apartment,
  Project,
  Direction,
  SunCondition,
} from "../types/housing";


// ========================================
// PROSJEKT C - SOLHØYVEIEN 18
// ========================================

export const projectC: Project = {
  id: "C",
  name: "Prosjekt C – Solhøyveien 18",
  address: "Solhøyveien 18",
  district: "Frogner",
  city: "Oslo",
  completion: "2030",
  status: "Salgsfase",
  totalApartments: 12,
  floors: 4,
};


// ========================================
// LEILIGHETSSPESIFIKASJONER
// ========================================

interface ApartmentSpecification {
  id: string;
  floor: number;
  area: number;
  bedrooms: number;
  price: number;
  marketPrice: number;
  balcony: number;
  direction: Direction;
  sun: SunCondition;
}


// ========================================
// ALLE 12 LEILIGHETENE
// ========================================

const specifications: ApartmentSpecification[] = [

  // FØRSTE ETASJE

  {
    id: "C101",
    floor: 1,
    area: 45,
    bedrooms: 1,
    price: 5000000,
    marketPrice: 5600000,
    balcony: 6,
    direction: "Øst",
    sun: "Morgensol",
  },

  {
    id: "C102",
    floor: 1,
    area: 65,
    bedrooms: 2,
    price: 5950000,
    marketPrice: 6650000,
    balcony: 10,
    direction: "Sør",
    sun: "Sol hele dagen",
  },

  {
    id: "C103",
    floor: 1,
    area: 53,
    bedrooms: 1,
    price: 5350000,
    marketPrice: 6000000,
    balcony: 8,
    direction: "Vest",
    sun: "Kveldssol",
  },


  // ANDRE ETASJE

  {
    id: "C201",
    floor: 2,
    area: 48,
    bedrooms: 1,
    price: 5250000,
    marketPrice: 5900000,
    balcony: 7,
    direction: "Sørøst",
    sun: "Morgensol",
  },

  {
    id: "C202",
    floor: 2,
    area: 69,
    bedrooms: 2,
    price: 6350000,
    marketPrice: 7100000,
    balcony: 12,
    direction: "Sør",
    sun: "Sol hele dagen",
  },

  {
    id: "C203",
    floor: 2,
    area: 56,
    bedrooms: 1,
    price: 5650000,
    marketPrice: 6350000,
    balcony: 9,
    direction: "Sørvest",
    sun: "Ettermiddagssol",
  },


  // TREDJE ETASJE

  {
    id: "C301",
    floor: 3,
    area: 51,
    bedrooms: 1,
    price: 5500000,
    marketPrice: 6200000,
    balcony: 8,
    direction: "Øst",
    sun: "Morgensol",
  },

  {
    id: "C302",
    floor: 3,
    area: 73,
    bedrooms: 2,
    price: 6750000,
    marketPrice: 7600000,
    balcony: 14,
    direction: "Sør",
    sun: "Sol hele dagen",
  },

  {
    id: "C303",
    floor: 3,
    area: 59,
    bedrooms: 1,
    price: 6050000,
    marketPrice: 6800000,
    balcony: 10,
    direction: "Vest",
    sun: "Kveldssol",
  },


  // FJERDE ETASJE

  {
    id: "C401",
    floor: 4,
    area: 55,
    bedrooms: 1,
    price: 5950000,
    marketPrice: 6700000,
    balcony: 10,
    direction: "Sørøst",
    sun: "Morgensol",
  },

  {
    id: "C402",
    floor: 4,
    area: 82,
    bedrooms: 2,
    price: 7850000,
    marketPrice: 8850000,
    balcony: 18,
    direction: "Sør",
    sun: "Sol hele dagen",
  },

  {
    id: "C403",
    floor: 4,
    area: 71,
    bedrooms: 2,
    price: 7150000,
    marketPrice: 8050000,
    balcony: 15,
    direction: "Sørvest",
    sun: "Ettermiddagssol",
  },

];


// ========================================
// KLARGJØR BOLIGDATA
// ========================================

export const apartmentsC: Apartment[] =
  specifications.map((apartment) => ({
    ...apartment,
    rooms: apartment.bedrooms + 1,
    available: true,
  }));


// ========================================
// FORMATERING AV PRISER
// ========================================

export function formatPrice(
  price: number
): string {
  return `${price.toLocaleString("nb-NO")} kr`;
}


// ========================================
// BEREGNING AV BESPARELSE
// ========================================

export function calculateSaving(
  apartment: Apartment
): number {
  return apartment.marketPrice - apartment.price;
}


// ========================================
// HENT LEILIGHETER ETTER ETASJE
// ========================================

export function getApartmentsByFloor(
  floor: number
): Apartment[] {
  return apartmentsC.filter(
    (apartment) => apartment.floor === floor
  );
}


// ========================================
// FINN EN BESTEMT LEILIGHET
// ========================================

export function getApartmentById(
  id: string
): Apartment | undefined {
  return apartmentsC.find(
    (apartment) => apartment.id === id
  );
}

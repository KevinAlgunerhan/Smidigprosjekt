
import type {
  Apartment,
  Project,
  Direction,
  SunCondition,
} from "../types/housing";



// PROSJEKT B - HARALD SOHLBERGSVEI 7


export const projectB: Project = {
  id: "B",
  name: "Prosjekt B – Harald Sohlbergsvei 7",
  address: "Harald Sohlbergsvei 7",
  district: "Alna",
  city: "Oslo",
  completion: "2030",
  status: "Salgsfase",
  totalApartments: 15,
  floors: 5,
};



// LEILIGHETSSPESIFIKASJONER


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



// ALLE 15 LEILIGHETENE


const specifications: ApartmentSpecification[] = [

  // FØRSTE ETASJE

  {
    id: "B101",
    floor: 1,
    area: 46,
    bedrooms: 1,
    price: 5000000,
    marketPrice: 5600000,
    balcony: 7,
    direction: "Sørøst",
    sun: "Morgensol",
  },

  {
    id: "B102",
    floor: 1,
    area: 68,
    bedrooms: 2,
    price: 6200000,
    marketPrice: 6900000,
    balcony: 11,
    direction: "Sør",
    sun: "Sol hele dagen",
  },

  {
    id: "B103",
    floor: 1,
    area: 54,
    bedrooms: 1,
    price: 5400000,
    marketPrice: 6100000,
    balcony: 8,
    direction: "Sørvest",
    sun: "Ettermiddagssol",
  },


  // ANDRE ETASJE

  {
    id: "B201",
    floor: 2,
    area: 48,
    bedrooms: 1,
    price: 5200000,
    marketPrice: 5800000,
    balcony: 8,
    direction: "Øst",
    sun: "Morgensol",
  },

  {
    id: "B202",
    floor: 2,
    area: 70,
    bedrooms: 2,
    price: 6450000,
    marketPrice: 7200000,
    balcony: 12,
    direction: "Sør",
    sun: "Sol hele dagen",
  },

  {
    id: "B203",
    floor: 2,
    area: 56,
    bedrooms: 1,
    price: 5600000,
    marketPrice: 6300000,
    balcony: 9,
    direction: "Vest",
    sun: "Kveldssol",
  },


  // TREDJE ETASJE

  {
    id: "B301",
    floor: 3,
    area: 50,
    bedrooms: 1,
    price: 5450000,
    marketPrice: 6100000,
    balcony: 9,
    direction: "Sørøst",
    sun: "Morgensol",
  },

  {
    id: "B302",
    floor: 3,
    area: 73,
    bedrooms: 2,
    price: 6750000,
    marketPrice: 7550000,
    balcony: 13,
    direction: "Sør",
    sun: "Sol hele dagen",
  },

  {
    id: "B303",
    floor: 3,
    area: 58,
    bedrooms: 1,
    price: 5900000,
    marketPrice: 6650000,
    balcony: 10,
    direction: "Sørvest",
    sun: "Ettermiddagssol",
  },


  // FJERDE ETASJE

  {
    id: "B401",
    floor: 4,
    area: 52,
    bedrooms: 1,
    price: 5700000,
    marketPrice: 6400000,
    balcony: 10,
    direction: "Øst",
    sun: "Morgensol",
  },

  {
    id: "B402",
    floor: 4,
    area: 76,
    bedrooms: 2,
    price: 7150000,
    marketPrice: 8000000,
    balcony: 14,
    direction: "Sør",
    sun: "Sol hele dagen",
  },

  {
    id: "B403",
    floor: 4,
    area: 60,
    bedrooms: 1,
    price: 6200000,
    marketPrice: 6950000,
    balcony: 11,
    direction: "Vest",
    sun: "Kveldssol",
  },


  // FEMTE ETASJE

  {
    id: "B501",
    floor: 5,
    area: 55,
    bedrooms: 1,
    price: 6000000,
    marketPrice: 6800000,
    balcony: 12,
    direction: "Sørøst",
    sun: "Morgensol",
  },

  {
    id: "B502",
    floor: 5,
    area: 79,
    bedrooms: 2,
    price: 7950000,
    marketPrice: 8900000,
    balcony: 18,
    direction: "Sør",
    sun: "Sol hele dagen",
  },

  {
    id: "B503",
    floor: 5,
    area: 64,
    bedrooms: 2,
    price: 6700000,
    marketPrice: 7500000,
    balcony: 14,
    direction: "Sørvest",
    sun: "Ettermiddagssol",
  },

];



// KLARGJØR BOLIGDATA


export const apartmentsB: Apartment[] =
  specifications.map((apartment) => ({
    ...apartment,
    rooms: apartment.bedrooms + 1,
    available: true,
  }));



// FORMATERING AV PRISER


export function formatPrice(price: number): string {
  return `${price.toLocaleString("nb-NO")} kr`;
}



// BEREGNING AV BESPARELSE


export function calculateSaving(
  apartment: Apartment
): number {
  return apartment.marketPrice - apartment.price;
}



// HENT LEILIGHETER ETTER ETASJE


export function getApartmentsByFloor(
  floor: number
): Apartment[] {
  return apartmentsB.filter(
    (apartment) => apartment.floor === floor
  );
}



// FINN EN BESTEMT LEILIGHET


export function getApartmentById(
  id: string
): Apartment | undefined {
  return apartmentsB.find(
    (apartment) => apartment.id === id
  );
}
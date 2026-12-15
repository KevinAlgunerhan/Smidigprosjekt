
import type {
  Project,
  Apartment,
  SunCondition,
  Direction,
} from "../types/housing";

/* INFORMASJON OM PROSJEKT A */

export const projectA: Project = {
  id: "A",
  name: "Prosjekt A – Granstangen 23",
  address: "Granstangen 23",
  district: "Alna",
  city: "Oslo",
  completion: "2029",
  status: "Salgsfase",
  totalApartments: 9,
  floors: 3,
};

/* INNKJØPSPRISER */

const prices: number[] = [
  5000000,
  6200000,
  5300000,
  5200000,
  6400000,
  5500000,
  5500000,
  6800000,
  5800000,
];

/* ESTIMERTE MARKEDSPRISER */

const markets: number[] = [
  5600000,
  6900000,
  5900000,
  5800000,
  7100000,
  6200000,
  6100000,
  7600000,
  6500000,
];

/* LEILIGHETSTYPER */

const apartmentTypes: {
  rooms: number;
  bedrooms: number;
  area: number;
  balcony: number;
  sun: SunCondition;
  direction: Direction;
}[] = [
  {
    rooms: 2,
    bedrooms: 1,
    area: 48,
    balcony: 8,
    sun: "Morgensol",
    direction: "Øst",
  },
  {
    rooms: 3,
    bedrooms: 2,
    area: 72,
    balcony: 12,
    sun: "Ettermiddagssol",
    direction: "Sørvest",
  },
  {
    rooms: 2,
    bedrooms: 1,
    area: 52,
    balcony: 9,
    sun: "Kveldssol",
    direction: "Vest",
  },
];

/* GENERER ALLE NI LEILIGHETENE */

export const apartments: Apartment[] = prices.map(
  (price, index) => {
    const column = index % 3;
    const floor = Math.floor(index / 3) + 1;
    const apartmentType = apartmentTypes[column]!;

    return {
      id: `A${floor}0${column + 1}`,
      floor,
      ...apartmentType,
      price,
      marketPrice: markets[index]!,
      available: true,
    };
  }
);

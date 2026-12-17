import { useSyncExternalStore } from "react";

import type {
  Apartment,
  HousingWish,
  Project,
} from "../types/housing";

// FELLES BOLIGØNSKER
// Ønskene lagres av frontend/shared/shared.js (window.AluminiumWishes) på
// serveren, per innlogget bruker. Samme liste vises i prosjekt A, B, C og D.

// Kan brukeren legge til ønsker nå?
// loading = vet ikke ennå, anonymous = ikke innlogget, admin = admin (kan ikke
// legge til ønsker), locked = listen er bekreftet, open = ja.
type WishAccess = "loading" | "anonymous" | "admin" | "locked" | "open";

interface SharedWishesApi {
  list: () => HousingWish[];
  has: (id: string, projectId: string) => boolean;
  access: () => WishAccess;
  accessMessage: () => string;
  toggle: (wish: HousingWish) => boolean;
  subscribe: (listener: () => void) => () => void;
}

declare global {
  interface Window {
    AluminiumWishes?: SharedWishesApi;
  }
}

// Hvis felles-scriptet mangler, kan ingen legge til ønsker (siden vises likevel).

const emptyWishes: HousingWish[] = [];

const fallbackApi: SharedWishesApi = {
  list: () => emptyWishes,
  has: () => false,
  access: () => "anonymous",
  accessMessage: () => "Du må være innlogget for å legge til boligønsker",
  toggle: () => false,
  subscribe: () => () => undefined,
};

const sharedWishes = (): SharedWishesApi =>
  window.AluminiumWishes ?? fallbackApi;

const subscribe = (listener: () => void) =>
  sharedWishes().subscribe(listener);

export function useHousingWishes() {

  // Abonnerer på endringer, slik at knappene oppdateres når
  // ønskelisten eller innloggingen endres (også fra toppstolpen).

  useSyncExternalStore(
    subscribe,
    () => sharedWishes().list()
  );

  const access = useSyncExternalStore(
    subscribe,
    () => sharedWishes().access()
  );

  const isWish = (
    apartmentId: string,
    projectId: string
  ): boolean => sharedWishes().has(apartmentId, projectId);

  const toggleWish = (
    apartment: Pick<Apartment, "id">,
    project: Pick<Project, "id" | "name">
  ): void => {
    sharedWishes().toggle({
      id: apartment.id,
      projectId: project.id,
      projectName: project.name,
    });
  };

  return {
    isWish,
    toggleWish,
    // true når «legg til boligønske» er tillatt
    canWish: access === "open",
    // Forklaring som vises ved hover når knappen er låst
    lockedMessage: sharedWishes().accessMessage(),
  };
}

import { useSyncExternalStore } from "react";

import type {
  Apartment,
  HousingWish,
  Project,
} from "../types/housing";

// FELLES HANDLEKURV
// Boligønskene lagres av frontend/shared/shared.js (window.AluminiumWishes),
// slik at prosjekt A, B og D ser den samme listen.

interface SharedWishesApi {
  list: () => HousingWish[];
  has: (id: string, projectId: string) => boolean;
  isConfirmed: () => boolean;
  toggle: (wish: HousingWish) => boolean;
  subscribe: (listener: () => void) => () => void;
}

declare global {
  interface Window {
    AluminiumWishes?: SharedWishesApi;
  }
}

// Tom handlekurv hvis felles-scriptet mangler, så siden fortsatt vises.

const emptyWishes: HousingWish[] = [];

const fallbackApi: SharedWishesApi = {
  list: () => emptyWishes,
  has: () => false,
  isConfirmed: () => false,
  toggle: () => false,
  subscribe: () => () => undefined,
};

const sharedWishes = (): SharedWishesApi =>
  window.AluminiumWishes ?? fallbackApi;

const subscribe = (listener: () => void) =>
  sharedWishes().subscribe(listener);

export function useHousingWishes() {

  // Abonnerer på endringer, slik at knappene oppdateres
  // når handlekurven endres fra toppstolpen eller en annen side.

  useSyncExternalStore(
    subscribe,
    () => sharedWishes().list()
  );

  const locked = useSyncExternalStore(
    subscribe,
    () => sharedWishes().isConfirmed()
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

  return { isWish, toggleWish, locked };
}

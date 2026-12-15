
import { createContext, useContext, useSyncExternalStore } from "react";
import type { ReactNode } from "react";

import type {
  Apartment,
  Project,
  HousingWish,
  MoveDirection,
} from "../types/housing";

/* FELLES HANDLEKURV
   Boligønskene lagres av frontend/shared/shared.js (window.AluminiumWishes),
   slik at prosjekt A, B og D ser den samme listen. */

interface SharedWishesApi {
  list: () => HousingWish[];
  has: (id: string, projectId: string) => boolean;
  isConfirmed: () => boolean;
  toggle: (wish: HousingWish) => boolean;
  remove: (id: string, projectId: string) => void;
  move: (index: number, direction: MoveDirection) => void;
  subscribe: (listener: () => void) => () => void;
}

declare global {
  interface Window {
    AluminiumWishes?: SharedWishesApi;
  }
}

/* Tom handlekurv hvis felles-scriptet mangler, så siden fortsatt vises. */

const emptyWishes: HousingWish[] = [];

const fallbackApi: SharedWishesApi = {
  list: () => emptyWishes,
  has: () => false,
  isConfirmed: () => false,
  toggle: () => false,
  remove: () => undefined,
  move: () => undefined,
  subscribe: () => () => undefined,
};

const sharedWishes = (): SharedWishesApi =>
  window.AluminiumWishes ?? fallbackApi;

/* TYPEDEFINISJONER */

interface HousingWishesContextType {
  wishes: HousingWish[];

  /* Handlekurven er bekreftet og kan ikke endres */
  locked: boolean;

  toggleWish: (
    apartment: Pick<Apartment, "id">,
    project: Pick<Project, "id" | "name">
  ) => void;

  isWish: (
    apartmentId: string,
    projectId: string
  ) => boolean;

  moveWish: (
    index: number,
    direction: MoveDirection
  ) => void;

  removeWish: (
    apartmentId: string,
    projectId: string
  ) => void;
}

interface HousingWishesProviderProps {
  children: ReactNode;
}

/* OPPRETT FELLES CONTEXT */

const HousingWishesContext =
  createContext<HousingWishesContextType | null>(
    null
  );

/* FELLES PROVIDER */

export function HousingWishesProvider({
  children,
}: HousingWishesProviderProps) {

  const subscribe = (listener: () => void) =>
    sharedWishes().subscribe(listener);

  const wishes = useSyncExternalStore(
    subscribe,
    () => sharedWishes().list()
  );

  const locked = useSyncExternalStore(
    subscribe,
    () => sharedWishes().isConfirmed()
  );

  /* LEGG TIL ELLER FJERN BOLIGØNSKE */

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

  /* SJEKK OM LEILIGHETEN ALLEREDE ER VALGT */

  const isWish = (
    apartmentId: string,
    projectId: string
  ): boolean => sharedWishes().has(apartmentId, projectId);

  /* ENDRE PRIORITERINGSREKKEFØLGEN */

  const moveWish = (
    index: number,
    direction: MoveDirection
  ): void => {
    sharedWishes().move(index, direction);
  };

  /* FJERN EN LEILIGHET FRA LISTEN */

  const removeWish = (
    apartmentId: string,
    projectId: string
  ): void => {
    sharedWishes().remove(apartmentId, projectId);
  };

  return (
    <HousingWishesContext.Provider
      value={{
        wishes,
        locked,
        toggleWish,
        isWish,
        moveWish,
        removeWish,
      }}
    >
      {children}
    </HousingWishesContext.Provider>
  );
}

/* FELLES REACT-HOOK */


export function useHousingWishes():
  HousingWishesContextType {

  const context = useContext(
    HousingWishesContext
  );

  if (!context) {
    throw new Error(
      "HousingWishesProvider mangler."
    );
  }

  return context;
}

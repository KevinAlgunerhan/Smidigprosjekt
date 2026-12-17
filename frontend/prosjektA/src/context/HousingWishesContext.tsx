
import { createContext, useContext, useSyncExternalStore } from "react";
import type { ReactNode } from "react";

import type {
  Apartment,
  Project,
  HousingWish,
  MoveDirection,
} from "../types/housing";

/* FELLES BOLIGØNSKER
   Ønskene lagres av frontend/shared/shared.js (window.AluminiumWishes) på
   serveren, per innlogget bruker. Samme liste vises i prosjekt A, B, C og D. */

/* loading = vet ikke ennå, anonymous = ikke innlogget, admin = admin (kan ikke
   legge til ønsker), locked = listen er bekreftet, open = kan legge til ønsker */
type WishAccess = "loading" | "anonymous" | "admin" | "locked" | "open";

interface SharedWishesApi {
  list: () => HousingWish[];
  has: (id: string, projectId: string) => boolean;
  access: () => WishAccess;
  accessMessage: () => string;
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

/* Hvis felles-scriptet mangler, kan ingen legge til ønsker (siden vises likevel). */

const emptyWishes: HousingWish[] = [];

const fallbackApi: SharedWishesApi = {
  list: () => emptyWishes,
  has: () => false,
  access: () => "anonymous",
  accessMessage: () => "Du må være innlogget for å legge til boligønsker",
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

  /* Kan brukeren legge til ønsker nå? (innlogget og ikke bekreftet) */
  canWish: boolean;

  /* Forklaring som vises ved hover når knappen er låst */
  lockedMessage: string;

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

  const access = useSyncExternalStore(
    subscribe,
    () => sharedWishes().access()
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
        canWish: access === "open",
        lockedMessage: sharedWishes().accessMessage(),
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

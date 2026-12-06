import React, { createContext, useContext, useReducer } from "react";
type Range = { min?: number; max?: number };
type Asset = {
  url?: string;
  thumb?: string;
  medium?: string;
  attribution?: { author?: string; license?: string; source?: string };
};
export type CatalogueBreed = {
  id: string;
  relationships?: { group?: { data?: { id: string } } };
  attributes: {
    name: string;
    description?: string;
    group?: string;
    other_names?: string[];
    temperament?: string[];
    image?: Asset;
    images?: Asset[];
    life?: Range;
    male_weight?: Range;
    female_weight?: Range;
    hypoallergenic?: boolean;
    [key: string]: unknown;
  };
};
type State = {
  breeds: CatalogueBreed[];
  synced?: number;
  loading: boolean;
  refreshing: boolean;
  online: boolean;
  error?: string;
};
type Action =
  | { type: "loaded"; breeds: CatalogueBreed[]; synced: number }
  | { type: "ready" }
  | { type: "syncing" }
  | { type: "failed"; error: string }
  | { type: "online"; online: boolean };
const initial: State = {
  breeds: [],
  loading: true,
  refreshing: false,
  online: true,
};
function reducer(state: State, action: Action): State {
  switch (action.type) {
    case "loaded":
      return {
        ...state,
        breeds: action.breeds,
        synced: action.synced,
        loading: false,
        refreshing: false,
        error: undefined,
      };
    case "ready":
      return { ...state, loading: false };
    case "syncing":
      return { ...state, refreshing: true, error: undefined };
    case "failed":
      return {
        ...state,
        loading: false,
        refreshing: false,
        error: action.error,
      };
    case "online":
      return { ...state, online: action.online };
  }
}
const Context = createContext<{
  state: State;
  dispatch: React.Dispatch<Action>;
} | null>(null);
export function CatalogueProvider({ children }: React.PropsWithChildren) {
  const [state, dispatch] = useReducer(reducer, initial);
  return (
    <Context.Provider value={{ state, dispatch }}>{children}</Context.Provider>
  );
}
export function useCatalogue() {
  const value = useContext(Context);
  if (!value) throw new Error("CatalogueProvider is missing");
  return value;
}

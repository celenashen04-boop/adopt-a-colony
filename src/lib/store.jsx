import { createContext, useContext, useEffect, useReducer, useState } from "react";
import { get, set } from "idb-keyval";
import { seedState } from "../data/seeds.js";

// All app data lives on the device in IndexedDB (photos included), so it
// survives reloads without a backend.
const KEY = "adopt-a-colony/state/v1";

function reducer(state, action) {
  switch (action.type) {
    case "load":
      return action.state;
    case "addNest":
      return { ...state, nests: [...state.nests, action.nest] };
    case "updateNest":
      return {
        ...state,
        nests: state.nests.map((n) => (n.id === action.id ? { ...n, ...action.patch } : n)),
      };
    case "addEntry":
      return {
        ...state,
        nests: state.nests.map((n) =>
          n.id === action.id ? { ...n, entries: [action.entry, ...(n.entries || [])] } : n,
        ),
      };
    case "reset":
      return seedState();
    default:
      return state;
  }
}

// Strip labels and auto-written notes that earlier versions saved.
const OLD_AUTO_NOTES = new Set(["Adopted. First photo.", "Invasive sighting logged.", "Nest discovered and logged."]);
function cleanup(state) {
  return {
    ...state,
    nests: state.nests.map((n) => ({
      ...n,
      place: n.place === "Pinned on map" ? null : n.place,
      entries: (n.entries || []).map((e) => (OLD_AUTO_NOTES.has(e.note) ? { ...e, note: "" } : e)),
    })),
  };
}

const StoreContext = createContext(null);

export function StoreProvider({ children }) {
  const [state, dispatch] = useReducer(reducer, null);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    let alive = true;
    get(KEY)
      .then((saved) => {
        if (!alive) return;
        dispatch({ type: "load", state: saved?.version === 1 ? cleanup(saved) : seedState() });
        setLoaded(true);
      })
      .catch(() => {
        if (!alive) return;
        dispatch({ type: "load", state: seedState() });
        setLoaded(true);
      });
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    if (loaded && state) set(KEY, state).catch(() => {});
  }, [state, loaded]);

  if (!state) return null;
  return <StoreContext.Provider value={{ state, dispatch }}>{children}</StoreContext.Provider>;
}

export function useStore() {
  return useContext(StoreContext);
}

export function nextNestNumber(nests) {
  return nests.reduce((m, n) => Math.max(m, n.num || 0), 0) + 1;
}

export const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36);

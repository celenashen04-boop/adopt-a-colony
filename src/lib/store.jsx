import { createContext, useCallback, useContext, useEffect, useReducer, useRef, useState } from "react";
import { get, set } from "idb-keyval";
import { seedState } from "../data/seeds.js";
import * as remote from "./remote.js";

// Two modes, picked at startup:
// - Shared (the API server answers /api/config): nests live in the server's
//   database, every phone sees the same map, and changes arrive live.
// - Local (no server): everything stays on this device in IndexedDB.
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
    case "addReport":
      return {
        ...state,
        nests: state.nests.map((n) =>
          n.id === action.id ? { ...n, reports: [action.report, ...(n.reports || [])] } : n,
        ),
      };
    case "resolveReport":
      return {
        ...state,
        nests: state.nests.map((n) =>
          n.id === action.id ? { ...n, reports: (n.reports || []).filter((r) => r.id !== action.reportId) } : n,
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
  const [shared, setShared] = useState(null);
  useEffect(() => {
    remote.detectShared().then(setShared);
  }, []);
  if (shared === null) return null;
  return shared ? <RemoteProvider>{children}</RemoteProvider> : <LocalProvider>{children}</LocalProvider>;
}

function LocalProvider({ children }) {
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
  return <StoreContext.Provider value={{ state, dispatch, mode: "local" }}>{children}</StoreContext.Provider>;
}

function RemoteProvider({ children }) {
  const [state, local] = useReducer(reducer, { version: 1, nests: [] });
  const [error, setError] = useState(null);
  const pending = useRef(0); // saves in flight: hold live refreshes so uploads don’t flicker

  const refresh = useCallback(async () => {
    try {
      const nests = await remote.fetchNests();
      local({ type: "load", state: { version: 1, nests } });
    } catch (e) {
      setError(`Couldn’t load the map: ${e.message}`);
    }
  }, []);

  useEffect(() => {
    let stop = () => {};
    refresh();
    stop = remote.subscribe(() => pending.current === 0 && refresh());
    return () => stop();
  }, [refresh]);

  // Same actions as local mode: update the screen at once, then save online.
  const dispatch = useCallback(
    (action) => {
      local(action);
      const run = async () => {
        if (action.type === "addNest") await remote.insertNest(action.nest);
        else if (action.type === "addEntry") await remote.insertEntry(action.id, action.entry);
        else if (action.type === "updateNest") await remote.updateNest(action.id, action.patch);
        else if (action.type === "addReport") await remote.insertReport(action.id, action.report);
        else if (action.type === "resolveReport") await remote.resolveReport(action.reportId);
      };
      pending.current += 1;
      run()
        .catch((e) => setError(`Couldn’t save: ${e.message}`))
        .finally(() => {
          pending.current -= 1;
          refresh();
        });
    },
    [refresh],
  );

  return (
    <StoreContext.Provider value={{ state, dispatch, mode: "shared", error, clearError: () => setError(null) }}>
      {children}
    </StoreContext.Provider>
  );
}

export function useStore() {
  return useContext(StoreContext);
}

export function nextNestNumber(nests) {
  return nests.reduce((m, n) => Math.max(m, n.num || 0), 0) + 1;
}

// RFC 4122 v4 id (works on http:// LAN addresses, where crypto.randomUUID is missing).
export const uid = () => {
  const b = crypto.getRandomValues(new Uint8Array(16));
  b[6] = (b[6] & 0x0f) | 0x40;
  b[8] = (b[8] & 0x3f) | 0x80;
  const h = [...b].map((x) => x.toString(16).padStart(2, "0")).join("");
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
};

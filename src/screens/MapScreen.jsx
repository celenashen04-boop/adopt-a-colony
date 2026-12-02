import { useEffect, useRef, useState } from "react";
import { CircleMarker, MapContainer, Marker, TileLayer, useMapEvents } from "react-leaflet";
import { useStore } from "../lib/store.jsx";
import { BERKELEY, TILE_ATTR, TILE_URL, pinIcon, pinKind } from "../components/pins.js";
import { IconBook, IconLocate, IconPlus } from "../components/Icons.jsx";
import { pad3 } from "../lib/format.js";
import MyColonies from "./ColoniesScreen.jsx";
import BottomSheet from "../components/BottomSheet.jsx";
import { getLocation, kmBetween } from "../lib/location.js";

function LocateButton({ onLocate, busy }) {
  return (
    <button type="button" className={`map-locate ${busy ? "is-busy" : ""}`} aria-label="Show my location" onClick={onLocate}>
      <IconLocate width={20} height={20} />
    </button>
  );
}

function CenterTracker({ onMove }) {
  useMapEvents({
    moveend: (e) => {
      const c = e.target.getCenter();
      onMove([c.lat, c.lng]);
    },
  });
  return null;
}

const TIP_KEY = "adopt-a-nest/filter-tip-seen";

const LEGEND = [
  { kind: "mine", label: "Your nest" },
  { kind: "other", label: "Adopted by others" },
  { kind: "needs", label: "Needs a guardian" },
  { kind: "invasive", label: "Invasive sighting" },
];

// Multi-select filter: one pill top-left of the map, opens a checklist.
function FilterPill({ hidden, onToggle }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  const shown = LEGEND.length - hidden.size;
  // One-time tip so new users know the pin key lives in Filter.
  const [tip, setTip] = useState(() => {
    try {
      return localStorage.getItem(TIP_KEY) !== "1";
    } catch {
      return false;
    }
  });
  // Seen once = done: mark it the first time it shows, so it won't return
  // on the next visit even if it was never dismissed.
  useEffect(() => {
    if (!tip) return;
    try {
      localStorage.setItem(TIP_KEY, "1");
    } catch {
      /* ignore */
    }
  }, [tip]);

  function dismissTip() {
    setTip(false);
    try {
      localStorage.setItem(TIP_KEY, "1");
    } catch {
      /* ignore */
    }
  }

  useEffect(() => {
    if (!open) return;
    const close = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    };
    const esc = (e) => e.key === "Escape" && setOpen(false);
    document.addEventListener("pointerdown", close);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("pointerdown", close);
      document.removeEventListener("keydown", esc);
    };
  }, [open]);

  return (
    <div className="filter" ref={ref}>
      <button
        type="button"
        className={`filter__pill ${hidden.size ? "is-active" : ""}`}
        aria-expanded={open}
        aria-haspopup="true"
        onClick={() => {
          setOpen((v) => !v);
          dismissTip();
        }}
      >
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
          <path d="M4 6h16M7 12h10M10 18h4" />
        </svg>
        Filter{hidden.size ? ` · ${shown}` : ""}
      </button>
      {tip && !open && (
        <div className="coach" role="note">
          <p>Tap Filter to see what each pin colour means, or hide some.</p>
          <button type="button" className="coach__close" aria-label="Dismiss tip" onClick={dismissTip}>
            ×
          </button>
        </div>
      )}
      {open && (
        <fieldset className="filter__menu">
          <legend className="filter__title">Pins on the map</legend>
          {LEGEND.map(({ kind, label }) => (
            <label key={kind} className="filter__option">
              <input type="checkbox" checked={!hidden.has(kind)} onChange={() => onToggle(kind)} />
              <span className={`dot dot--${kind}`} aria-hidden="true" />
              {label}
            </label>
          ))}
        </fieldset>
      )}
    </div>
  );
}

export default function MapScreen({ go }) {
  const { state } = useStore();
  const [map, setMap] = useState(null);
  const [me, setMe] = useState(null); // the user's position, once known
  const [locBusy, setLocBusy] = useState(false);
  const [locMsg, setLocMsg] = useState("");

  // Ask for location as soon as the app opens (the browser shows its prompt
  // the first time). Centre on the user only if they're near the nests.
  useEffect(() => {
    if (!map) return;
    getLocation()
      .then((ll) => {
        setMe(ll);
        if (kmBetween(ll, BERKELEY) < 25) map.setView(ll, 16);
      })
      .catch(() => {});
  }, [map]);

  useEffect(() => {
    if (!locMsg) return;
    const t = setTimeout(() => setLocMsg(""), 6000);
    return () => clearTimeout(t);
  }, [locMsg]);

  function locate() {
    if (!map) return;
    setLocBusy(true);
    getLocation()
      .then((ll) => {
        setMe(ll);
        map.flyTo(ll, 17);
        setLocMsg("");
      })
      .catch((e) => setLocMsg(e.message))
      .finally(() => setLocBusy(false));
  }
  const [center, setCenter] = useState(BERKELEY);
  const [hidden, setHidden] = useState(() => new Set());
  const toggleKind = (kind) =>
    setHidden((prev) => {
      const next = new Set(prev);
      next.has(kind) ? next.delete(kind) : next.add(kind);
      return next;
    });

  return (
    <div className="screen">
      <header className="screen-head">
        <div>
          <p className="eyebrow">Support native ants</p>
          <h1 className="h1">Adopt a Nest on Campus</h1>
        </div>
      </header>

      <div className="map-area">
        <MapContainer ref={setMap} center={BERKELEY} zoom={14} zoomControl={false} className="map" attributionControl={false}>
          <TileLayer url={TILE_URL} />
          {state.nests.filter((n) => !hidden.has(pinKind(n))).map((n) => (
            <Marker
              key={n.id}
              position={[n.lat, n.lng]}
              icon={pinIcon(n, false)}
              zIndexOffset={pinKind(n) === "mine" ? 500 : 0}
              title={`${pad3(n.num)} · ${n.name}`}
              eventHandlers={{ click: () => go("colony", { id: n.id }) }}
            />
          ))}
          {me && (
            <CircleMarker
              center={me}
              radius={8}
              pathOptions={{ color: "#fbfaf7", weight: 3, fillColor: "#2e6b8a", fillOpacity: 1 }}
              interactive={false}
            />
          )}
          <CenterTracker onMove={setCenter} />
        </MapContainer>

        <FilterPill hidden={hidden} onToggle={toggleKind} />
        <button type="button" className="map-guide" aria-label="Field guide" onClick={() => go("guide")}>
          <IconBook width={20} height={20} />
        </button>

        <BottomSheet
          title="My Nests"
          floating={
            <>
              <p className="map-attr" dangerouslySetInnerHTML={{ __html: TILE_ATTR }} />
              <div className="map-actions">
                {locMsg && (
                  <p className="loc-msg" role="status">
                    {locMsg}
                  </p>
                )}
                <LocateButton onLocate={locate} busy={locBusy} />
                <button type="button" className="fab" onClick={() => go("mark", { center })}>
                  <IconPlus width={18} height={18} /> Mark a nest
                </button>
              </div>
            </>
          }
        >
          <MyColonies go={go} showTitle={false} />
        </BottomSheet>
      </div>
    </div>
  );
}

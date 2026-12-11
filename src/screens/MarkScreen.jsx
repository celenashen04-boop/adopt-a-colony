import { useEffect, useRef, useState } from "react";
import { MapContainer, TileLayer, useMap, useMapEvents } from "react-leaflet";
import { useStore, nextNestNumber, uid } from "../lib/store.jsx";
import { identifyAnt } from "../lib/identify.js";
import { BERKELEY, TILE_ATTR, TILE_URL, pinSvg } from "../components/pins.js";
import { IdResult, PhotoCapture, TopBar } from "../components/Common.jsx";
import { IconLocate } from "../components/Icons.jsx";
import { getLocation } from "../lib/location.js";

function PickerEvents({ onMove }) {
  useMapEvents({
    moveend: (e) => {
      const c = e.target.getCenter();
      onMove([c.lat, c.lng]);
    },
  });
  return null;
}

function UseMyLocation({ onFound, onError }) {
  const map = useMap();
  const [busy, setBusy] = useState(false);
  return (
    <button
      type="button"
      className="picker__gps"
      onClick={() => {
        setBusy(true);
        onError("");
        getLocation()
          .then((ll) => {
            map.setView(ll, 18);
            onFound(ll);
          })
          .catch((e) => onError(e.message))
          .finally(() => setBusy(false));
      }}
    >
      <IconLocate width={16} height={16} /> {busy ? "Locating…" : "Use my location"}
    </button>
  );
}

export default function MarkScreen({ params = {}, back, replace, go }) {
  const { state, dispatch } = useStore();
  const [photo, setPhoto] = useState(params.photo ?? null);
  const [result, setResult] = useState(params.result ?? null);
  const [loading, setLoading] = useState(false);
  const [pos, setPos] = useState(params.center ?? BERKELEY);
  const [mode, setMode] = useState("adopt");
  const [name, setName] = useState("");
  const [shelterBuilt, setShelterBuilt] = useState(false);
  const [locError, setLocError] = useState("");
  const [error, setError] = useState("");
  const runId = useRef(0);

  async function identify(p = photo) {
    if (!p) return;
    const id = ++runId.current;
    setLoading(true);
    const r = await identifyAnt(p, pos);
    if (id !== runId.current) return;
    setResult(r);
    setLoading(false);
  }

  // Step 1: every new photo is identified automatically.
  useEffect(() => {
    if (photo) identify(photo);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [photo]);

  const invasive = result?.status === "invasive";
  const num = nextNestNumber(state.nests);

  function submit() {
    if (!photo) return setError("Add a photo of the nest entrance first.");
    if (!invasive && mode === "adopt" && !name.trim()) return setError("Give your nest a name.");
    const now = Date.now();
    const status = invasive ? "invasive" : mode === "adopt" ? "adopted" : "unadopted";
    const nest = {
      id: uid(),
      num,
      name: name.trim() || (invasive ? "Invasive sighting" : "Unnamed"),
      lat: pos[0],
      lng: pos[1],
      place: null,
      species: result?.speciesKey && result.speciesKey !== "unknown" ? result.speciesKey : null,
      identification: result,
      status,
      guardian: status === "adopted" ? "me" : null,
      loggedByMe: true,
      shelter: status === "adopted" && shelterBuilt ? true : null,
      createdAt: now,
      photo,
      entries: [
        {
          id: uid(),
          date: now,
          photo,
          note: "",
          observations: ["active"],
          count: null,
        },
      ],
    };
    dispatch({ type: "addNest", nest });
    replace("colony", { id: nest.id, justCreated: true });
  }

  return (
    <div className="screen">
      <TopBar title="Mark a New Nest" onBack={back} backLabel="Back to map" />
      <div className="scroll pad stack-16">
        <section className="stack-10">
          <div className="row-between">
            <h2 className="h2 h2--step">1 · Check It’s Native</h2>
            {photo && !loading && (
              <button type="button" className="link-btn" onClick={() => identify()}>
                Identify again
              </button>
            )}
          </div>
          <PhotoCapture
            photo={photo}
            onPhoto={(p) => {
              setPhoto(p);
              setResult(null);
              setError("");
            }}
            hint="Get close: the entrance and a few ants, in focus"
            height={230}
          />
          {photo && <IdResult result={result} loading={loading} />}
        </section>

        <section className="stack-8">
          <h2 className="h2 h2--step">2 · Location</h2>
          <div className="picker">
            <MapContainer center={pos} zoom={17} zoomControl={false} className="picker__map" attributionControl={false}>
              <TileLayer url={TILE_URL} attribution={TILE_ATTR} />
              <PickerEvents onMove={setPos} />
              <UseMyLocation onFound={setPos} onError={setLocError} />
            </MapContainer>
            <div className="picker__pin" aria-hidden="true"><div className="pin pin--mine" dangerouslySetInnerHTML={{ __html: pinSvg("mine") }} /></div>
          </div>
          {locError && <p className="muted-12 loc-inline" role="status">{locError}</p>}
        </section>

        {!invasive ? (
          <section className="stack-10 section-break">
            <div className="seg" role="radiogroup" aria-label="Adopt or log">
              <button type="button" role="radio" aria-checked={mode === "adopt"} className={mode === "adopt" ? "is-on" : ""} onClick={() => setMode("adopt")}>
                Adopt it
              </button>
              <button type="button" role="radio" aria-checked={mode === "log"} className={mode === "log" ? "is-on" : ""} onClick={() => setMode("log")}>
                Log it for others
              </button>
            </div>
            <p className="muted-12">
              {mode === "adopt"
                ? "You become its guardian: add photos when you visit and give it a simple shelter."
                : "It shows on the map as needing a guardian."}
            </p>
            <label className="field">
              <span className="field__label">{mode === "adopt" ? "Name your nest" : "Name (optional)"}</span>
              <input className="input" value={name} onChange={(e) => { setName(e.target.value); setError(""); }} placeholder="e.g. Juniper" />
            </label>
            {mode === "adopt" && (
              <>
                <div className="shelter-row">
                  <label className="check">
                    <input type="checkbox" checked={shelterBuilt} onChange={(e) => setShelterBuilt(e.target.checked)} />
                    I’ve built a shelter here
                  </label>
                  <button type="button" className="link-btn" onClick={() => go("shelter")}>
                    How to build a shelter
                  </button>
                </div>
              </>
            )}
          </section>
        ) : (
          <section className="note note--warn">
            <p className="note__title">Don’t Adopt Invasive Nests</p>
            <p className="muted-12">This app protects native nests, so invasive finds aren’t adopted. Your sighting goes on the map as a faint grey diamond, for tracking only. Avoid pesticides; they also kill native ants nearby.</p>
          </section>
        )}

        {error && <p className="error" role="alert">{error}</p>}

        {/* In the page flow (not pinned), so the keyboard never pushes it up. */}
        <div className="form-cta stack-8">
        {!photo && (
          <p id="mark-needs-photo" className="muted-12 footer-hint">
            Add a photo to continue.
          </p>
        )}
        <button
          type="button"
          className="btn btn--accent"
          onClick={submit}
          disabled={loading || !photo}
          aria-describedby={!photo ? "mark-needs-photo" : undefined}
        >
          {invasive ? "Log invasive sighting" : mode === "adopt" ? "Adopt this nest" : "Log this nest"}
        </button>
        </div>
      </div>
    </div>
  );
}

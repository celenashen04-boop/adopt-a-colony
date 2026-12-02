import { useState } from "react";
import { fileToJpeg } from "../lib/image.js";
import { MediaItem, latestImage } from "../components/Overlays.jsx";
import { useStore, uid } from "../lib/store.jsx";
import { TopBar } from "../components/Common.jsx";
import { CameraBox } from "../components/Camera.jsx";
import { COUNTS, OBSERVATIONS } from "../lib/format.js";

export default function CheckInScreen({ params, back }) {
  const { state, dispatch } = useStore();
  const nest = state.nests.find((n) => n.id === params.id);
  const lastPhoto = nest ? latestImage(nest) : null;
  const [obs, setObs] = useState(["active", "entrance_open"]);
  const [count, setCount] = useState(null);
  const [note, setNote] = useState("");
  const [error, setError] = useState("");
  const [media, setMedia] = useState([]);
  const [shelterBuilt, setShelterBuilt] = useState(false);
  const [adding, setAdding] = useState(false);
  if (!nest) return null;

  const MAX_VIDEO = 50 * 1024 * 1024;
  async function addMedia(files) {
    if (!files.length) return;
    setAdding(true);
    const added = [];
    for (const f of files) {
      if (f.type.startsWith("video/")) {
        if (f.size > MAX_VIDEO) {
          setError(`${f.name} is over 50 MB. Trim it and try again.`);
          continue;
        }
        added.push({ id: uid(), type: "video", blob: f });
      } else if (f.type.startsWith("image/")) {
        added.push({ id: uid(), type: "image", src: await fileToJpeg(f) });
      }
    }
    setMedia((m) => [...m, ...added]);
    setAdding(false);
    if (added.length) setError("");
  }

  const flagged = OBSERVATIONS.some((o) => o.flag && obs.includes(o.key));
  const toggle = (k) => setObs((cur) => (cur.includes(k) ? cur.filter((x) => x !== k) : [...cur, k]));

  function post() {
    if (!media.length && !note.trim()) return setError("Add a photo or a note to post a check-in.");
    dispatch({
      type: "addEntry",
      id: nest.id,
      entry: { id: uid(), date: Date.now(), photo: null, media, note: note.trim(), observations: obs, count, flagged },
    });
    if (shelterBuilt) dispatch({ type: "updateNest", id: nest.id, patch: { shelter: true } });
    back();
  }

  return (
    <div className="screen">
      <TopBar title={`Check In on ${nest.name}`} onBack={back} backLabel="Back to nest" />
      <div className="scroll pad stack-16">
        <section className="stack-8">
          {/* Live camera: each shutter press adds a photo; library picks add photos/videos. They line up below. */}
          <CameraBox
            photo={null}
            onShot={(src) => {
              setMedia((m) => [...m, { id: uid(), type: "image", src }]);
              setError("");
            }}
            onFiles={addMedia}
            ghost={media.length ? null : lastPhoto}
            hint={lastPhoto && !media.length ? "Line up with last week’s photo (ghosted)" : "Center the nest entrance in the circle"}
            accept="image/*,video/*"
            multiple
            chooseLabel="Choose photos or videos"
            busy={adding}
            height={240}
          />
          {media.length > 0 && (
            <ul className="media-row" aria-label="Added photos and videos">
              {media.map((m, i) => (
                <li className="media-row__item" key={m.id}>
                  <MediaItem item={m} controls={false} />
                  {m.type === "video" && <span className="media-grid__tag">Video</span>}
                  <button
                    type="button"
                    className="media-grid__remove"
                    aria-label={`Remove ${m.type} ${i + 1}`}
                    onClick={() => setMedia((all) => all.filter((x) => x.id !== m.id))}
                  >
                    ×
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>

        <fieldset className="fieldset">
          <legend className="h2">What Do You See?</legend>
          {OBSERVATIONS.map((o) => (
            <label key={o.key} className="check">
              <input type="checkbox" checked={obs.includes(o.key)} onChange={() => toggle(o.key)} />
              {o.label}
            </label>
          ))}
        </fieldset>

        <fieldset className="fieldset">
          <legend className="h2">Ants at the Entrance</legend>
          <div className="seg seg--4" role="radiogroup" aria-label="Ants at the entrance">
            {COUNTS.map((c) => (
              <button
                key={c.key}
                type="button"
                role="radio"
                aria-checked={count === c.key}
                className={count === c.key ? "is-on" : ""}
                onClick={() => setCount(count === c.key ? null : c.key)}
              >
                {c.label}
              </button>
            ))}
          </div>
        </fieldset>

        {!nest.shelter && (
          <label className="check">
            <input type="checkbox" checked={shelterBuilt} onChange={(e) => setShelterBuilt(e.target.checked)} />
            I’ve built a shelter here
          </label>
        )}

        <label className="field">
          <span className="field__label">Note (optional)</span>
          <textarea
            className="input input--area"
            rows={3}
            value={note}
            onChange={(e) => {
              setNote(e.target.value);
              setError("");
            }}
            placeholder="Weather, ant count, anything new"
          />
        </label>

        {error && <p className="error" role="alert">{error}</p>}

        {/* In the page flow (not pinned), so the keyboard never pushes it up. */}
        <div className="form-cta stack-8">
        <p className="muted-12 footer-hint">Saved to this nest’s photo diary. Your newest photo becomes its cover.</p>
        <button type="button" className="btn btn--accent" onClick={post}>
          Post check-in
        </button>
        </div>
      </div>
    </div>
  );
}

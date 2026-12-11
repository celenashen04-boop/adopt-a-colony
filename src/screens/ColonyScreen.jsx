import { antGlyph } from "../components/pins.js";
import { useState } from "react";
import { useStore } from "../lib/store.jsx";
import { SPECIES_BY_KEY } from "../data/species.js";
import { Chip } from "../components/Common.jsx";
import { IconBack, IconNote } from "../components/Icons.jsx";
import { MediaItem, MediaViewer, SpeciesCover, SpeciesPopup, entryMedia, latestMedia } from "../components/Overlays.jsx";
import { THREAT_BY_KEY, fmtDate, openReports, pad3, statusTags } from "../lib/format.js";
import { speciesName, speciesScientific } from "../lib/nest.js";

// The two newest check-in photos, one over the other. A wipe reveals the
// newer one, then the divider can be dragged (or moved with the arrow keys).
function WeekCompare({ entries }) {
  const shots = entries.filter((e) => e.photo).slice(0, 2);
  const [pos, setPos] = useState(50);
  if (shots.length < 2) return null;
  const [now, prev] = shots;
  return (
    <div className="compare" style={{ "--pos": `${pos}%` }}>
      <img src={prev.photo} alt={`Check-in photo from ${fmtDate(prev.date)}`} />
      <img className="compare__new" src={now.photo} alt={`Check-in photo from ${fmtDate(now.date)}`} />
      <span className="compare__line" aria-hidden="true" />
      <span className="compare__knob" aria-hidden="true">↔</span>
      <span className="compare__tag compare__tag--l">{fmtDate(prev.date)}</span>
      <span className="compare__tag compare__tag--r">{fmtDate(now.date)}</span>
      <input
        type="range"
        min="0"
        max="100"
        value={pos}
        onChange={(e) => setPos(Number(e.target.value))}
        aria-label={`Compare ${fmtDate(now.date)} with ${fmtDate(prev.date)}`}
      />
    </div>
  );
}

function Entry({ entry, onOpen }) {
  const media = entryMedia(entry);
  const first = media[0];
  const more = media.length - 1;
  const body = (
    <>
      <div className={`thumb thumb--64 ${first ? "" : "thumb--note"}`}>
        {first ? <MediaItem item={first} controls={false} /> : <IconNote width={24} height={24} aria-label="Note only" />}
        {more > 0 && <span className="thumb__more">+{more}</span>}
      </div>
      <div className="diary-entry__text">
        <p className="diary-entry__date">{fmtDate(entry.date)}</p>
        {entry.note && <p className="body-13">{entry.note}</p>}
      </div>
    </>
  );
  return (
    <li>
      {media.length ? (
        <button type="button" className="diary-entry" onClick={onOpen} aria-label={`Open photos from ${fmtDate(entry.date)}`}>
          {body}
        </button>
      ) : (
        <div className="diary-entry">{body}</div>
      )}
    </li>
  );
}

export default function ColonyScreen({ params, back, go }) {
  const { state, dispatch } = useStore();
  const [showSpecies, setShowSpecies] = useState(false);
  const [viewing, setViewing] = useState(null);
  const [justAdopted, setJustAdopted] = useState(false);
  const nest = state.nests.find((n) => n.id === params.id);
  if (!nest) return null;
  const mine = nest.guardian === "me" && nest.status === "adopted";
  const hero = latestMedia(nest);
  const tags = statusTags(nest);
  const hasShelter = !!nest.shelter;
  const name = speciesName(nest);
  const sp = SPECIES_BY_KEY[nest.species];
  const ai = nest.identification?.source === "ai" ? nest.identification : null;
  const known = !!(sp || ai);

  const role =
    nest.status === "adopted"
      ? nest.guardian === "me"
        ? `Guardian since ${fmtDate(nest.createdAt)}`
        : "Adopted by a neighbour"
      : nest.status === "invasive"
        ? "Invasive sighting · tracking only"
        : "Needs a guardian";
  const where = [nest.place, nest.sample ? "sample data" : null].filter(Boolean).join(" · ");
  const native = nest.status !== "invasive";
  const reports = openReports(nest);
  const hasPhotos = (nest.entries || []).some((e) => e.photo || e.media?.length);

  return (
    <div className="screen">
      <div className="scroll">
        <div className="hero">
          {hero ? (
            <MediaItem key={hero.id} item={hero} controls={false} />
          ) : (
            <SpeciesCover scientific={speciesScientific(nest)} credit />
          )}
          <button type="button" className="icon-btn icon-btn--float" aria-label="Back" onClick={back}>
            <IconBack />
          </button>
        </div>
        <div className="pad stack-12" style={{ paddingTop: 18, paddingBottom: 24 }}>
          {params.justCreated && (
            <p className="note note--good" role="status">
              {nest.status === "adopted"
                ? `${nest.name} is yours.`
                : nest.status === "invasive"
                  ? "Sighting logged on the map. Thanks for tracking it."
                  : "Nest logged. It shows on the map as needing a guardian."}
            </p>
          )}
          <div className="stack-2">
            <p className="eyebrow">Nest {pad3(nest.num)}</p>
            <h1 className="h1 h1--lg">{nest.name}</h1>
            <div className="species-line">
              <p className="species-line__name">{name}</p>
              {known && (
                <button type="button" className="info-btn" aria-label={`About the ${name}`} onClick={() => setShowSpecies(true)}>
                  i
                </button>
              )}
            </div>
            <p className="muted-12">{[role, where].filter(Boolean).join(" · ")}</p>
          </div>

          {reports.length > 0 && (
            <section className="note note--risk stack-8" aria-label="At risk">
              <p className="note__title">At Risk</p>
              <ul className="risk-list">
                {reports.map((r) => (
                  <li key={r.id} className="risk-item">
                    <div className="risk-item__text">
                      <p className="risk-item__kind">
                        {THREAT_BY_KEY[r.kind]?.tag ?? "Threat"} · {fmtDate(r.date)}
                      </p>
                      {r.note && <p className="muted-12">{r.note}</p>}
                    </div>
                    {(mine || r.mine) && (
                      <button
                        type="button"
                        className="link-btn risk-item__fix"
                        onClick={() => dispatch({ type: "resolveReport", id: nest.id, reportId: r.id })}
                      >
                        Mark fixed
                      </button>
                    )}
                  </li>
                ))}
              </ul>
              {mine && <p className="muted-12">Check on it soon and add a check-in once it’s safe.</p>}
            </section>
          )}

          <div className="chips">
            {nest.status !== "invasive" && (
              <Chip tone={hasShelter ? "good" : "bad"}>{hasShelter ? "Shelter" : "No shelter"}</Chip>
            )}
            {tags.map((t) => (
              <Chip key={t.key} tone={t.tone}>{t.tag}</Chip>
            ))}
          </div>

          {nest.status === "unadopted" && (
            <div className="stack-8">
              {!hasShelter && (
                <button type="button" className="btn btn--ghost" onClick={() => go("shelter")}>
                  How to build a shelter
                </button>
              )}
              <button
                type="button"
                className="btn btn--accent"
                onClick={() => {
                  dispatch({ type: "updateNest", id: nest.id, patch: { status: "adopted", guardian: "me", createdAt: Date.now() } });
                  setJustAdopted(true);
                }}
              >
                Adopt this nest
              </button>
            </div>
          )}

          {justAdopted && mine && (
            <div className="adopted" role="status">
              <span className="adopted__pin" aria-hidden="true"><svg width="22" height="22" viewBox="-11 -11 22 22" dangerouslySetInnerHTML={{ __html: antGlyph(0, 0, "currentColor", 0.85) }} /></span>
              <div className="stack-2">
                <p className="adopted__title">You’re the guardian of {nest.name}</p>
                <p className="muted-12">Post a photo check-in each week so you can see how it changes.</p>
              </div>
            </div>
          )}

          {native && (
            <button type="button" className="link-btn link-btn--risk" onClick={() => go("report", { id: nest.id })}>
              Report a threat to this nest
            </button>
          )}

          <section className="stack-8">
            <h2 className="h2">Photo Diary</h2>
            <WeekCompare entries={nest.entries || []} />
            {nest.entries?.length ? (
              <ul className="diary">
                {nest.entries.map((e) => (
                  <Entry key={e.id} entry={e} onOpen={() => setViewing(e)} />
                ))}
              </ul>
            ) : (
              <p className="muted-12">No photos shared for this colony.</p>
            )}
          </section>

          {native && (mine || nest.loggedByMe) && hasPhotos && (
            <section className="stack-4 inat">
              <h2 className="h2">Share With Researchers</h2>
              <p className="muted-12">
                Post your photos to iNaturalist too, so scientists tracking Berkeley’s ants can use the record. This app keeps the
                nest’s care history; iNaturalist keeps the species record.
              </p>
              <a className="link-btn" href="https://www.inaturalist.org/observations/upload" target="_blank" rel="noopener noreferrer">
                Open iNaturalist upload ↗
              </a>
            </section>
          )}
        </div>
      </div>
      {mine && (
        <div className="footer-cta">
          <button type="button" className="btn btn--accent" onClick={() => go("checkin", { id: nest.id })}>
            Add a check-in
          </button>
        </div>
      )}
      {showSpecies && <SpeciesPopup sp={sp} ai={ai} onClose={() => setShowSpecies(false)} />}
      {viewing && <MediaViewer entry={viewing} onClose={() => setViewing(null)} />}
    </div>
  );
}

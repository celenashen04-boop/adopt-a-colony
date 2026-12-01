import { useState } from "react";
import { useStore } from "../lib/store.jsx";
import { SPECIES_BY_KEY } from "../data/species.js";
import { Chip } from "../components/Common.jsx";
import { IconBack, IconNote } from "../components/Icons.jsx";
import { MediaItem, MediaViewer, SpeciesCover, SpeciesPopup, entryMedia, latestMedia } from "../components/Overlays.jsx";
import { fmtDate, pad3, statusTags } from "../lib/format.js";
import { speciesName, speciesScientific } from "../lib/nest.js";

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
        ? "Invasive sighting"
        : "Needs a guardian";
  const where = [nest.place, nest.sample ? "sample data" : null].filter(Boolean).join(" · ");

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
                onClick={() => dispatch({ type: "updateNest", id: nest.id, patch: { status: "adopted", guardian: "me", createdAt: Date.now() } })}
              >
                Adopt this nest
              </button>
            </div>
          )}

          <section className="stack-8">
            <h2 className="h2">Photo Diary</h2>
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
        </div>
      </div>
      {mine && (
        <div className="footer-cta">
          <button type="button" className="btn btn--dark" onClick={() => go("checkin", { id: nest.id })}>
            Add a check-in
          </button>
        </div>
      )}
      {showSpecies && <SpeciesPopup sp={sp} ai={ai} onClose={() => setShowSpecies(false)} />}
      {viewing && <MediaViewer entry={viewing} onClose={() => setViewing(null)} />}
    </div>
  );
}

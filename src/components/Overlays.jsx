import { useEffect, useRef, useState } from "react";
import { useTaxonPhoto } from "../lib/taxonPhoto.js";
import { fmtDate } from "../lib/format.js";

function useEscape(onClose) {
  useEffect(() => {
    const k = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [onClose]);
}

const Close = ({ onClick, light }) => (
  <button type="button" className={`modal-close ${light ? "is-light" : ""}`} aria-label="Close" onClick={onClick}>
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true">
      <path d="M6 6l12 12M18 6 6 18" />
    </svg>
  </button>
);

export function SpeciesPhoto({ scientific, className = "" }) {
  const photo = useTaxonPhoto(scientific);
  return (
    <figure className={`species-photo ${className}`}>
      {photo ? (
        <img src={photo.url} alt={`${scientific}`} loading="lazy" />
      ) : (
        <div className="species-photo__empty">{photo === undefined ? "Loading photo…" : "No photo available"}</div>
      )}
      {photo?.credit && <figcaption>{photo.credit} · iNaturalist</figcaption>}
    </figure>
  );
}

// Stand-in cover when a nest has no photos yet: an openly licensed photo of
// its species, credited. Falls back to a plain tile.
export function SpeciesCover({ scientific, credit = false }) {
  const photo = useTaxonPhoto(scientific);
  if (!photo) return <span className="cover-empty" aria-hidden="true" />;
  return (
    <>
      <img src={photo.url} alt="" className="cover-img" />
      {credit && <span className="cover-credit">Species photo · {photo.credit}</span>}
    </>
  );
}

// Small popup with the species description (the "i" button).
export function SpeciesPopup({ sp, ai, onClose }) {
  useEscape(onClose);
  const ref = useRef(null);
  useEffect(() => ref.current?.focus(), []);
  const name = sp?.common ?? ai?.common ?? "Ant";
  const scientific = sp?.scientific ?? ai?.scientific;
  const status = sp?.status ?? ai?.status ?? "unknown";
  return (
    <div className="modal" role="presentation" onClick={onClose}>
      <div
        className="popup"
        role="dialog"
        aria-modal="true"
        aria-label={name}
        tabIndex={-1}
        ref={ref}
        onClick={(e) => e.stopPropagation()}
      >
        <Close onClick={onClose} light />
        {scientific && <SpeciesPhoto scientific={scientific} className="popup__photo" />}
        <div className="popup__body">
          <div className="row-between">
            <p className="popup__title">{name}</p>
            <span className={`badge badge--${status}`}>{status === "native" ? "Native" : status === "invasive" ? "Invasive" : "Unsure"}</span>
          </div>
          {scientific && <p className="idcard__sci">{scientific}</p>}
          {sp ? (
            <dl className="facts facts--sm">
              <dt>Size</dt><dd>{sp.size}</dd>
              <dt>Looks</dt><dd>{sp.look}</dd>
              <dt>Behaviour</dt><dd>{sp.behavior}</dd>
              <dt>Nest</dt><dd>{sp.nest}</dd>
            </dl>
          ) : (
            ai?.features?.length > 0 && (
              <ul className="bullets">
                {ai.features.map((f) => <li key={f}>{f}</li>)}
              </ul>
            )
          )}
        </div>
      </div>
    </div>
  );
}

function useObjectUrl(blob) {
  const [url, setUrl] = useState(null);
  useEffect(() => {
    if (!blob) return;
    const u = URL.createObjectURL(blob);
    setUrl(u);
    return () => URL.revokeObjectURL(u);
  }, [blob]);
  return url;
}

export function MediaItem({ item, controls = true, className }) {
  const blobUrl = useObjectUrl(item.type === "video" && !item.src ? item.blob : null);
  if (item.type === "video") {
    const src = item.src || blobUrl;
    return src ? <video className={className} src={src} controls={controls} playsInline muted={!controls} preload="metadata" /> : null;
  }
  return <img className={className} src={item.src} alt="" />;
}

// All photos and videos from one diary entry.
export function entryMedia(entry) {
  const list = [];
  if (entry.photo) list.push({ id: "main", type: "image", src: entry.photo });
  for (const m of entry.media || []) list.push(m);
  return list;
}

// The colony's cover: first item of the newest diary entry that has media.
export function latestMedia(nest) {
  for (const e of nest.entries || []) {
    const m = entryMedia(e);
    if (m.length) return m[0];
  }
  return nest.photo ? { id: "nest", type: "image", src: nest.photo } : null;
}

export function latestImage(nest) {
  for (const e of nest.entries || []) {
    const img = entryMedia(e).find((m) => m.type === "image");
    if (img) return img.src;
  }
  return nest.photo || null;
}

export function MediaViewer({ entry, onClose }) {
  useEscape(onClose);
  const media = entryMedia(entry);
  const [index, setIndex] = useState(0);
  const strip = useRef(null);
  function onScroll() {
    const el = strip.current;
    if (el) setIndex(Math.round(el.scrollLeft / el.clientWidth));
  }
  return (
    <div className="viewer" role="dialog" aria-modal="true" aria-label={`Photos from ${fmtDate(entry.date)}`}>
      <div className="viewer__top">
        <p className="viewer__date">{fmtDate(entry.date)}</p>
        {media.length > 1 && <p className="viewer__count">{index + 1} / {media.length}</p>}
        <Close onClick={onClose} light />
      </div>
      <div className="viewer__strip" ref={strip} onScroll={onScroll}>
        {media.map((m) => (
          <div className="viewer__slide" key={m.id}>
            <MediaItem item={m} />
          </div>
        ))}
      </div>
      {entry.note && <p className="viewer__note">{entry.note}</p>}
    </div>
  );
}

import { useId, useRef, useState } from "react";
import { IconBack, IconCamera, IconSpark } from "./Icons.jsx";
import { fileToJpeg } from "../lib/image.js";
import { titleCase } from "../lib/format.js";

export function TopBar({ title, onBack, backLabel = "Back", right }) {
  return (
    <header className="topbar">
      <button type="button" className="icon-btn" aria-label={backLabel} onClick={onBack}>
        <IconBack />
      </button>
      <h1 className="topbar__title">{title}</h1>
      {right}
    </header>
  );
}

// Camera / photo-library capture with the dashed "centre the entrance" guide.
export function PhotoCapture({ photo, onPhoto, hint, caption, ghost, height = 220 }) {
  const inputId = useId();
  const [busy, setBusy] = useState(false);
  const inputRef = useRef(null);

  async function onChange(e) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setBusy(true);
    try {
      onPhoto(await fileToJpeg(file));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="capture" style={{ height }}>
      {photo ? (
        <img className="capture__img" src={photo} alt="Your photo of the nest" />
      ) : (
        ghost && <img className="capture__ghost" src={ghost} alt="" aria-hidden="true" />
      )}
      {!photo && <div className="capture__ring" aria-hidden="true" />}
      {hint && !photo && <p className="capture__hint">{hint}</p>}
      {caption && <p className="capture__caption">{caption}</p>}
      <input
        ref={inputRef}
        id={inputId}
        type="file"
        accept="image/*"
        capture="environment"
        className="sr-only"
        onChange={onChange}
      />
      <label htmlFor={inputId} className={`capture__btn ${photo ? "capture__btn--small" : ""}`}>
        <IconCamera width={18} height={18} />
        {busy ? "Processing…" : photo ? "Retake" : "Take or choose photo"}
      </label>
    </div>
  );
}

const CONF = { high: "High confidence", medium: "Medium confidence", low: "Low confidence" };

export function IdResult({ result, loading }) {
  if (loading) {
    return (
      <div className="idcard idcard--loading" role="status">
        <IconSpark width={18} height={18} className="spin" />
        <p className="idcard__title">Identifying from Your Photo…</p>
      </div>
    );
  }
  if (!result) return null;

  if (result.source === "unavailable") {
    return (
      <div className="idcard" role="status">
        <p className="idcard__title">Not Identified</p>
        <p className="idcard__next">{result.nextStep}</p>
      </div>
    );
  }

  const tone = result.status === "native" ? "native" : result.status === "invasive" ? "invasive" : "unknown";
  const badge = tone === "native" ? "Native" : tone === "invasive" ? "Invasive" : "Unsure";
  const name =
    tone === "unknown"
      ? result.isAnt === false
        ? "No Ant Found in This Photo"
        : "Couldn’t Tell from This Photo"
      : titleCase(result.common);

  return (
    <div className={`idcard idcard--${tone}`} role="status">
      <div className="idcard__row">
        <span className={`badge badge--${tone}`}>{badge}</span>
        {result.confidence && <span className="chip chip--plain">{CONF[result.confidence]}</span>}
      </div>
      <p className="idcard__title">{name}</p>
      {result.scientific && <p className="idcard__sci">{result.scientific}</p>}
      {result.features?.length > 0 && (
        <ul className="idcard__list">
          {result.features.map((f) => (
            <li key={f}>{f}</li>
          ))}
        </ul>
      )}
      {result.nextStep && <p className="idcard__next">{result.nextStep}</p>}
      <p className="idcard__src">AI identification from your photo. A guide can confirm it later.</p>
    </div>
  );
}

export function Chip({ tone = "good", children }) {
  return <span className={`chip chip--${tone}`}>{children}</span>;
}

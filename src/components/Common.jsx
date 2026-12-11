import { IconBack } from "./Icons.jsx";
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

export { PhotoCapture } from "./Camera.jsx";

const CONF = { high: "High confidence", medium: "Medium confidence", low: "Low confidence" };

export function IdResult({ result, loading }) {
  if (loading) {
    return (
      <div className="idcard idcard--loading" role="status">
        <span className="ant-trail" aria-hidden="true"><i /><i /><i /></span>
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
      {result.confidence && (
        <span className={`conf-meter conf-meter--${result.confidence}`} aria-hidden="true">
          <span />
        </span>
      )}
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

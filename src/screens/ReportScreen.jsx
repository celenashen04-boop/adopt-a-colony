import { useState } from "react";
import { useStore, uid } from "../lib/store.jsx";
import { TopBar } from "../components/Common.jsx";
import { THREATS } from "../lib/format.js";

// Anyone can report a direct threat to a native nest. The nest then shows as
// "at risk" on the map and on its guardian's My Nests list until it's fixed.
export default function ReportScreen({ params, back }) {
  const { state, dispatch, mode } = useStore();
  const shared = mode === "shared";
  const nest = state.nests.find((n) => n.id === params.id);
  const [kind, setKind] = useState(null);
  const [note, setNote] = useState("");
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);
  if (!nest) return null;

  const hasGuardian = nest.status === "adopted";
  const already = (nest.reports || []).some((r) => r.mine && r.kind === kind);

  function send() {
    if (!kind) return setError("Pick what’s happening to the nest.");
    if (already) return setError("You’ve already reported this. It stays open until it’s fixed.");
    dispatch({
      type: "addReport",
      id: nest.id,
      report: { id: uid(), kind, note: note.trim(), date: Date.now(), mine: true },
    });
    setSent(true);
  }

  if (sent) {
    return (
      <div className="screen">
        <TopBar title="Report a Threat" onBack={back} backLabel="Back to nest" />
        <div className="scroll pad stack-16">
          <svg className="done-check" viewBox="0 0 60 60" aria-hidden="true">
            <circle className="done-check__c" cx="30" cy="30" r="26" pathLength="1" />
            <path className="done-check__k" d="M18 31 l8 8 l16 -17" pathLength="1" />
          </svg>
          <p className="note note--good" role="status">
            {shared ? `Thanks. ${nest.name} now shows as at risk on the map.` : `Saved. ${nest.name} shows as at risk on this phone’s map.`}
          </p>
          <p className="body-13">
            {!shared
              ? "This version of the app isn’t connected to the shared map yet, so other people and the nest’s guardian won’t see this report."
              : hasGuardian
              ? "Its guardian sees the report at the top of their map and on their My Nests list. They can mark it fixed once it’s dealt with."
              : "This nest has no guardian yet. Adopting it is the best way to make sure someone checks back."}
          </p>
          <p className="body-13">If the nest is in immediate danger on campus, you can also contact UC Berkeley grounds staff.</p>
          <button type="button" className="btn btn--dark" onClick={back}>
            Done
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="screen">
      <TopBar title="Report a Threat" onBack={back} backLabel="Back to nest" />
      <div className="scroll pad stack-16">
        <p className="body-13">
          What’s happening to <strong>{nest.name}</strong>? Anyone can report. Please don’t move or dig at the nest yourself.
        </p>

        <fieldset className="fieldset" role="radiogroup">
          <legend className="h2">Threat</legend>
          {THREATS.map((t) => (
            <label key={t.key} className="check">
              <input
                type="radio"
                name="threat"
                checked={kind === t.key}
                onChange={() => {
                  setKind(t.key);
                  setError("");
                }}
              />
              {t.label}
            </label>
          ))}
        </fieldset>

        <label className="field">
          <span className="field__label">Note (optional)</span>
          <textarea
            className="input input--area"
            rows={3}
            maxLength={500}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="What you saw and when, e.g. leaf blower pile on the entrance this morning"
          />
        </label>

        {error && <p className="error" role="alert">{error}</p>}

        <div className="form-cta stack-8">
          <button type="button" className="btn btn--accent" onClick={send}>
            Send report
          </button>
        </div>
      </div>
    </div>
  );
}

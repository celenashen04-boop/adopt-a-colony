import { useState } from "react";
import { TopBar } from "../components/Common.jsx";
import { useStore, uid } from "../lib/store.jsx";
import { requestKit } from "../lib/remote.js";
import { RIDGED } from "../data/shelters.js";

const EMPTY = { name: "", email: "", address1: "", address2: "", city: "", state: "CA", zip: "", note: "" };

const ERRORS = {
  bad_name: "Add the name to ship to.",
  bad_address: "Add a street address.",
  bad_city: "Add a city.",
  bad_state: "Add a state.",
  bad_zip: "Add a 5-digit ZIP code.",
  bad_email: "That email doesn’t look right.",
  too_many_requests: "You already have 3 kit requests waiting. We’ll get to them soon.",
};

// Ask the team to pack and ship a laser-cut Ridged Ant Shelter kit.
export default function KitScreen({ back }) {
  const { mode } = useStore();
  const [f, setF] = useState(EMPTY);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(null);

  const set = (k) => (e) => {
    setF((cur) => ({ ...cur, [k]: e.target.value }));
    setError("");
  };

  async function send(e) {
    e.preventDefault();
    if (!f.name.trim()) return setError(ERRORS.bad_name);
    if (!f.address1.trim()) return setError(ERRORS.bad_address);
    if (!f.city.trim()) return setError(ERRORS.bad_city);
    if (!/^\d{5}(-\d{4})?$/.test(f.zip.trim())) return setError(ERRORS.bad_zip);
    if (mode !== "shared") return setError("Kit requests aren’t open on this version of the app yet. You can download the laser-cut files instead.");
    setBusy(true);
    try {
      const body = Object.fromEntries(Object.entries(f).map(([k, v]) => [k, v.trim()]));
      await requestKit({ id: uid(), ...body });
      setSent(body);
    } catch (err) {
      setError(ERRORS[err.message] || `Couldn’t send the request: ${err.message}`);
    } finally {
      setBusy(false);
    }
  }

  if (sent) {
    return (
      <div className="screen">
        <TopBar title="Request a Kit" onBack={back} />
        <div className="scroll pad stack-16">
          <div className="kit-box" aria-hidden="true">
            <svg viewBox="0 0 120 96" width="120" height="96">
              <path d="M10 30 L60 14 L110 30 L110 84 L60 94 L10 84 Z" fill="#cdb48f" stroke="#1b2430" strokeWidth="2" strokeLinejoin="round" />
              <path d="M10 30 L60 46 L110 30 M60 46 V94" fill="none" stroke="#1b2430" strokeWidth="2" strokeLinejoin="round" />
              <path d="M35 22 L85 38 V52" fill="none" stroke="#a88d66" strokeWidth="6" />
            </svg>
            <span className="kit-box__stamp">PACKING</span>
          </div>
          <p className="note note--good" role="status">Request sent. Thank you!</p>
          <p className="body-13">
            We’ll pack the laser-cut parts for a {RIDGED.title} and ship them to {sent.address1}, {sent.city}.
            {sent.email ? " We’ll email you when it’s on its way." : ""}
          </p>
          <button type="button" className="btn btn--dark" onClick={back}>
            Done
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="screen">
      <TopBar title="Request a Kit" onBack={back} />
      <form className="scroll pad stack-16" onSubmit={send} noValidate>
        <p className="body-13">
          We’ll pack the seven laser-cut parts of a {RIDGED.title} and mail them to you. Where should it go?
        </p>

        <label className="field">
          <span className="field__label">Name</span>
          <input className="input" value={f.name} onChange={set("name")} autoComplete="name" required />
        </label>
        <label className="field">
          <span className="field__label">Street address</span>
          <input className="input" value={f.address1} onChange={set("address1")} autoComplete="address-line1" required />
        </label>
        <label className="field">
          <span className="field__label">Apt, suite or unit (optional)</span>
          <input className="input" value={f.address2} onChange={set("address2")} autoComplete="address-line2" />
        </label>
        <div className="field-row">
          <label className="field field--grow">
            <span className="field__label">City</span>
            <input className="input" value={f.city} onChange={set("city")} autoComplete="address-level2" required />
          </label>
          <label className="field field--state">
            <span className="field__label">State</span>
            <input className="input" value={f.state} onChange={set("state")} autoComplete="address-level1" maxLength={40} required />
          </label>
          <label className="field field--zip">
            <span className="field__label">ZIP</span>
            <input className="input" value={f.zip} onChange={set("zip")} autoComplete="postal-code" inputMode="numeric" maxLength={10} required />
          </label>
        </div>
        <label className="field">
          <span className="field__label">Email (optional, for shipping updates)</span>
          <input className="input" type="email" value={f.email} onChange={set("email")} autoComplete="email" />
        </label>
        <label className="field">
          <span className="field__label">Note (optional)</span>
          <textarea className="input input--area" rows={2} maxLength={500} value={f.note} onChange={set("note")} placeholder="e.g. which nest it’s for" />
        </label>

        {error && <p className="error" role="alert">{error}</p>}

        <div className="form-cta stack-8">
          <p className="muted-12 footer-hint">We only use your address to ship this kit.</p>
          <button type="submit" className="btn btn--accent" disabled={busy}>
            {busy ? "Sending…" : "Send request"}
          </button>
        </div>
      </form>
    </div>
  );
}

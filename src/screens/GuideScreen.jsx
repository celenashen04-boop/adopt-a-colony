import { useState } from "react";
import { SPECIES } from "../data/species.js";
import { TopBar } from "../components/Common.jsx";
import { IconChevron } from "../components/Icons.jsx";
import { SpeciesPhoto } from "../components/Overlays.jsx";
import { ShelterGuide } from "./ShelterScreen.jsx";

function SpeciesList() {
  const [open, setOpen] = useState(null);
  const groups = [
    ["native", "Native: Protect"],
    ["invasive", "Invasive: Log, Don’t Adopt"],
  ];
  return (
    <div className="stack-16">
      {groups.map(([status, label]) => (
        <section key={status} className="stack-8">
          <h2 className="h2">{label}</h2>
          {SPECIES.filter((s) => s.status === status).map((s) => (
            <div key={s.key} className="species">
              <button type="button" className="species__head" aria-expanded={open === s.key} onClick={() => setOpen(open === s.key ? null : s.key)}>
                <div>
                  <p className="list-row__title">{s.common}</p>
                  <p className="muted-12 italic">{s.scientific} · {s.size}</p>
                </div>
                <IconChevron width={16} height={16} className={open === s.key ? "rot-90" : ""} />
              </button>
              {open === s.key && (
                <>
                  <SpeciesPhoto scientific={s.scientific} className="species__photo" />
                  <dl className="species__body">
                    <dt>Looks</dt><dd>{s.look}</dd>
                    <dt>Behaviour</dt><dd>{s.behavior}</dd>
                    <dt>Nest</dt><dd>{s.nest}</dd>
                  </dl>
                </>
              )}
            </div>
          ))}
        </section>
      ))}
    </div>
  );
}

export default function GuideScreen({ back, go, params = {} }) {
  const [section, setSection] = useState(params.section || "shelter");
  return (
    <div className="screen">
      <TopBar
        title="Field Guide"
        onBack={back}
        backLabel="Back to map"
        right={
          <button type="button" className="link-btn" onClick={() => go("intro")}>
            How it works
          </button>
        }
      />
      <div className="pad" style={{ paddingBottom: 12 }}>
        <div className="seg" role="tablist" aria-label="Guide section">
          <button type="button" role="tab" aria-selected={section === "shelter"} className={section === "shelter" ? "is-on" : ""} onClick={() => setSection("shelter")}>
            Shelter
          </button>
          <button type="button" role="tab" aria-selected={section === "species"} className={section === "species" ? "is-on" : ""} onClick={() => setSection("species")}>
            Native vs invasive
          </button>
        </div>
      </div>
      <div className="scroll pad stack-16">{section === "shelter" ? <ShelterGuide /> : <SpeciesList />}</div>
    </div>
  );
}

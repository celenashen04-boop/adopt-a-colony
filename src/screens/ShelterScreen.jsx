import { useEffect, useState } from "react";
import { TopBar } from "../components/Common.jsx";
import { RIDGED, SHELTER_DIAGRAM, SHELTER_FILES, SHELTER_PHOTO } from "../data/shelters.js";

// Exploded diagram with an Assemble button that slides the parts together.
// Shows the static drawing until the animated one has loaded.
function ShelterDiagram() {
  const [svg, setSvg] = useState("");
  const [assembled, setAssembled] = useState(false);
  useEffect(() => {
    let live = true;
    fetch(SHELTER_DIAGRAM.animated)
      .then((r) => (r.ok ? r.text() : ""))
      .then((t) => live && t.startsWith("<svg") && setSvg(t))
      .catch(() => {});
    return () => {
      live = false;
    };
  }, []);
  return (
    <figure className="shelter-diagram">
      {svg ? (
        <div
          className={`asm ${assembled ? "is-assembled" : ""}`}
          role="img"
          aria-label={assembled ? "The Ridged Ant Shelter, assembled." : SHELTER_DIAGRAM.alt}
          // Our own static file from public/shelter, made by scripts/exploded-diagram.py.
          dangerouslySetInnerHTML={{ __html: svg }}
        />
      ) : (
        <img src={SHELTER_DIAGRAM.src} alt={SHELTER_DIAGRAM.alt} />
      )}
      {svg && (
        <button type="button" className="shelter-diagram__toggle" aria-pressed={assembled} onClick={() => setAssembled((a) => !a)}>
          {assembled ? "Show the parts" : "See it assembled"}
        </button>
      )}
    </figure>
  );
}

// The Ridged Ant Shelter: render, parts, exploded diagram, and two ways to get one:
// download the laser-cut files, or ask the team to pack and ship a kit.
// Shown on its own screen and in the Field Guide's Shelter tab.
export function ShelterGuide({ go }) {
  return (
    <div className="stack-16 shelter-guide">
      <img className="shelter-guide__photo" src={SHELTER_PHOTO.src} alt={SHELTER_PHOTO.alt} />

      <div className="stack-6">
        <h2 className="h2 h2--section">{RIDGED.title}</h2>
        <p className="body-13">{RIDGED.summary}</p>
      </div>

      <ol className="parts" aria-label="Parts">
        {RIDGED.pieces.map((p) => (
          <li key={p.num} className="parts__row">
            <span className="parts__num" aria-hidden="true">{p.num}</span>
            <span className="parts__name">
              {p.qty}× {p.name}
            </span>
            <span className="parts__mat">{p.material}</span>
          </li>
        ))}
      </ol>

      <ShelterDiagram />
      <p className="muted-12">Also needed: {RIDGED.fasteners}</p>

      <div className="stack-8">
        <button type="button" className="btn btn--accent" onClick={() => go("kit")}>
          Request a kit by mail
        </button>
        <a className="btn btn--ghost shelter-guide__download" href={SHELTER_FILES.href} download>
          Download laser-cut files (.zip)
        </a>
        <p className="muted-12">{SHELTER_FILES.label}.</p>
      </div>
    </div>
  );
}

export default function ShelterScreen({ back, go }) {
  return (
    <div className="screen">
      <TopBar title="Build a Shelter" onBack={back} />
      <div className="scroll pad" style={{ paddingTop: 4, paddingBottom: 28 }}>
        <ShelterGuide go={go} />
      </div>
    </div>
  );
}

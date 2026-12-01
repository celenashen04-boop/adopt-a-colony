import { SHELTER, SHELTER_RULES } from "../data/shelters.js";
import ShelterArt from "../components/ShelterArt.jsx";
import { TopBar } from "../components/Common.jsx";

// How to build the app's one shelter design.
export function ShelterGuide() {
  const s = SHELTER;
  return (
    <div className="stack-16">
      <ShelterArt kind={s.key} className="shelter-hero" />
      <div className="stack-4">
        <p className="shelter-card__title">{s.title}</p>
        <p className="body-14">{s.summary}</p>
      </div>
      <div className="pair">
        <div className="pair__cell">
          <p className="pair__label pair__label--people">For People</p>
          <p className="body-12">{s.people}</p>
        </div>
        <div className="pair__cell">
          <p className="pair__label pair__label--ants">For Ants</p>
          <p className="body-12">{s.ants}</p>
        </div>
      </div>
      <section className="stack-8">
        <h2 className="h2">You’ll Need</h2>
        <ul className="bullets">
          {s.materials.map((m) => <li key={m}>{m}</li>)}
        </ul>
      </section>
      <section className="stack-8">
        <h2 className="h2">Steps</h2>
        <p className="muted-12">{s.distance}</p>
        <ol className="steps">
          {s.steps.map((st) => <li key={st}>{st}</li>)}
        </ol>
      </section>
      <section className="note">
        <p className="note__title">Always</p>
        <ul className="bullets">
          {SHELTER_RULES.map((r) => <li key={r}>{r}</li>)}
        </ul>
      </section>
    </div>
  );
}

export default function ShelterScreen({ back }) {
  return (
    <div className="screen">
      <TopBar title="How to Build a Shelter" onBack={back} />
      <div className="scroll pad" style={{ paddingTop: 4, paddingBottom: 28 }}>
        <ShelterGuide />
      </div>
    </div>
  );
}

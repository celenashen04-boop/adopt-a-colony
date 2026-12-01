import { useState } from "react";
import ShelterArt from "../components/ShelterArt.jsx";
import { SpeciesPhoto } from "../components/Overlays.jsx";

export const INTRO_SEEN_KEY = "adopt-a-nest/intro-seen";

const NestArt = () => (
  <svg viewBox="0 0 456 270" className="intro__art-svg" role="img" aria-label="A small hole in bare soil with ants walking in and out of it.">
    <rect width="456" height="270" fill="#CDBFA8" />
    <ellipse cx="228" cy="150" rx="70" ry="40" fill="#B9A98F" />
    <ellipse cx="228" cy="150" rx="13" ry="9" fill="#2A2018" />
    {[[150, 120, 20], [175, 175, -30], [300, 128, 160], [285, 190, 210], [330, 160, 180], [120, 200, -60], [205, 112, 70]].map(([x, y, r]) => (
      <g key={`${x}-${y}`} transform={`translate(${x} ${y}) rotate(${r})`} fill="#171615">
        <ellipse cx="-6" cy="0" rx="4" ry="3" />
        <ellipse cx="0" cy="0" rx="2.5" ry="2" />
        <ellipse cx="6" cy="0" rx="5" ry="3.5" />
      </g>
    ))}
    <path d="M228 150 C190 140 160 130 110 110 M228 150 C270 160 310 170 360 168" stroke="#171615" strokeWidth="2" strokeDasharray="1 6" strokeLinecap="round" fill="none" />
  </svg>
);

const SLIDES = [
  {
    art: <SpeciesPhoto scientific="Prenolepis imparis" className="intro__photo" />,
    eyebrow: "Why it matters",
    title: "Berkeley’s native ants are losing ground",
    body: "Invasive Argentine ants spread along watered lawns and paths and push native ants out. Native ants like the winter ant loosen soil, spread wildflower seeds and feed birds and lizards.",
  },
  {
    art: <ShelterArt kind="logs" className="intro__art-svg" />,
    eyebrow: "What you do",
    title: "Adopt a nest and look after it",
    body: "Find a nest and take a photo: the app checks if the ants are native. Adopt it, ring it with a few log rounds so people step around it, and add photos whenever you visit.",
  },
  {
    art: <NestArt />,
    eyebrow: "Where to look",
    title: "Spot a nest",
    body: "Look for a small hole in bare soil with ants going in and out, often under oaks and shrubs or beside paths. Winter ants are busiest on cool days from November to March.",
  },
];

export default function IntroScreen({ back }) {
  const [i, setI] = useState(0);
  const last = i === SLIDES.length - 1;
  const s = SLIDES[i];

  function finish() {
    try {
      localStorage.setItem(INTRO_SEEN_KEY, "1");
    } catch {
      /* private mode: show again next time */
    }
    back();
  }

  return (
    <div className="screen intro" aria-roledescription="introduction">
      <div className="intro__top">
        <p className="eyebrow">Adopt a Nest</p>
        {!last && (
          <button type="button" className="link-btn" onClick={finish}>
            Skip
          </button>
        )}
      </div>
      <div className="intro__art" key={i}>
        {s.art}
      </div>
      <div className="intro__text pad" aria-live="polite">
        <p className="eyebrow eyebrow--sm">{s.eyebrow}</p>
        <h1 className="h1">{s.title}</h1>
        <p className="body-14">{s.body}</p>
      </div>
      <div className="intro__foot pad">
        <div className="intro__dots" aria-label={`Step ${i + 1} of ${SLIDES.length}`}>
          {SLIDES.map((_, d) => (
            <span key={d} className={`intro__dot ${d === i ? "is-on" : ""}`} />
          ))}
        </div>
        <div className="intro__btns">
          {i > 0 && (
            <button type="button" className="btn btn--ghost" onClick={() => setI(i - 1)}>
              Back
            </button>
          )}
          <button type="button" className="btn btn--accent" onClick={() => (last ? finish() : setI(i + 1))}>
            {last ? "Get started" : "Next"}
          </button>
        </div>
      </div>
    </div>
  );
}

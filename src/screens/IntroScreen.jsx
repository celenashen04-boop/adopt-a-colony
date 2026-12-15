import { useState } from "react";
import { SHELTER_PHOTO } from "../data/shelters.js";
import { SpeciesPhoto } from "../components/Overlays.jsx";

export const INTRO_SEEN_KEY = "adopt-a-nest/intro-seen";

// Winter ant nest entrance, iNaturalist observation 158126150 (CC0).
const NestPhoto = () => (
  <figure className="species-photo intro__photo">
    <img
      src="/intro/winter-ant-nest.jpg"
      alt="Winter ants walking beside a small dark hole in bare sandy soil, ringed by crumbs of dug-out soil."
    />
    <figcaption>Neville Park (arachnoto), no rights reserved (CC0) · iNaturalist</figcaption>
  </figure>
);

const SLIDES = [
  {
    art: <SpeciesPhoto scientific="Prenolepis imparis" className="intro__photo" />,
    eyebrow: "Why it matters",
    title: "Native ant nests are easy to destroy",
    body: "People step on nests, and leaf blowers and sprinklers bury and flood them. Invasive Argentine ants push native ants out.",
  },
  {
    art: <img className="intro__render" src={SHELTER_PHOTO.src} alt={SHELTER_PHOTO.alt} />,
    eyebrow: "What you do",
    title: "Look after one nest over time",
    body: "Adopt a native nest and post a photo each week. You get an alert when someone reports a threat to it.",
  },
  {
    art: <NestPhoto />,
    eyebrow: "Where to look",
    title: "Spot a nest",
    body: "Look for a small hole in bare soil with ants going in and out. Check under oaks and beside paths on cool days.",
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

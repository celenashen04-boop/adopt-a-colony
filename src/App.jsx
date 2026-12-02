import { useCallback, useEffect, useRef, useState } from "react";
import MapScreen from "./screens/MapScreen.jsx";
import GuideScreen from "./screens/GuideScreen.jsx";
import MarkScreen from "./screens/MarkScreen.jsx";
import ColonyScreen from "./screens/ColonyScreen.jsx";
import CheckInScreen from "./screens/CheckInScreen.jsx";
import ShelterScreen from "./screens/ShelterScreen.jsx";
import IntroScreen, { INTRO_SEEN_KEY } from "./screens/IntroScreen.jsx";
import { useStore } from "./lib/store.jsx";

// Map is the only root screen; everything else slides in from the right
// on a stack and slides back out when closed.
const STACK = {
  guide: GuideScreen,
  mark: MarkScreen,
  colony: ColonyScreen,
  checkin: CheckInScreen,
  shelter: ShelterScreen,
  intro: IntroScreen,
};

const SLIDE_MS = 260;
let nextKey = 1;

// Fit the fixed 402 x 874 frame into smaller desktop windows by scaling it.
function useFrameScale() {
  const [scale, setScale] = useState(1);
  useEffect(() => {
    const update = () => {
      const s = Math.min(1, (window.innerWidth - 48) / 422, (window.innerHeight - 48) / 894);
      setScale(Math.max(0.3, s));
    };
    update();
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, []);
  return scale;
}

function SyncError() {
  const { error, clearError } = useStore();
  if (!error) return null;
  return (
    <div className="toast" role="alert">
      <p>{error}</p>
      <button type="button" aria-label="Dismiss" onClick={clearError}>
        ×
      </button>
    </div>
  );
}

// True while a text field has focus (on-screen keyboard is up). Bottom
// buttons hide then, so they don't ride up on top of the keyboard.
const TEXT_TYPES = new Set(["text", "search", "email", "tel", "url", "number", "password"]);
function isTextField(el) {
  if (!el) return false;
  if (el.tagName === "TEXTAREA") return true;
  return el.tagName === "INPUT" && TEXT_TYPES.has(el.type || "text");
}
function useTyping() {
  const [typing, setTyping] = useState(false);
  useEffect(() => {
    const onIn = (e) => setTyping(isTextField(e.target));
    const onOut = () => setTimeout(() => setTyping(isTextField(document.activeElement)), 0);
    document.addEventListener("focusin", onIn);
    document.addEventListener("focusout", onOut);
    return () => {
      document.removeEventListener("focusin", onIn);
      document.removeEventListener("focusout", onOut);
    };
  }, []);
  return typing;
}

export default function App() {
  // First launch opens the intro on top of the map.
  const [stack, setStack] = useState(() => {
    let seen = false;
    try {
      seen = localStorage.getItem(INTRO_SEEN_KEY) === "1";
    } catch {
      /* ignore */
    }
    return seen ? [] : [{ screen: "intro", params: {}, k: nextKey++, instant: true }];
  });
  const timers = useRef([]);
  const scale = useFrameScale();
  const typing = useTyping();

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const removeLater = useCallback((keys) => {
    const t = setTimeout(() => setStack((s) => s.filter((x) => !keys.includes(x.k))), SLIDE_MS);
    timers.current.push(t);
  }, []);

  const go = useCallback((screen, params = {}) => {
    setStack((s) => [...s, { screen, params, k: nextKey++ }]);
  }, []);

  const back = useCallback(() => {
    setStack((s) => {
      const live = s.filter((x) => !x.leaving);
      const top = live[live.length - 1];
      if (!top) return s;
      removeLater([top.k]);
      return s.map((x) => (x.k === top.k ? { ...x, leaving: true } : x));
    });
  }, [removeLater]);

  const replace = useCallback((screen, params = {}) => {
    setStack((s) => {
      const live = s.filter((x) => !x.leaving);
      return [...live.slice(0, -1), { screen, params, k: nextKey++, instant: true }];
    });
  }, []);

  const popTo = useCallback(
    (screen) => {
      setStack((s) => {
        const live = s.filter((x) => !x.leaving);
        const i = live.map((x) => x.screen).lastIndexOf(screen);
        if (i < 0) return s;
        const gone = live.slice(i + 1).map((x) => x.k);
        removeLater(gone);
        return s.map((x) => (gone.includes(x.k) ? { ...x, leaving: true } : x));
      });
    },
    [removeLater],
  );

  const covered = stack.some((x) => !x.leaving);

  return (
    <div className="stage" style={{ "--frame-scale": scale }}>
      <div className={`phone ${typing ? "is-typing" : ""}`}>
        <SyncError />
        <div className="root-layer" aria-hidden={covered} inert={covered}>
          <MapScreen go={go} />
        </div>
        {stack.map((entry, i) => {
          const Screen = STACK[entry.screen];
          const isTop = i === stack.length - 1 || stack.slice(i + 1).every((x) => x.leaving);
          return (
            <div
              key={entry.k}
              className={`stack-layer ${entry.leaving ? "is-leaving" : entry.instant ? "" : "is-entering"}`}
              style={{ zIndex: 1000 + i }}
              aria-hidden={!isTop}
              inert={!isTop}
            >
              <Screen params={entry.params} go={go} back={back} replace={replace} popTo={popTo} />
            </div>
          );
        })}
      </div>
    </div>
  );
}

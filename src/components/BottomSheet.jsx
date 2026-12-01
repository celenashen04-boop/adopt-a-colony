import { useEffect, useRef, useState } from "react";

// Draggable sheet over the map with three resting heights: peek, half, full.
// Drag the grab bar or header; tap it to step between peek and half.
// `floating` renders just above the sheet's top edge and moves with it
// (map buttons), and fades out when the sheet is open full height.
export default function BottomSheet({ title, count, floating, children, peek = 168 }) {
  const wrapRef = useRef(null);
  const [areaH, setAreaH] = useState(0);
  const [height, setHeight] = useState(peek);
  const [dragging, setDragging] = useState(false);
  const drag = useRef(null);

  useEffect(() => {
    const el = wrapRef.current?.parentElement;
    if (!el) return;
    const ro = new ResizeObserver(() => setAreaH(el.clientHeight));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const half = Math.round(areaH * 0.5);
  const full = Math.max(half, areaH - 12);
  const snaps = [peek, half, full];
  const level = height >= full - 4 ? "full" : height >= half - 4 ? "half" : "peek";

  function snapTo(h, velocity = 0) {
    const target = h - Math.max(-150, Math.min(150, velocity * 80)); // flick up opens further
    const best = snaps.reduce((a, b) => (Math.abs(b - target) < Math.abs(a - target) ? b : a));
    setHeight(best);
  }

  function onPointerDown(e) {
    if (e.button !== undefined && e.button !== 0) return;
    drag.current = { y: e.clientY, h: height, t: performance.now(), lastY: e.clientY, lastT: performance.now(), moved: false };
    e.currentTarget.setPointerCapture(e.pointerId);
  }
  function onPointerMove(e) {
    const d = drag.current;
    if (!d) return;
    const dy = e.clientY - d.y;
    if (!d.moved && Math.abs(dy) < 4) return;
    d.moved = true;
    setDragging(true);
    d.vy = (e.clientY - d.lastY) / Math.max(1, performance.now() - d.lastT);
    d.lastY = e.clientY;
    d.lastT = performance.now();
    setHeight(Math.min(full, Math.max(peek, d.h - dy)));
  }
  function onPointerUp() {
    const d = drag.current;
    drag.current = null;
    setDragging(false);
    if (!d) return;
    if (!d.moved) {
      setHeight(level === "peek" ? half : peek);
      return;
    }
    snapTo(height, d.vy || 0);
  }
  function onKeyDown(e) {
    const i = snaps.indexOf(snaps.find((s) => Math.abs(s - height) < 6) ?? peek);
    if (e.key === "ArrowUp") setHeight(snaps[Math.min(2, i + 1)]);
    else if (e.key === "ArrowDown") setHeight(snaps[Math.max(0, i - 1)]);
    else return;
    e.preventDefault();
  }

  return (
    <div
      ref={wrapRef}
      className={`sheet ${dragging ? "is-dragging" : ""} sheet--${level}`}
      style={{ height: areaH ? Math.min(height, full) : peek }}
    >
      {floating && <div className="sheet__floating">{floating}</div>}
      <div
        className="sheet__head"
        role="button"
        tabIndex={0}
        aria-expanded={level !== "peek"}
        aria-label={`${title}. ${level === "peek" ? "Tap or drag up to open" : "Tap or drag down to close"}`}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        onKeyDown={onKeyDown}
      >
        <span className="sheet__grab" aria-hidden="true" />
        <div className="sheet__title-row">
          <h2 className="h2 h2--section">{title}</h2>
          {count != null && <span className="sheet__count">{count}</span>}
        </div>
      </div>
      <div className="sheet__body">{children}</div>
    </div>
  );
}

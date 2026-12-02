import { useEffect, useId, useRef, useState } from "react";
import { IconCamera } from "./Icons.jsx";
import { fileToJpeg } from "../lib/image.js";

// Live rear-camera viewfinder. Needs https (or localhost) and camera permission;
// otherwise status becomes "unavailable" and callers show the fallback.
export function useCamera(active) {
  const videoRef = useRef(null);
  const [status, setStatus] = useState("starting");

  useEffect(() => {
    if (!active) return;
    if (!window.isSecureContext || !navigator.mediaDevices?.getUserMedia) {
      setStatus("unavailable");
      return;
    }
    let stream;
    let cancelled = false;
    setStatus("starting");
    navigator.mediaDevices
      .getUserMedia({ video: { facingMode: { ideal: "environment" }, width: { ideal: 1920 } }, audio: false })
      .then((s) => {
        if (cancelled) {
          s.getTracks().forEach((t) => t.stop());
          return;
        }
        stream = s;
        const v = videoRef.current;
        if (v) {
          v.srcObject = s;
          v.play().catch(() => {});
        }
        setStatus("live");
      })
      .catch((e) => setStatus(e?.name === "NotAllowedError" ? "denied" : "unavailable"));
    return () => {
      cancelled = true;
      stream?.getTracks().forEach((t) => t.stop());
    };
  }, [active]);

  function snap(maxSide = 1024, quality = 0.8) {
    const v = videoRef.current;
    if (!v || !v.videoWidth) return null;
    const scale = Math.min(1, maxSide / Math.max(v.videoWidth, v.videoHeight));
    const c = document.createElement("canvas");
    c.width = Math.round(v.videoWidth * scale);
    c.height = Math.round(v.videoHeight * scale);
    c.getContext("2d").drawImage(v, 0, 0, c.width, c.height);
    return c.toDataURL("image/jpeg", quality);
  }

  return { videoRef, status, snap };
}

const STATUS_TEXT = {
  starting: "Starting camera…",
  denied: "Camera is off for this site. Allow it in your browser’s site settings, or choose a photo.",
  unavailable: "Live camera needs the https link. Use the button to take or choose a photo.",
};

// The dark capture box: live camera with a shutter, or a photo once taken.
// - photo: data URL to show instead of the camera (null = show camera)
// - onShot(dataUrl): shutter pressed
// - onFiles(files): picked from the photo library
export function CameraBox({ photo, onShot, onFiles, hint, ghost, caption, height = 220, accept = "image/*", multiple = false, chooseLabel = "Choose photo", busy, children }) {
  const live = !photo;
  const { videoRef, status, snap } = useCamera(live);
  const libraryId = useId();
  const fallbackId = useId();
  const [flash, setFlash] = useState(false);

  function shoot() {
    const shot = snap();
    if (!shot) return;
    setFlash(true);
    setTimeout(() => setFlash(false), 150);
    onShot(shot);
  }
  function pick(e) {
    const files = [...(e.target.files || [])];
    e.target.value = "";
    if (files.length) onFiles(files);
  }

  return (
    <div className="capture" style={{ height }}>
      {photo ? (
        <img className="capture__img" src={photo} alt="Your photo of the nest" />
      ) : (
        <>
          <video ref={videoRef} className={`capture__video ${status === "live" ? "is-live" : ""}`} playsInline muted autoPlay aria-label="Camera view" />
          {ghost && <img className="capture__ghost" src={ghost} alt="" aria-hidden="true" />}
          <div className="capture__ring" aria-hidden="true" />
          {status === "live" ? (
            hint && <p className="capture__hint">{hint}</p>
          ) : (
            <p className="capture__hint">{STATUS_TEXT[status]}</p>
          )}
        </>
      )}
      {flash && <div className="capture__flash" aria-hidden="true" />}
      {caption && <p className="capture__caption">{caption}</p>}
      {children}

      <div className="capture__bar">
        {live && status === "live" && (
          <button type="button" className="shutter" aria-label="Take photo" onClick={shoot} disabled={busy} />
        )}
        {live && (status === "unavailable" || status === "denied") && (
          <>
            <input id={fallbackId} type="file" accept="image/*" capture="environment" className="sr-only" onChange={pick} />
            <label htmlFor={fallbackId} className="capture__btn">
              <IconCamera width={18} height={18} /> Take photo
            </label>
          </>
        )}
        <input id={libraryId} type="file" accept={accept} multiple={multiple} className="sr-only" onChange={pick} />
        <label htmlFor={libraryId} className="capture__btn capture__btn--library">
          {busy ? "Processing…" : chooseLabel}
        </label>
      </div>
    </div>
  );
}

// Single photo (Mark a nest): live camera until a photo is taken or chosen.
export function PhotoCapture({ photo, onPhoto, hint, caption, ghost, height = 220 }) {
  const [busy, setBusy] = useState(false);
  async function fromFiles(files) {
    setBusy(true);
    try {
      onPhoto(await fileToJpeg(files[0]));
    } finally {
      setBusy(false);
    }
  }
  return (
    <CameraBox photo={photo} onShot={onPhoto} onFiles={fromFiles} hint={hint} caption={caption} ghost={ghost} height={height} busy={busy}>
      {photo && (
        <button type="button" className="capture__btn capture__retake" onClick={() => onPhoto(null)}>
          <IconCamera width={18} height={18} /> Retake
        </button>
      )}
    </CameraBox>
  );
}

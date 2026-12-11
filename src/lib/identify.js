import { dataUrlToBase64 } from "./image.js";
import { SPECIES_BY_KEY } from "../data/species.js";

// DEMO MODE: every photo is identified as a winter ant (the most common native
// ant in Berkeley), without calling the AI. Build with VITE_REAL_AI=1 to use
// the real identifier (/api/identify, Claude vision) instead.
const REAL_AI = import.meta.env.VITE_REAL_AI === "1";

const DEMO_RESULT = {
  is_ant: true,
  species_key: "winter_ant",
  common_name: "Winter Ant",
  scientific_name: "Prenolepis imparis",
  status: "native",
  confidence: "high",
  key_features: ["Shiny dark brown body", "Slightly see-through, swollen abdomen", "Small entrance hole in bare soil"],
  next_step: "Looks like a good nest to adopt. A guide can confirm from your photo.",
};

export async function identifyAnt(photo, where) {
  if (!REAL_AI) {
    await new Promise((r) => setTimeout(r, 1200)); // feel like a real check
    return normalize(DEMO_RESULT);
  }
  return identifyWithServer(photo, where);
}

// Send the photo to the server's /api/identify (Claude vision) and get
// back a species call with native / invasive status.
// where = [lat, lng] of the nest pin; the server may use date and place as a season cue.
async function identifyWithServer(photo, where) {
  const d = new Date();
  const date = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  const [lat, lng] = Array.isArray(where) ? where : [];
  try {
    const res = await fetch("/api/identify", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ image: dataUrlToBase64(photo), mediaType: "image/jpeg", date, lat, lng }),
    });
    const body = await res.json().catch(() => ({}));
    if (res.ok) return normalize(body);
    // 404/405: this copy of the app runs without its server (e.g. a static-only host).
    if (res.status === 404 || res.status === 405) return unavailable("no_server");
    return unavailable(body.error || `http_${res.status}`);
  } catch {
    return unavailable("offline");
  }
}

function normalize(r) {
  const sp = SPECIES_BY_KEY[r.species_key];
  return {
    source: "ai",
    isAnt: r.is_ant,
    speciesKey: r.species_key,
    common: r.common_name || sp?.common || "Unknown ant",
    scientific: r.scientific_name || sp?.scientific || "",
    status: r.status,
    confidence: r.confidence,
    features: r.key_features || [],
    nextStep: r.next_step || "",
  };
}

const UNAVAILABLE_COPY = {
  no_api_key: "Photo ID isn’t set up on this server yet (no API key). You can still mark the nest.",
  rate_limited: "Too many photos at once. Wait a moment and try again.",
  offline: "You’re offline. You can still mark the nest and identify it later.",
  no_server: "Photo ID isn’t available on this version of the app yet. You can still mark the nest.",
};

function unavailable(error) {
  return {
    source: "unavailable",
    error,
    isAnt: null,
    speciesKey: "unknown",
    common: "Not identified",
    scientific: "",
    status: "unknown",
    confidence: null,
    features: [],
    nextStep: UNAVAILABLE_COPY[error] || "Identification failed. Try again, or mark the nest without it.",
  };
}

// Shared data through the app's own API server (Railway in production).
// If the server isn't reachable, the app falls back to on-device storage.

const TOKEN_KEY = "adopt-a-nest/device-token";

// Random secret that identifies this browser to the server (no sign-up).
function deviceToken() {
  let t = null;
  try {
    t = localStorage.getItem(TOKEN_KEY);
  } catch {
    /* ignore */
  }
  if (!t) {
    const bytes = crypto.getRandomValues(new Uint8Array(32));
    t = [...bytes].map((b) => b.toString(16).padStart(2, "0")).join("");
    try {
      localStorage.setItem(TOKEN_KEY, t);
    } catch {
      /* ignore */
    }
  }
  return t;
}

async function api(path, { method = "GET", json, body, headers = {} } = {}) {
  const res = await fetch(path, {
    method,
    headers: {
      Authorization: `Bearer ${deviceToken()}`,
      ...(json ? { "Content-Type": "application/json" } : {}),
      ...headers,
    },
    body: json ? JSON.stringify(json) : body,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);
  return data;
}

// A few quick retries cover the API server still starting up in development.
export async function detectShared(tries = 4) {
  for (let i = 0; i < tries; i++) {
    try {
      const res = await fetch("/api/config", { cache: "no-store" });
      if (res.ok) return Boolean((await res.json()).shared);
      if (res.status !== 502 && res.status !== 503 && res.status !== 504) return false;
    } catch {
      /* not reachable yet */
    }
    await new Promise((r) => setTimeout(r, 600));
  }
  return false;
}

export const fetchNests = () => api("/api/nests");

// Refetch whenever anyone changes nests, check-ins or media.
export function subscribe(onChange) {
  let t;
  const es = new EventSource("/api/events");
  es.addEventListener("change", () => {
    clearTimeout(t);
    t = setTimeout(onChange, 250);
  });
  return () => {
    clearTimeout(t);
    es.close();
  };
}

export async function insertEntry(nestId, entry) {
  await api(`/api/nests/${nestId}/entries`, {
    method: "POST",
    json: { id: entry.id, note: entry.note || "", observations: entry.observations || [], count: entry.count ?? null },
  });
  const items = [];
  if (entry.photo) items.push({ type: "image", src: entry.photo });
  for (const m of entry.media || []) items.push(m);
  for (let i = 0; i < items.length; i++) {
    const it = items[i];
    const blob = it.blob || (await (await fetch(it.src)).blob());
    await api(`/api/entries/${entry.id}/media?position=${i}`, {
      method: "POST",
      body: blob,
      headers: { "Content-Type": blob.type || (it.type === "video" ? "video/mp4" : "image/jpeg") },
    });
  }
}

export async function insertNest(nest) {
  await api("/api/nests", {
    method: "POST",
    json: {
      id: nest.id,
      name: nest.name,
      lat: nest.lat,
      lng: nest.lng,
      place: nest.place,
      species: nest.species,
      identification: nest.identification ?? null,
      status: nest.status,
      shelter: Boolean(nest.shelter),
    },
  });
  for (const e of nest.entries || []) await insertEntry(nest.id, e);
}

export async function updateNest(id, patch) {
  const body = {};
  if (patch.status === "adopted" || patch.guardian === "me") body.adopt = true;
  if ("shelter" in patch) body.shelter = Boolean(patch.shelter);
  if (Object.keys(body).length) await api(`/api/nests/${id}`, { method: "PATCH", json: body });
}

export async function insertReport(nestId, report) {
  await api(`/api/nests/${nestId}/reports`, {
    method: "POST",
    json: { id: report.id, kind: report.kind, note: report.note || "" },
  });
}

export async function resolveReport(reportId) {
  await api(`/api/reports/${reportId}`, { method: "PATCH", json: { resolved: true } });
}

// Ask the team to pack and ship a shelter kit. Needs the shared server.
export async function requestKit(request) {
  await api("/api/kit-requests", { method: "POST", json: request });
}

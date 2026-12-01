import { createClient } from "@supabase/supabase-js";

// Shared database (Supabase). Turned on when both env vars are set in .env;
// otherwise the app keeps everything on the device as before.
const URL = import.meta.env.VITE_SUPABASE_URL;
const KEY = import.meta.env.VITE_SUPABASE_ANON_KEY;

export const remoteEnabled = Boolean(URL && KEY);
export const supabase = remoteEnabled ? createClient(URL, KEY) : null;

const BUCKET = "nest-media";
const publicUrl = (path) => supabase.storage.from(BUCKET).getPublicUrl(path).data.publicUrl;

// Each phone gets its own account without a sign-up form (anonymous sign-in).
export async function ensureUser() {
  const { data } = await supabase.auth.getSession();
  if (data.session?.user) return data.session.user.id;
  const { data: signed, error } = await supabase.auth.signInAnonymously();
  if (error) throw error;
  return signed.user.id;
}

function toEntry(e) {
  return {
    id: e.id,
    date: Date.parse(e.created_at),
    photo: null,
    note: e.note || "",
    observations: e.observations || [],
    count: e.count,
    media: (e.entry_media || [])
      .slice()
      .sort((a, b) => a.position - b.position)
      .map((m) => ({ id: m.id, type: m.type, src: publicUrl(m.path) })),
  };
}

function toNest(n, uid) {
  return {
    id: n.id,
    num: n.num,
    name: n.name,
    lat: n.lat,
    lng: n.lng,
    place: n.place,
    species: n.species,
    identification: n.identification,
    status: n.status,
    guardian: n.guardian_id ? (n.guardian_id === uid ? "me" : "other") : null,
    loggedByMe: Boolean(uid && n.created_by === uid),
    shelter: n.shelter,
    createdAt: Date.parse(n.adopted_at || n.created_at),
    entries: (n.entries || []).map(toEntry).sort((a, b) => b.date - a.date),
  };
}

export async function fetchNests(uid) {
  const { data, error } = await supabase
    .from("nests")
    .select("*, entries(*, entry_media(*))")
    .order("num", { ascending: true });
  if (error) throw error;
  return data.map((n) => toNest(n, uid));
}

// Refetch whenever anyone changes nests, check-ins or media.
export function subscribe(onChange) {
  let t;
  const kick = () => {
    clearTimeout(t);
    t = setTimeout(onChange, 300);
  };
  const channel = supabase
    .channel("nest-map")
    .on("postgres_changes", { event: "*", schema: "public", table: "nests" }, kick)
    .on("postgres_changes", { event: "*", schema: "public", table: "entries" }, kick)
    .on("postgres_changes", { event: "*", schema: "public", table: "entry_media" }, kick)
    .subscribe();
  return () => {
    clearTimeout(t);
    supabase.removeChannel(channel);
  };
}

const EXT = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "video/mp4": "mp4", "video/quicktime": "mov", "video/webm": "webm" };

async function uploadItem(uid, entryId, item, i) {
  const blob = item.type === "video" ? item.blob : await (await fetch(item.src)).blob();
  const type = blob.type || (item.type === "video" ? "video/mp4" : "image/jpeg");
  const path = `${uid}/${entryId}/${i}.${EXT[type] || "bin"}`;
  const { error } = await supabase.storage.from(BUCKET).upload(path, blob, { contentType: type, upsert: false });
  if (error) throw error;
  return path;
}

export async function insertEntry(uid, nestId, entry) {
  const { error } = await supabase.from("entries").insert({
    id: entry.id,
    nest_id: nestId,
    author_id: uid,
    note: entry.note || "",
    observations: entry.observations || [],
    count: entry.count ?? null,
  });
  if (error) throw error;

  const items = [];
  if (entry.photo) items.push({ type: "image", src: entry.photo });
  for (const m of entry.media || []) items.push(m);
  const rows = [];
  for (let i = 0; i < items.length; i++) {
    const path = await uploadItem(uid, entry.id, items[i], i);
    rows.push({ entry_id: entry.id, type: items[i].type, path, position: i });
  }
  if (rows.length) {
    const { error: mErr } = await supabase.from("entry_media").insert(rows);
    if (mErr) throw mErr;
  }
}

export async function insertNest(uid, nest) {
  const adopted = nest.status === "adopted";
  const { error } = await supabase.from("nests").insert({
    id: nest.id,
    name: nest.name,
    lat: nest.lat,
    lng: nest.lng,
    place: nest.place,
    species: nest.species,
    identification: nest.identification ?? null,
    status: nest.status,
    guardian_id: adopted ? uid : null,
    created_by: uid,
    shelter: Boolean(nest.shelter),
    adopted_at: adopted ? new Date().toISOString() : null,
  });
  if (error) throw error;
  for (const e of nest.entries || []) await insertEntry(uid, nest.id, e);
}

export async function updateNest(uid, id, patch) {
  const row = {};
  if ("shelter" in patch) row.shelter = Boolean(patch.shelter);
  if (patch.status === "adopted" || patch.guardian === "me") {
    row.status = "adopted";
    row.guardian_id = uid;
    row.adopted_at = new Date().toISOString();
  }
  if ("name" in patch) row.name = patch.name;
  if (!Object.keys(row).length) return;
  const { error } = await supabase.from("nests").update(row).eq("id", id);
  if (error) throw error;
}

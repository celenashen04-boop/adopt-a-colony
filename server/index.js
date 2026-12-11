// Adopt a Nest API + web server.
// - Shared data in Postgres (Railway) or PGlite on disk (local dev)
// - Photos/videos saved to MEDIA_DIR (a Railway volume in production)
// - Live updates over Server-Sent Events
// - Serves the built app from dist/ in production
import express from "express";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { openDb } from "./db.js";
import { createIdentifyHandler } from "./identify.js";

try {
  process.loadEnvFile(); // .env for local dev; Railway injects real env vars
} catch {
  /* no .env */
}

const here = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(here, "..");
const PORT = Number(process.env.PORT || 3001);
const MEDIA_DIR = path.resolve(ROOT, process.env.MEDIA_DIR || ".data/media");
const MAX_MEDIA = 50 * 1024 * 1024;
fs.mkdirSync(MEDIA_DIR, { recursive: true });

const db = await openDb();
const app = express();
app.disable("x-powered-by");

// ---------- Live updates ----------
const clients = new Set();
function broadcast() {
  for (const res of clients) res.write("event: change\ndata: {}\n\n");
}
app.get("/api/events", (req, res) => {
  res.set({ "Content-Type": "text/event-stream", "Cache-Control": "no-cache", Connection: "keep-alive" });
  res.flushHeaders();
  res.write("retry: 3000\n\n");
  clients.add(res);
  const ping = setInterval(() => res.write(": ping\n\n"), 25000);
  req.on("close", () => {
    clearInterval(ping);
    clients.delete(res);
  });
});

// ---------- AI identification (reads its own body) ----------
app.use(createIdentifyHandler({ apiKey: process.env.ANTHROPIC_API_KEY }));

// ---------- Device identity ----------
// Each browser makes a random secret once and sends it as a bearer token.
// We store only its SHA-256 hash; the first request registers the device.
const hash = (t) => crypto.createHash("sha256").update(t).digest("hex");
async function identify(req) {
  const m = /^Bearer ([A-Za-z0-9_-]{32,128})$/.exec(req.get("authorization") || "");
  if (!m) return null;
  const h = hash(m[1]);
  const rows = await db.query(
    "insert into users (token_hash) values ($1) on conflict (token_hash) do update set token_hash = excluded.token_hash returning id",
    [h],
  );
  return rows[0].id;
}
const wrap = (fn) => (req, res, next) => fn(req, res).catch(next);
async function requireUser(req, res) {
  const uid = await identify(req);
  if (!uid) res.status(401).json({ error: "no_device_token" });
  return uid;
}

// ---------- Validation helpers ----------
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const str = (v, max) => (typeof v === "string" && v.trim().length <= max ? v.trim() : null);
const COUNTS = new Set(["0", "1-5", "6-20", "20+"]);
const OBS = new Set(["active", "entrance_open", "wet", "disturbed", "invaders"]);
const THREATS = new Set(["trampled", "flooded", "buried", "construction", "pesticide", "other"]);
const bad = (res, error) => res.status(400).json({ error });

app.get("/api/config", (req, res) => res.json({ shared: true }));

// ---------- Read ----------
app.get(
  "/api/nests",
  wrap(async (req, res) => {
    const uid = await identify(req);
    const nests = await db.query("select * from nests order by num asc");
    const entries = await db.query("select * from entries order by created_at desc");
    const media = await db.query("select * from entry_media order by position asc");
    const reports = await db.query("select * from reports where resolved_at is null order by created_at desc");
    const reportsBy = new Map();
    for (const r of reports) {
      if (!reportsBy.has(r.nest_id)) reportsBy.set(r.nest_id, []);
      reportsBy.get(r.nest_id).push({
        id: r.id,
        kind: r.kind,
        note: r.note,
        date: new Date(r.created_at).getTime(),
        mine: Boolean(uid && r.author_id === uid),
      });
    }
    const mediaBy = new Map();
    for (const m of media) {
      if (!mediaBy.has(m.entry_id)) mediaBy.set(m.entry_id, []);
      mediaBy.get(m.entry_id).push({ id: m.id, type: m.type, src: `/media/${m.file}` });
    }
    const entriesBy = new Map();
    for (const e of entries) {
      if (!entriesBy.has(e.nest_id)) entriesBy.set(e.nest_id, []);
      entriesBy.get(e.nest_id).push({
        id: e.id,
        date: new Date(e.created_at).getTime(),
        photo: null,
        note: e.note,
        observations: e.observations || [],
        count: e.count,
        media: mediaBy.get(e.id) || [],
      });
    }
    res.json(
      nests.map((n) => ({
        id: n.id,
        num: Number(n.num),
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
        createdAt: new Date(n.adopted_at || n.created_at).getTime(),
        entries: entriesBy.get(n.id) || [],
        reports: reportsBy.get(n.id) || [],
      })),
    );
  }),
);

// ---------- Write ----------
app.post(
  "/api/nests",
  express.json({ limit: "64kb" }),
  wrap(async (req, res) => {
    const uid = await requireUser(req, res);
    if (!uid) return;
    const b = req.body || {};
    const name = str(b.name, 60);
    const place = b.place == null ? null : str(b.place, 80);
    const species = b.species == null ? null : str(b.species, 40);
    if (!UUID.test(b.id || "")) return bad(res, "bad_id");
    if (!name) return bad(res, "bad_name");
    if (!Number.isFinite(b.lat) || Math.abs(b.lat) > 90 || !Number.isFinite(b.lng) || Math.abs(b.lng) > 180) return bad(res, "bad_location");
    if (!["adopted", "unadopted", "invasive"].includes(b.status)) return bad(res, "bad_status");
    const adopted = b.status === "adopted";
    const rows = await db.query(
      `insert into nests (id, name, lat, lng, place, species, identification, status, guardian_id, created_by, shelter, adopted_at)
       values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
       on conflict (id) do nothing returning num`,
      [b.id, name, b.lat, b.lng, place, species, b.identification ? JSON.stringify(b.identification) : null, b.status,
        adopted ? uid : null, uid, adopted && Boolean(b.shelter), adopted ? new Date() : null],
    );
    if (!rows.length) return res.status(409).json({ error: "exists" });
    broadcast();
    res.status(201).json({ num: Number(rows[0].num) });
  }),
);

app.patch(
  "/api/nests/:id",
  express.json({ limit: "4kb" }),
  wrap(async (req, res) => {
    const uid = await requireUser(req, res);
    if (!uid) return;
    const [n] = await db.query("select * from nests where id = $1", [req.params.id]);
    if (!n) return res.status(404).json({ error: "not_found" });
    const b = req.body || {};
    if (b.adopt) {
      if (n.guardian_id || n.status !== "unadopted") return res.status(409).json({ error: "already_adopted" });
      await db.query("update nests set status = 'adopted', guardian_id = $2, adopted_at = now() where id = $1", [n.id, uid]);
    } else if (n.guardian_id !== uid) {
      return res.status(403).json({ error: "not_guardian" });
    }
    if (typeof b.shelter === "boolean") await db.query("update nests set shelter = $2 where id = $1", [n.id, b.shelter]);
    broadcast();
    res.json({ ok: true });
  }),
);

app.post(
  "/api/nests/:id/entries",
  express.json({ limit: "16kb" }),
  wrap(async (req, res) => {
    const uid = await requireUser(req, res);
    if (!uid) return;
    const [n] = await db.query("select guardian_id, created_by from nests where id = $1", [req.params.id]);
    if (!n) return res.status(404).json({ error: "not_found" });
    if (n.guardian_id !== uid && n.created_by !== uid) return res.status(403).json({ error: "not_guardian" });
    const b = req.body || {};
    if (!UUID.test(b.id || "")) return bad(res, "bad_id");
    const note = str(b.note ?? "", 2000);
    if (note === null) return bad(res, "bad_note");
    const observations = Array.isArray(b.observations) ? b.observations.filter((o) => OBS.has(o)) : [];
    const count = COUNTS.has(b.count) ? b.count : null;
    const rows = await db.query(
      "insert into entries (id, nest_id, author_id, note, observations, count) values ($1, $2, $3, $4, $5, $6) on conflict (id) do nothing returning id",
      [b.id, req.params.id, uid, note, JSON.stringify(observations), count],
    );
    if (!rows.length) return res.status(409).json({ error: "exists" });
    broadcast();
    res.status(201).json({ ok: true });
  }),
);

// Anyone can report a threat to a native nest; it shows as "at risk" until fixed.
app.post(
  "/api/nests/:id/reports",
  express.json({ limit: "4kb" }),
  wrap(async (req, res) => {
    const uid = await requireUser(req, res);
    if (!uid) return;
    const [n] = await db.query("select status from nests where id = $1", [req.params.id]);
    if (!n) return res.status(404).json({ error: "not_found" });
    if (n.status === "invasive") return bad(res, "invasive");
    const b = req.body || {};
    if (!UUID.test(b.id || "")) return bad(res, "bad_id");
    if (!THREATS.has(b.kind)) return bad(res, "bad_kind");
    const note = str(b.note ?? "", 500);
    if (note === null) return bad(res, "bad_note");
    const dup = await db.query(
      "select 1 from reports where nest_id = $1 and author_id = $2 and kind = $3 and resolved_at is null",
      [req.params.id, uid, b.kind],
    );
    if (dup.length) return res.status(409).json({ error: "already_reported" });
    const rows = await db.query(
      "insert into reports (id, nest_id, author_id, kind, note) values ($1, $2, $3, $4, $5) on conflict (id) do nothing returning id",
      [b.id, req.params.id, uid, b.kind, note],
    );
    if (!rows.length) return res.status(409).json({ error: "exists" });
    broadcast();
    res.status(201).json({ ok: true });
  }),
);

// The nest's guardian, or whoever reported it, marks a threat as fixed.
app.patch(
  "/api/reports/:id",
  express.json({ limit: "1kb" }),
  wrap(async (req, res) => {
    const uid = await requireUser(req, res);
    if (!uid) return;
    if (!UUID.test(req.params.id)) return bad(res, "bad_id");
    const [r] = await db.query(
      "select r.author_id, n.guardian_id from reports r join nests n on n.id = r.nest_id where r.id = $1",
      [req.params.id],
    );
    if (!r) return res.status(404).json({ error: "not_found" });
    if (r.guardian_id !== uid && r.author_id !== uid) return res.status(403).json({ error: "not_allowed" });
    if (req.body?.resolved !== true) return bad(res, "bad_body");
    await db.query("update reports set resolved_at = now() where id = $1 and resolved_at is null", [req.params.id]);
    broadcast();
    res.json({ ok: true });
  }),
);

// ---------- Shelter kit requests ----------
// Anyone can ask for a laser-cut kit to be shipped. Addresses are only readable
// by the team, with the ADMIN_TOKEN set on the server.
const EMAIL = /^[^\s@]{1,64}@[^\s@]{1,190}\.[^\s@]{2,}$/;
const ZIP = /^\d{5}(-\d{4})?$/;
app.post(
  "/api/kit-requests",
  express.json({ limit: "4kb" }),
  wrap(async (req, res) => {
    const uid = await requireUser(req, res);
    if (!uid) return;
    const b = req.body || {};
    if (!UUID.test(b.id || "")) return bad(res, "bad_id");
    const name = str(b.name, 80);
    const address1 = str(b.address1, 120);
    const address2 = b.address2 ? str(b.address2, 120) : null;
    const city = str(b.city, 60);
    const state = str(b.state, 40);
    const zip = str(b.zip, 10);
    const email = b.email ? str(b.email, 254) : null;
    const note = str(b.note ?? "", 500);
    if (!name) return bad(res, "bad_name");
    if (!address1 || (b.address2 && address2 === null)) return bad(res, "bad_address");
    if (!city) return bad(res, "bad_city");
    if (!state) return bad(res, "bad_state");
    if (!zip || !ZIP.test(zip)) return bad(res, "bad_zip");
    if (b.email && (!email || !EMAIL.test(email))) return bad(res, "bad_email");
    if (note === null) return bad(res, "bad_note");
    const open = await db.query("select count(*)::int as n from kit_requests where device_id = $1 and status = 'new'", [uid]);
    if (open[0].n >= 3) return res.status(429).json({ error: "too_many_requests" });
    const rows = await db.query(
      `insert into kit_requests (id, device_id, name, email, address1, address2, city, state, zip, note)
       values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10) on conflict (id) do nothing returning id`,
      [b.id, uid, name, email, address1, address2, city, state, zip, note],
    );
    if (!rows.length) return res.status(409).json({ error: "exists" });
    res.status(201).json({ ok: true });
  }),
);

// Team-only list of kit requests: send the X-Admin-Token header. Off unless
// ADMIN_TOKEN is set (at least 24 characters).
function isAdmin(req) {
  const want = process.env.ADMIN_TOKEN || "";
  const got = req.get("x-admin-token") || "";
  if (want.length < 24 || got.length !== want.length) return false;
  return crypto.timingSafeEqual(Buffer.from(got), Buffer.from(want));
}
app.get(
  "/api/kit-requests",
  wrap(async (req, res) => {
    if (!isAdmin(req)) return res.status(404).json({ error: "not_found" });
    const rows = await db.query(
      "select id, name, email, address1, address2, city, state, zip, note, status, created_at from kit_requests order by created_at desc",
    );
    res.set("Cache-Control", "no-store").json(rows);
  }),
);
app.patch(
  "/api/kit-requests/:id",
  express.json({ limit: "1kb" }),
  wrap(async (req, res) => {
    if (!isAdmin(req)) return res.status(404).json({ error: "not_found" });
    if (!UUID.test(req.params.id)) return bad(res, "bad_id");
    const status = req.body?.status;
    if (!["new", "packed", "shipped", "cancelled"].includes(status)) return bad(res, "bad_status");
    const rows = await db.query("update kit_requests set status = $2 where id = $1 returning id", [req.params.id, status]);
    if (!rows.length) return res.status(404).json({ error: "not_found" });
    res.json({ ok: true });
  }),
);

const EXT = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "video/mp4": "mp4", "video/quicktime": "mov", "video/webm": "webm" };
app.post(
  "/api/entries/:id/media",
  express.raw({ type: () => true, limit: MAX_MEDIA }),
  wrap(async (req, res) => {
    const uid = await requireUser(req, res);
    if (!uid) return;
    const [e] = await db.query("select author_id from entries where id = $1", [req.params.id]);
    if (!e) return res.status(404).json({ error: "not_found" });
    if (e.author_id !== uid) return res.status(403).json({ error: "not_author" });
    const ct = (req.get("content-type") || "").split(";")[0].trim();
    const ext = EXT[ct];
    if (!ext) return bad(res, "unsupported_type");
    if (!Buffer.isBuffer(req.body) || !req.body.length) return bad(res, "empty");
    const type = ct.startsWith("video/") ? "video" : "image";
    const position = Math.max(0, Math.min(99, Number.parseInt(req.query.position, 10) || 0));
    const file = `${crypto.randomUUID()}.${ext}`;
    await fs.promises.writeFile(path.join(MEDIA_DIR, file), req.body);
    await db.query("insert into entry_media (entry_id, type, file, position) values ($1, $2, $3, $4)", [req.params.id, type, file, position]);
    broadcast();
    res.status(201).json({ src: `/media/${file}` });
  }),
);

app.use("/media", express.static(MEDIA_DIR, { maxAge: "30d", immutable: true, fallthrough: false }));

// ---------- Web app (production build) ----------
const DIST = path.join(ROOT, "dist");
if (fs.existsSync(DIST)) {
  app.use(express.static(DIST, { index: false, maxAge: "1h" }));
  app.get(/^\/(?!api\/|media\/).*/, (req, res) => res.sendFile(path.join(DIST, "index.html")));
}

app.use((err, req, res, next) => {
  if (err?.type === "entity.too.large") return res.status(413).json({ error: "too_large" });
  console.error("[api]", err);
  res.status(500).json({ error: "server_error" });
});

app.listen(PORT, () => console.log(`[api] listening on :${PORT} · db ${db.kind} · media ${MEDIA_DIR}`));

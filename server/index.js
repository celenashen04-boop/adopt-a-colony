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

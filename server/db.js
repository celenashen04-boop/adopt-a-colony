// Postgres on Railway (DATABASE_URL), or an embedded Postgres (PGlite) on disk
// for local development when no DATABASE_URL is set. Same SQL for both.
import pg from "pg";

const SCHEMA = `
create table if not exists users (
  id          uuid primary key default gen_random_uuid(),
  token_hash  text unique not null,
  created_at  timestamptz not null default now()
);

create table if not exists nests (
  id              uuid primary key,
  num             bigint generated always as identity,
  name            text not null,
  lat             double precision not null,
  lng             double precision not null,
  place           text,
  species         text,
  identification  jsonb,
  status          text not null check (status in ('adopted', 'unadopted', 'invasive')),
  guardian_id     uuid references users (id) on delete set null,
  created_by      uuid references users (id) on delete set null,
  shelter         boolean not null default false,
  adopted_at      timestamptz,
  created_at      timestamptz not null default now()
);

create table if not exists entries (
  id            uuid primary key,
  nest_id       uuid not null references nests (id) on delete cascade,
  author_id     uuid references users (id) on delete set null,
  note          text not null default '',
  observations  jsonb not null default '[]',
  count         text,
  created_at    timestamptz not null default now()
);
create index if not exists entries_nest_idx on entries (nest_id, created_at desc);

create table if not exists entry_media (
  id        uuid primary key default gen_random_uuid(),
  entry_id  uuid not null references entries (id) on delete cascade,
  type      text not null check (type in ('image', 'video')),
  file      text not null,
  position  int not null default 0
);
create index if not exists entry_media_entry_idx on entry_media (entry_id, position);

-- Threats anyone can report on a native nest. Open until the guardian
-- (or the person who reported it) marks it fixed.
create table if not exists reports (
  id           uuid primary key,
  nest_id      uuid not null references nests (id) on delete cascade,
  author_id    uuid references users (id) on delete set null,
  kind         text not null check (kind in ('trampled', 'flooded', 'buried', 'construction', 'pesticide', 'other')),
  note         text not null default '',
  created_at   timestamptz not null default now(),
  resolved_at  timestamptz
);
create index if not exists reports_nest_idx on reports (nest_id, created_at desc);

-- Requests for a packed Ridged Ant Shelter kit, shipped by the team.
create table if not exists kit_requests (
  id          uuid primary key,
  device_id   uuid references users (id) on delete set null,
  name        text not null,
  email       text,
  address1    text not null,
  address2    text,
  city        text not null,
  state       text not null,
  zip         text not null,
  note        text not null default '',
  status      text not null default 'new' check (status in ('new', 'packed', 'shipped', 'cancelled')),
  created_at  timestamptz not null default now()
);
`;

export async function openDb() {
  let db;
  if (process.env.DATABASE_URL) {
    const ssl = process.env.PGSSL === "1" ? { rejectUnauthorized: false } : undefined;
    const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL, ssl, max: 10 });
    db = {
      kind: "postgres",
      query: async (text, params) => (await pool.query(text, params)).rows,
      exec: (sql) => pool.query(sql),
    };
  } else {
    const { PGlite } = await import("@electric-sql/pglite");
    const dir = process.env.LOCAL_DB_DIR || ".data/pglite";
    const lite = new PGlite(dir);
    db = {
      kind: `pglite (${dir})`,
      query: async (text, params) => (await lite.query(text, params)).rows,
      exec: (sql) => lite.exec(sql),
    };
  }
  await db.exec(SCHEMA);
  return db;
}

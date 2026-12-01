-- Adopt a Nest: shared database for nests, check-ins and their photos/videos.
-- Run once in the Supabase dashboard: SQL Editor -> New query -> paste -> Run.
-- Safe to re-run: it drops and recreates the policies it owns.

-- ---------- Tables ----------

create table if not exists public.nests (
  id              uuid primary key default gen_random_uuid(),
  num             bigint generated always as identity,
  name            text not null check (char_length(name) between 1 and 60),
  lat             double precision not null check (lat between -90 and 90),
  lng             double precision not null check (lng between -180 and 180),
  place           text check (char_length(place) <= 80),
  species         text,                    -- key from src/data/species.js, or null
  identification  jsonb,                   -- the AI result shown on the nest page
  status          text not null check (status in ('adopted', 'unadopted', 'invasive')),
  guardian_id     uuid references auth.users (id) on delete set null,
  created_by      uuid references auth.users (id) on delete set null default auth.uid(),
  shelter         boolean not null default false,
  adopted_at      timestamptz,
  created_at      timestamptz not null default now()
);

create table if not exists public.entries (
  id            uuid primary key default gen_random_uuid(),
  nest_id       uuid not null references public.nests (id) on delete cascade,
  author_id     uuid references auth.users (id) on delete set null default auth.uid(),
  note          text not null default '' check (char_length(note) <= 2000),
  observations  text[] not null default '{}',
  count         text,
  created_at    timestamptz not null default now()
);
create index if not exists entries_nest_id_idx on public.entries (nest_id, created_at desc);

create table if not exists public.entry_media (
  id        uuid primary key default gen_random_uuid(),
  entry_id  uuid not null references public.entries (id) on delete cascade,
  type      text not null check (type in ('image', 'video')),
  path      text not null,                 -- object path in the nest-media bucket
  position  int not null default 0
);
create index if not exists entry_media_entry_id_idx on public.entry_media (entry_id, position);

-- ---------- Row level security ----------
-- Everyone can read. Signing in (anonymously is fine) is needed to write.

alter table public.nests enable row level security;
alter table public.entries enable row level security;
alter table public.entry_media enable row level security;

drop policy if exists "nests are public" on public.nests;
create policy "nests are public" on public.nests for select using (true);

drop policy if exists "signed-in users add nests" on public.nests;
create policy "signed-in users add nests" on public.nests for insert to authenticated
  with check (
    created_by = auth.uid()
    and (guardian_id is null or guardian_id = auth.uid())
    and (status <> 'adopted' or guardian_id = auth.uid())
  );

-- The guardian edits their nest; anyone signed in can adopt a nest nobody has adopted.
drop policy if exists "guardians edit, anyone adopts unclaimed" on public.nests;
create policy "guardians edit, anyone adopts unclaimed" on public.nests for update to authenticated
  using (guardian_id = auth.uid() or (guardian_id is null and status = 'unadopted'))
  with check (guardian_id = auth.uid() and status = 'adopted');

drop policy if exists "entries are public" on public.entries;
create policy "entries are public" on public.entries for select using (true);

-- Check-ins: by the nest's guardian, or the first photo by whoever logged the nest.
drop policy if exists "guardian or finder adds entries" on public.entries;
create policy "guardian or finder adds entries" on public.entries for insert to authenticated
  with check (
    author_id = auth.uid()
    and exists (
      select 1 from public.nests n
      where n.id = nest_id and (n.guardian_id = auth.uid() or n.created_by = auth.uid())
    )
  );

drop policy if exists "media is public" on public.entry_media;
create policy "media is public" on public.entry_media for select using (true);

drop policy if exists "authors add media" on public.entry_media;
create policy "authors add media" on public.entry_media for insert to authenticated
  with check (exists (select 1 from public.entries e where e.id = entry_id and e.author_id = auth.uid()));

-- ---------- Storage for photos and videos ----------
-- Public bucket: files are readable by URL. Uploads go to a folder named after the user id.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('nest-media', 'nest-media', true, 52428800, array['image/jpeg', 'image/png', 'image/webp', 'video/mp4', 'video/quicktime', 'video/webm'])
on conflict (id) do update
  set public = true, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "nest media is public" on storage.objects;
create policy "nest media is public" on storage.objects for select
  using (bucket_id = 'nest-media');

drop policy if exists "users upload to own folder" on storage.objects;
create policy "users upload to own folder" on storage.objects for insert to authenticated
  with check (bucket_id = 'nest-media' and (storage.foldername(name))[1] = auth.uid()::text);

-- ---------- Live updates ----------
-- Lets every open map refresh when someone adds a nest or check-in.

do $$
begin
  begin
    alter publication supabase_realtime add table public.nests, public.entries, public.entry_media;
  exception when duplicate_object then null;
  end;
end $$;

# Adopt-a-Colony · Berkeley

A React mobile web app for finding, adopting and monitoring native ant nests in Berkeley. It builds on the four app screens from the *Native Ant Civic Services — v2* canvas (map, mark a nest, colony profile, photo check-in) and its four shelter ideas.

## Run

```bash
npm install
npm run dev
```

Open the printed URL. On a desktop the app sits in a fixed 402 × 874 phone frame (scaled down only if the window is too small); on a phone (or any viewport under 520 px wide) it fills the screen. Open the Network URL on your phone (same Wi-Fi) to use the real camera and GPS.

## AI species identification

Photos are sent to Claude (`claude-opus-5-5`) through a small endpoint in the Vite dev/preview server (`server/identify.js`), so the API key never reaches the browser.

```bash
cp .env.example .env   # then set ANTHROPIC_API_KEY
```

Without a key, the photo step says identification isn't set up, and you can still mark the nest.

## Shared map (Supabase)

Without Supabase, every nest and photo is saved only on the phone that made it. With it, everyone sees the same map, and new nests and check-ins appear on other phones live.

1. Create a free project at [supabase.com](https://supabase.com).
2. In the dashboard open **SQL Editor**, paste `supabase/schema.sql`, and run it. Optionally run `supabase/seed.sql` for a few sample nests.
3. Open **Authentication → Sign In / Providers** and turn on **Allow anonymous sign-ins**. Each phone then gets its own account without a sign-up form.
4. Open **Project Settings → API** and copy the **Project URL** and **anon public** key into `.env` as `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`.
5. Restart `npm run dev`.

What's stored: nests (name, location, species, status, shelter), check-ins (note, observations), and their photos/videos in a public `nest-media` bucket (50 MB per file). Anyone can view; only a nest's guardian can post check-ins or edit it; anyone signed in can adopt an unclaimed nest. The anon key is safe in the browser because these rules are enforced in the database. Data saved in local mode is not copied over.

Note: anonymous accounts live in the browser. Clearing site data or switching phones starts a new account, and the old nests stay on the map without a guardian you can act as.

## What's in it

The map is the only root screen; everything else slides in from the right.

- **Map**: OpenStreetMap of Berkeley with pins for your colonies, ones adopted by others, nests needing a guardian, and invasive sightings. Tap a pin to open that nest's profile and log. Field guide button top right.
- **My colonies**: scroll down below the map; check-in due dates (weekly).
- **Mark a nest**: 1) photo, identified automatically by AI as native or invasive; 2) drag-to-place location; 3) adopt it or log it for others. Invasive finds are logged as sightings, not adopted.
- **Colony profile**: status tags from the latest check-in, expandable photo diary, chosen shelter, species notes.
- **Check-in**: photo with last week's photo ghosted behind for alignment, observations, ant count, note. Wet ground or disturbance flags the entry.
- **Field guide**: four shelter builds with materials and steps, plus native vs invasive ants of Berkeley.

## Notes

- Without Supabase, data (including photos) is stored on the device in IndexedDB and other people's nests are sample data.
- Map tiles come from tile.openstreetmap.org, which suits development and demos; use a tile provider with a key for real traffic.

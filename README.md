# Adopt-a-Colony · Berkeley

A React mobile web app for finding, adopting and monitoring native ant nests in Berkeley. It builds on the four app screens from the *Native Ant Civic Services — v2* canvas (map, mark a nest, colony profile, photo check-in) and its four shelter ideas.

## Run locally

```bash
npm install
npm run dev
```

This starts the API server (port 3001) and the web app (http://localhost:5188) together. Locally the server keeps its database and uploaded photos in `.data/` (an embedded Postgres), so no database setup is needed. Every browser that opens the app shares the same map, and new nests and check-ins appear live.

On a desktop the app sits in a fixed 402 × 874 phone frame (scaled down only if the window is too small); on a phone (or any viewport under 520 px wide) it fills the screen.

## AI species identification

Photos are sent to Claude (`claude-opus-5-5`) by the server (`server/identify.js`), so the API key never reaches the browser. Put `ANTHROPIC_API_KEY` in `.env` locally, or in the Railway service's variables.

## Deploy on Railway

One Railway service runs `server/index.js`, which serves the app, the API, uploaded media and live updates.

1. In Railway, create a project → **Deploy from GitHub repo** → pick this repo. `railway.json` sets the build (`npm run build`) and start (`npm start`) commands.
2. In the project, **+ New → Database → PostgreSQL**.
3. On the app service → **Variables**, add:
   - `DATABASE_URL` = `${{Postgres.DATABASE_URL}}`
   - `MEDIA_DIR` = `/data/media`
   - `ANTHROPIC_API_KEY` = your key
   - `ADMIN_TOKEN` = a long random string (24+ characters), to read shelter kit requests
4. On the app service → **Settings → Volumes**, add a volume mounted at `/data` (keeps photos/videos across deploys).
5. **Settings → Networking → Generate Domain** to get a public https address. Location and camera work on phones over https.

Tables are created automatically on first start.

## Shelter kit requests

The Field Guide's Shelter tab lets people download the laser-cut files or ask the team to mail them a packed kit. Requests (name, shipping address, optional email and note) are stored in the `kit_requests` table and are not readable through the public API. To see them, send your `ADMIN_TOKEN`:

```bash
curl -H "X-Admin-Token: $ADMIN_TOKEN" https://<your-domain>/api/kit-requests
```

Mark one as packed, shipped or cancelled:

```bash
curl -X PATCH -H "X-Admin-Token: $ADMIN_TOKEN" -H "Content-Type: application/json" -d '{"status":"shipped"}' https://<your-domain>/api/kit-requests/<id>
```

Without `ADMIN_TOKEN` set, those endpoints answer 404. The exploded diagram in `public/shelter/` is generated from the laser files by `python3 scripts/exploded-diagram.py`.

## How sharing works

- Each browser makes a random device key on first launch and sends it with every request; the server stores only its hash. No sign-up.
- Anyone can view all nests. Only a nest's guardian (or the person who logged it) can post check-ins; only the guardian can mark the shelter; anyone can adopt a nest nobody has adopted.
- Photos and videos are stored on the server (50 MB per file) and served from `/media/…`.
- Clearing site data or switching phones gives a new device key, so the old nests can no longer be edited from that browser.
- If the server can't be reached, the app falls back to saving on the device only.

## What's in it

The map is the only root screen; everything else slides in from the right.

- **Map**: OpenStreetMap of Berkeley with pins for your colonies, ones adopted by others, nests needing a guardian, and invasive sightings. Tap a pin to open that nest's profile and log. Field guide button top right.
- **My colonies**: scroll down below the map; check-in due dates (weekly).
- **Mark a nest**: 1) photo, identified automatically by AI as native or invasive; 2) drag-to-place location; 3) adopt it or log it for others. Invasive finds are logged as sightings, not adopted.
- **Colony profile**: status tags from the latest check-in, expandable photo diary, chosen shelter, species notes.
- **Check-in**: photo with last week's photo ghosted behind for alignment, observations, ant count, note. Wet ground or disturbance flags the entry.
- **Field guide**: four shelter builds with materials and steps, plus native vs invasive ants of Berkeley.

## Notes

- Map tiles come from tile.openstreetmap.org, which suits development and demos; use a tile provider with a key for real traffic.

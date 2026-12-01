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

## What's in it

The map is the only root screen; everything else slides in from the right.

- **Map**: OpenStreetMap of Berkeley with pins for your colonies, ones adopted by others, nests needing a guardian, and invasive sightings. Tap a pin to open that nest's profile and log. Field guide button top right.
- **My colonies**: scroll down below the map; check-in due dates (weekly).
- **Mark a nest**: 1) photo, identified automatically by AI as native or invasive; 2) drag-to-place location; 3) adopt it or log it for others. Invasive finds are logged as sightings, not adopted.
- **Colony profile**: status tags from the latest check-in, expandable photo diary, chosen shelter, species notes.
- **Check-in**: photo with last week's photo ghosted behind for alignment, observations, ant count, note. Wet ground or disturbance flags the entry.
- **Field guide**: four shelter builds with materials and steps, plus native vs invasive ants of Berkeley.

## Notes

- Data (including photos) is stored on the device in IndexedDB. There is no backend or shared map yet, so other people's colonies are sample data, and "flagged for grounds staff" is recorded in the log but not sent anywhere.
- Map tiles come from tile.openstreetmap.org, which suits development and demos; use a tile provider with a key for real traffic.

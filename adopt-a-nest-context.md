# Adopt a Nest — Project Context

A mobile web app that helps people in Berkeley, California find, protect and monitor **native ant nests**. The code repo is named *Adopt-a-Colony*. The app is branded **Adopt a Nest**.

## The problem

- Invasive **Argentine ants** (*Linepithema humile*) spread along watered lawns and paths and push out Berkeley's native ants.
- Native species like the **winter ant** (*Prenolepis imparis*) loosen soil, spread wildflower seeds, and feed birds and lizards.
- Most people can't tell native ants from invasive ones, and there's no simple way for the public to help.

## The idea

Anyone on campus or around Berkeley can:

1. **Find** native nests on one shared, live map.
2. **Check** whether ants are native or invasive by snapping a photo. AI identifies the species.
3. **Adopt** a native nest and become its guardian.
4. **Track** it over time with a photo diary of weekly check-ins.

### Design principle: help without harm ("Look, don't touch")

- **Photos, not hands.** Check-ins are photos and notes only. Nobody digs, feeds or moves a nest.
- **Shelter beside, never over.** Guardians place a loose ring of log rounds on the surface about 70 cm from the entrance, on the side people walk. Feet go around it, ants walk through the gaps, and the entrance stays open.
- **Invasives logged, not poisoned.** Argentine ant sightings go on the map to track the spread. No pesticides, because they would also kill nearby native colonies.

## App screens and features

The map is the only root screen. Everything else slides in from the right.

| Screen | What it does |
|---|---|
| **Intro** | First-launch walkthrough: why native ants matter, what you do, shelter idea. |
| **Map** | OpenStreetMap of Berkeley. Pins are colour-coded: your nests, nests adopted by others, nests needing a guardian, invasive sightings. Filter and a field-guide button. |
| **My Nests** | Bottom sheet below the map listing your nests and weekly check-in due dates. |
| **Mark a New Nest** | 1) Live camera photo, identified by AI as native or invasive with a confidence level. 2) Drag-to-place location. 3) Adopt it, or log it for someone else. Invasive finds are logged as sightings and can't be adopted. |
| **Nest (colony) profile** | Name (e.g. "Juniper"), species, status tags from the latest check-in (Shelter, Active, Entrance open), expandable photo diary, chosen shelter, species notes. |
| **Check-in** | New photo with last week's photo ghosted behind it for alignment, plus observations, ant count and a note. Wet ground or disturbance flags the entry. The newest photo becomes the nest's cover. |
| **Field guide** | Four shelter builds with materials and steps, plus native vs invasive ants of Berkeley. |

### Shelter builds (field guide)

- Stepping-Stone Detour
- Log-Round Ring
- Pebble Welcome Mat
- Ant Bus Stop

### Species the app knows

| Species | Scientific name | Status |
|---|---|---|
| Winter Ant | *Prenolepis imparis* | Native |
| Velvety Tree Ant | *Liometopum occidentale* | Native |
| Black Harvester Ant | *Messor andrei* | Native |
| Field Ant | *Formica* spp. | Native |
| Odorous House Ant | *Tapinoma sessile* | Native |
| Carpenter Ant | *Camponotus* spp. | Native |
| Argentine Ant | *Linepithema humile* | Invasive |
| Pavement Ant | *Tetramorium immigrans* | Invasive |
| Red Imported Fire Ant | *Solenopsis invicta* | Invasive |

The AI can also return "other native", "other invasive" or "unknown" (no ant visible, blurry photo, or only a nest hole).

## AI species identification

- The server sends photos to Claude's vision model (`claude-opus-5-5`). The API key never reaches the browser.
- Structured output: is it an ant, species, common and scientific name, native/invasive/unknown, confidence (high/medium/low), 2–4 visible features that drove the call, and one plain next step for the volunteer.
- The prompt asks it to be honest about uncertainty: "high" only when several clear cues agree.
- Two optional aids that can be switched on and compared:
  - **Context:** the photo's date and location. Season is a strong cue, e.g. winter ants forage in cool months.
  - **References:** labelled example photos of Berkeley ants.
- **Evaluation:** a test set of labelled iNaturalist photos (`eval/testset.json`) scores the identifier with and without each aid (`eval/run-eval.mjs`).

## How sharing works (no sign-up)

- Each browser creates a random device key on first launch. The server stores only its hash.
- Anyone can view all nests. Anyone can adopt a nest that nobody has adopted.
- Only a nest's guardian (or whoever logged it) can post check-ins. Only the guardian can mark the shelter.
- New nests and check-ins appear live on everyone's map.
- Photos and videos are stored on the server (50 MB per file).
- If the server is unreachable, the app saves on the device only.

## Tech stack

- **Frontend:** React 19, Vite, Leaflet / react-leaflet (OpenStreetMap tiles). On desktop it shows in a 402 × 874 phone frame; on phones it fills the screen.
- **Backend:** Node + Express (`server/index.js`) serves the app, API, uploaded media and live updates.
- **Database:** Postgres (embedded PGlite locally, Railway Postgres in production).
- **AI:** Anthropic SDK, Claude vision (`server/identify.js`).
- **Hosting:** Railway, one service plus a Postgres database and a volume for media.
- **Repo:** https://github.com/celenashen04-boop/adopt-a-colony

## Project history

1. Concept work: *Native Ant Civic Services* design canvases (app screens, four shelter ideas, civic service concepts).
2. React prototype of Adopt a Nest.
3. Shared map added (first with Supabase, then replaced by its own Node server for Railway).
4. Polish: live camera with shutter, location prompt on open, first-visit Filter tip, keyboard-aware form button.

## Presentation deck: "Adopt a Nest — App Intro" (3 slides)

1. **Cover — Adopt a Nest.** "Support native ants on campus." Invasive Argentine ants are pushing Berkeley's native ants out. Adopt a Nest lets anyone find a native nest, protect it, and watch it over time. *(Phones: intro screen and map screen.)*
2. **What it does — Find. Check. Adopt. Track.** One map everyone shares, updated live. 01 Find nests on a shared map. 02 Snap a photo: AI says native or invasive. 03 Adopt it and keep a photo diary.
3. **Help without harm — Look, don't touch.** Photos, not hands. Shelter beside, never over. Invasives logged, not poisoned.

**Visual style ("Field Notes"):** paper ground `#F4F2EE` / `#E8E3D9`, clay accent `#9E4615`, ink `#171615`, moss `#3E5B2E`, muted text `#4E4B46`. Fonts: Inter Tight (headings) and Montserrat (body).

**Credits:** Ant photos by M. Cassidy (CC BY-SA) and C. Butler (CC BY), via iNaturalist. The AI result shown in the deck is illustrative.

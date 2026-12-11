# Adopt a Nest UI kit v0.3, for slides

This file is the Adopt a Nest UI kit ("Leaf × Trail", v0.3), written so it can be applied to a slide deck. It covers colour, type, shapes, buttons and chips, map pins, icons and a few layout rules. Every value here matches the app and the kit board on the design canvas.

Source of truth: the "UI kit · Leaf × Trail" board on the Adopt a Nest design canvas. If something here and the canvas disagree, the canvas wins.

## The look in one paragraph

Clean and field-like. A cool light-grey ground (Fog) with white cards, square-ish corners (4 px), leaf green for anything native or for the one main action, sky blue for "yours" and links, and a burnt orange used only for risk. IBM Plex Sans for everything people read; IBM Plex Mono, in small capitals, for labels, dates and counts. Ant-badge pins stand in for nests. No gradients, no heavy shadows, no rounded pills.

## Colour

| Name | Hex | Use |
|---|---|---|
| Fog | `#ECEDEC` | Slide background (default) |
| Paper | `#FFFFFF` | Cards, panels, photo frames |
| Cloud | `#E2E1E1` | Thin lines, dividers, secondary button fill |
| Ink | `#1B2430` | Body text, headings, dark button |
| Muted | `#5C6470` | Secondary text, captions, sources (5:1 on Fog) |
| Stone | `#858585` | Invasive ants only |
| Leaf | `#6DA003` | Native fills, pins, progress. Put Ink text on it, never white |
| Leaf Deep | `#4A7200` | Main button, green words in headlines, native labels |
| Leaf Tint | `#E8F3D4` | Native chips, soft highlight panels |
| Sky | `#AFCDE9` | "Your nest" ring, map route |
| Sky Deep | `#335E8A` | Links, focus, secondary accent text |
| Sky Tint | `#EEF4FB` | Info panels, "adopted" chips |
| Risk | `#A1460A` | At-risk alerts and the "!" badge only |
| Risk Tint | `#FDF1E7` | Alert banners and panels |

Rules:

- Green means native or "do this". Don't use it as decoration.
- Risk orange appears only when something is at risk. Never use it for emphasis.
- Grey (Stone) is only for invasive ants: they are tracked, never the focus.
- Contrast pairs that pass: white on Leaf Deep (5.7:1), Ink on Leaf (5.0:1), Muted on Fog (5.1:1), white on Risk (6.2:1), white on Sky Deep (6.8:1), Leaf Deep on Leaf Tint (4.9:1).
- Avoid white text on Leaf (3.1:1, fails for normal text).

### Tokens (CSS)

```css
:root {
  --fog: #ECEDEC;  --paper: #FFFFFF;  --cloud: #E2E1E1;
  --ink: #1B2430;  --muted: #5C6470;  --stone: #858585;
  --leaf: #6DA003; --leaf-deep: #4A7200; --leaf-tint: #E8F3D4;
  --sky: #AFCDE9;  --sky-deep: #335E8A;  --sky-tint: #EEF4FB;
  --risk: #A1460A; --risk-tint: #FDF1E7;
  --font-sans: "IBM Plex Sans", Arial, sans-serif;
  --font-mono: "IBM Plex Mono", ui-monospace, monospace;
  --radius: 4px; --radius-sm: 2px;
}
```

## Type

Fonts (free, Google Fonts): **IBM Plex Sans** (400, 500, 600, 700) and **IBM Plex Mono** (400, 500, 600).

```html
<link href="https://fonts.googleapis.com/css2?family=IBM+Plex+Sans:wght@400;500;600;700&family=IBM+Plex+Mono:wght@400;500;600&display=swap" rel="stylesheet">
```

In Google Slides, Keynote or PowerPoint, pick "IBM Plex Sans" and "IBM Plex Mono" from the font menu (install them from Google Fonts first for Keynote and PowerPoint).

App scale (phone):

| Role | Font | Size | Weight | Letter spacing |
|---|---|---|---|---|
| Display | Plex Sans | 56 | 500 | -2 px |
| Title | Plex Sans | 32 | 500 | -1 px |
| Heading | Plex Sans | 20 | 600 | 0 |
| Body | Plex Sans | 16 | 400 | 0, line height 1.5 |
| Label | Plex Mono | 12 | 500 | +0.8 px, UPPERCASE |

Slide scale (16:9 at 1920 × 1080; halve for 960 × 540):

| Role | Font | Size | Weight | Notes |
|---|---|---|---|---|
| Cover title | Plex Sans | 120–144 | 600 | -2% letter spacing, Ink |
| Slide title | Plex Sans | 64–72 | 600 | -1% letter spacing, one line if possible |
| Subtitle / lead | Plex Sans | 32–36 | 400 | Muted |
| Body | Plex Sans | 28–32 | 400 | Line height 1.4 |
| Label above title | Plex Mono | 20–22 | 500 | UPPERCASE, +8% letter spacing, Leaf Deep |
| Data / counts | Plex Mono | 24–28 | 500 | Ink |
| Caption / source | Plex Sans | 18–20 | 400 | Muted |

Type rules:

- Plex Sans for anything people read; Plex Mono only for short labels, dates, counts and species tags.
- Title Case for slide titles and buttons ("Adopt This Nest").
- A headline may colour at most two words in Leaf Deep, and only for the native-ant idea (for example "Native ants live on your daily route").
- Species names in italics: *Prenolepis imparis*.

## Shapes and surfaces

- Cards and panels: Paper on Fog, 4 px corners, no border, or a 1 px Cloud line if the card sits on white.
- Inputs and photo thumbnails: 2 px corners.
- Photos: 4 px corners with a hairline inside edge (`outline: 1px solid rgba(0,0,0,0.1); outline-offset: -1px`).
- Shadows only for things floating over a map or photo: `0 4px 14px rgba(27,36,48,0.12)`.
- No pills, no gradients, no glows, no coloured left-border accent boxes.
- Spacing on 1920 × 1080 slides: 96 px outer margin, 48 px between columns, 24–32 px inside cards.

## Buttons and chips (style 1, Flat)

| Element | Fill | Text | Corner | Padding (app) |
|---|---|---|---|---|
| Main button (one per screen/slide) | Leaf Deep `#4A7200` | White, Plex Sans 600 | 4 px | 15 × 28 px |
| Dark button (map actions) | Ink `#1B2430` | White, Plex Sans 600 | 4 px | 15 × 28 px |
| Secondary button | Cloud `#E2E1E1` | Ink, Plex Sans 600 | 4 px | 15 × 28 px |
| Outline button | none, 1.5 px Ink border | Ink | 4 px | 13 × 24 px |
| Icon button | Paper, 1 px Cloud border | Ink icon | 4 px | 48 × 48 px |
| Disabled | Cloud | Stone | 4 px | |

Chips (Plex Mono 12, 500, UPPERCASE, +0.4 px, 4 px corners, 7 × 14 px padding):

| Chip | Fill | Text |
|---|---|---|
| Native | Leaf Tint `#E8F3D4` | Leaf Deep `#4A7200` |
| Adopted | Sky Tint `#EEF4FB` | Sky Deep `#335E8A` |
| At Risk | Risk Tint `#FDF1E7` | Risk `#A1460A` |
| Invasive · tracking only | none, 1 px `#C9C8C8` border | Muted `#5C6470` |
| Active filter | Ink | White |

On slides, buttons and chips work best as labels in app screenshots or as small callouts. Don't turn slide navigation or section titles into buttons.

## Map pins (ant badges)

Every native pin holds an ant.

- **Your nest:** dark ant on bright Leaf, Ink outline, with a Sky ring.
- **Adopted by others:** the same pin without the ring.
- **Needs a guardian:** white fill, dashed Leaf Deep outline, Leaf Deep ant.
- **Invasive:** small grey circle, grey ant, crossed out. Always smaller and drawn underneath native pins.
- **At risk:** the pin plus a Risk "!" badge at its top right.

Copy-paste SVGs (48 × 48; scale freely):

**Your nest**

```svg
<svg width="48" height="48" viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="19" fill="#AFCDE9"/><circle cx="24" cy="24" r="15" fill="#6DA003" stroke="#1B2430" stroke-width="2"/><g transform="translate(24 24) rotate(-90) scale(1.0)" fill="#1B2430" stroke="#1B2430" stroke-width="1.3" stroke-linecap="round" opacity="1.0"><circle cx="-6.6" cy="0" r="2.6"/><ellipse cx="-1.2" cy="0" rx="2.3" ry="1.8"/><ellipse cx="5.4" cy="0" rx="4.1" ry="3.2"/><path d="M-1.2 0l-3-5.2M-1.2 0l-3 5.2M-1.2 0v-5.8M-1.2 0v5.8M-1.2 0l2.6-5.2M-1.2 0l2.6 5.2M-8.4-1.4l-2.6-3.4M-8.4 1.4l-2.6 3.4" fill="none"/></g></svg>
```

**Adopted by others**

```svg
<svg width="48" height="48" viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="15" fill="#6DA003" stroke="#1B2430" stroke-width="2"/><g transform="translate(24 24) rotate(-90) scale(1.0)" fill="#1B2430" stroke="#1B2430" stroke-width="1.3" stroke-linecap="round" opacity="1.0"><circle cx="-6.6" cy="0" r="2.6"/><ellipse cx="-1.2" cy="0" rx="2.3" ry="1.8"/><ellipse cx="5.4" cy="0" rx="4.1" ry="3.2"/><path d="M-1.2 0l-3-5.2M-1.2 0l-3 5.2M-1.2 0v-5.8M-1.2 0v5.8M-1.2 0l2.6-5.2M-1.2 0l2.6 5.2M-8.4-1.4l-2.6-3.4M-8.4 1.4l-2.6 3.4" fill="none"/></g></svg>
```

**Needs a guardian**

```svg
<svg width="48" height="48" viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="15" fill="#FFFFFF" stroke="#4A7200" stroke-width="2.5" stroke-dasharray="4 3"/><g transform="translate(24 24) rotate(-90) scale(1.0)" fill="#4A7200" stroke="#4A7200" stroke-width="1.3" stroke-linecap="round" opacity="1.0"><circle cx="-6.6" cy="0" r="2.6"/><ellipse cx="-1.2" cy="0" rx="2.3" ry="1.8"/><ellipse cx="5.4" cy="0" rx="4.1" ry="3.2"/><path d="M-1.2 0l-3-5.2M-1.2 0l-3 5.2M-1.2 0v-5.8M-1.2 0v5.8M-1.2 0l2.6-5.2M-1.2 0l2.6 5.2M-8.4-1.4l-2.6-3.4M-8.4 1.4l-2.6 3.4" fill="none"/></g></svg>
```

**Invasive sighting**

```svg
<svg width="48" height="48" viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="10" fill="#E2E1E1" opacity="0.9"/><g transform="translate(24 24) rotate(-90) scale(0.7142857142857143)" fill="#858585" stroke="#858585" stroke-width="1.3" stroke-linecap="round" opacity="1.0"><circle cx="-6.6" cy="0" r="2.6"/><ellipse cx="-1.2" cy="0" rx="2.3" ry="1.8"/><ellipse cx="5.4" cy="0" rx="4.1" ry="3.2"/><path d="M-1.2 0l-3-5.2M-1.2 0l-3 5.2M-1.2 0v-5.8M-1.2 0v5.8M-1.2 0l2.6-5.2M-1.2 0l2.6 5.2M-8.4-1.4l-2.6-3.4M-8.4 1.4l-2.6 3.4" fill="none"/></g><path d="M17.8 30.2L30.2 17.8" stroke="#FFFFFF" stroke-width="4" stroke-linecap="round"/><path d="M17.8 30.2L30.2 17.8" stroke="#858585" stroke-width="2" stroke-linecap="round"/></svg>
```

**At risk (adopted pin plus badge)**

```svg
<svg width="48" height="48" viewBox="0 0 48 48" aria-hidden="true"><circle cx="22" cy="26" r="15" fill="#6DA003" stroke="#1B2430" stroke-width="2"/><g transform="translate(22 26) rotate(-90) scale(1.0)" fill="#1B2430" stroke="#1B2430" stroke-width="1.3" stroke-linecap="round" opacity="1.0"><circle cx="-6.6" cy="0" r="2.6"/><ellipse cx="-1.2" cy="0" rx="2.3" ry="1.8"/><ellipse cx="5.4" cy="0" rx="4.1" ry="3.2"/><path d="M-1.2 0l-3-5.2M-1.2 0l-3 5.2M-1.2 0v-5.8M-1.2 0v5.8M-1.2 0l2.6-5.2M-1.2 0l2.6 5.2M-8.4-1.4l-2.6-3.4M-8.4 1.4l-2.6 3.4" fill="none"/></g><circle cx="36" cy="12" r="8" fill="#A1460A" stroke="#FFFFFF" stroke-width="2"/><path d="M36 8v4.5M36 15.2v.4" stroke="#FFFFFF" stroke-width="2.2" stroke-linecap="round"/></svg>
```

## Icons

Outline icons on a 24 px grid, **1.5 px stroke**, round caps, `currentColor` (Ink by default). Don't mix in filled or emoji icons.

**Spot**

```svg
<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"/><path d="m15.5 15.5 5 5"/></svg>
```
**Adopt**

```svg
<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M3 20C3 8 21 8 21 20M8 20c0-6 8-6 8 0"/></svg>
```
**Check in**

```svg
<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round" aria-hidden="true"><path d="M3 8h4l2-3h6l2 3h4v12H3z"/><circle cx="12" cy="13.5" r="3.5"/></svg>
```
**Shelter**

```svg
<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round" aria-hidden="true"><path d="M4 20V11l8-5 8 5v9M8 20v-6l4-2.5 4 2.5v6"/></svg>
```
**Map**

```svg
<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round" aria-hidden="true"><path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/></svg>
```
**Guide**

```svg
<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round" aria-hidden="true"><path d="M4 5c3-1 6-1 8 1 2-2 5-2 8-1v14c-3-1-6-1-8 1-2-2-5-2-8-1z"/><path d="M12 6v14"/></svg>
```
**Filter**

```svg
<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" aria-hidden="true"><path d="M4 6h16M7 12h10M10 18h4"/></svg>
```
**Threat**

```svg
<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" aria-hidden="true"><path d="M12 3 2 20h20z"/><path d="M12 10v4M12 17v.5"/></svg>
```

## The pixel trail

A stepped sky-blue line (Sky `#AFCDE9` inside a Sky Deep `#335E8A` edge) means one thing: the walking route from you to a nest on a map. Don't use it as a divider, a progress bar or decoration.

```svg
<svg width="300" height="48" viewBox="0 0 300 48" fill="none" aria-hidden="true" shape-rendering="crispEdges"><path d="M6 36 H60 V24 H110 V36 H160 V12 H210 V24 H294" stroke="#335E8A" stroke-width="16"/><path d="M6 36 H60 V24 H110 V36 H160 V12 H210 V24 H294" stroke="#AFCDE9" stroke-width="12"/></svg>
```

## Applying it to a slide deck

- **Cover:** Fog background. Small Plex Mono label in Leaf Deep ("APP INTRO" or "DES INV 210"), then "Adopt a Nest" as the cover title in Ink. One photo (the shelter render or a field photo) in a 4 px frame, or a phone screenshot of the map.
- **Content slides:** Fog background, white cards for grouped points. Label above the title in Plex Mono, title in Plex Sans 600. Keep to one idea per slide and one Leaf Deep highlight at most.
- **Numbered points:** use Plex Mono numbers (01, 02, 03) in Leaf Deep, not circles or icons.
- **Phone mockups:** thin Ink frame (`#1B2430`), soft shadow `0 20px 40px rgba(27,36,48,0.15)`, screenshots from the current app.
- **Data and quotes:** numbers in Plex Mono; quotes in Plex Sans 400 italic with a Muted source line.
- **Risk or threat content:** a Risk Tint panel with Risk text. Use it once, where it matters.
- **Sources and photo credits:** Plex Sans 18–20 px, Muted, bottom left.

Avoid: pill buttons, rounded "bubbly" cards, gradients, stock eco icons (leaves, globes, hands holding plants), more than two colours of highlight on one slide, and the old clay/orange palette or Inter, Montserrat and JetBrains Mono from earlier versions.

## Words

- Say "native winter ant", "Argentine ant", "nest", "guardian", "check-in" and "Ridged Ant Shelter".
- Avoid "kill", "pests", "users" and hype words.
- Plain, short, evidence-led. Show the real place and the real shelter before showing the app.

## Version

v0.3, 11 Dec 2026. Changes from v0.2: IBM Plex Sans and Plex Mono replace Inter Tight and JetBrains Mono; icons are 1.5 px; map pins are ant badges.

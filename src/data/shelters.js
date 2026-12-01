// The four shelter ideas from the Native Ant Civic Services canvas, expanded
// into build steps. Shared rule: mark the space around the nest, never cover
// or dig into the entrance.

export const SHELTERS = [
  {
    key: "stones",
    num: "01",
    view: "top view",
    title: "Stepping-Stone Detour",
    summary: "Flat stones laid in an arc about 1 m from the nest, like a garden path, steering feet around it.",
    people: "They walk around without noticing; best on worn shortcuts.",
    ants: "Stones sit on the surface far from the entrance; paths stay open.",
    distance: "About 1 m from the entrance",
    bestFor: "Nests on a worn shortcut or informal path",
    materials: ["5–8 flat stones or pavers, 20–30 cm across", "A string or tape measure"],
    steps: [
      "Watch for a minute to see which side people cross from.",
      "Measure 1 m out from the entrance on that side and mark an arc.",
      "Set the stones on top of the soil along the arc, a short stride apart.",
      "Walk it once yourself. The easy line should curve around the nest.",
    ],
  },
  {
    key: "logs",
    num: "02",
    view: "top view",
    title: "Log-Round Ring",
    summary: "A loose half-circle of short branch rounds or river stones about 70 cm out, on the side people walk.",
    people: "Reads instantly as “don’t step in here.”",
    ants: "Foragers walk straight through the gaps; nothing is dug in.",
    distance: "About 70 cm from the entrance",
    bestFor: "Lawn edges and planting beds",
    materials: ["6–8 branch rounds, 10–15 cm across (fallen wood, not cut from living trees)", "Or smooth river stones"],
    steps: [
      "Find the side that gets foot traffic.",
      "Lay the rounds in a half circle about 70 cm out, leaving gaps of 10 cm or more.",
      "Rest them on the surface. Do not sink or stake them.",
      "Check the ants' trails after a day; open a wider gap if a trail is blocked.",
    ],
  },
  {
    key: "pebbles",
    num: "03",
    view: "top view",
    title: "Pebble Welcome Mat",
    summary: "One thin ring of pale pebbles resting on the soil about 50 cm out, bright enough to see from standing height.",
    people: "A clear visual edge; no sign needed.",
    ants: "One layer only, so it doesn’t trap moisture or block trails.",
    distance: "About 50 cm from the entrance",
    bestFor: "Bare soil under trees, low-traffic corners",
    materials: ["A small bag of pale pebbles, 1–2 cm"],
    steps: [
      "Mark a 50 cm circle around the entrance with a stick.",
      "Place pebbles one layer deep along the line, touching or nearly touching.",
      "Keep the inside of the ring bare: no mulch, no pebbles near the hole.",
      "Re-set stray pebbles at each check-in.",
    ],
  },
  {
    key: "busstop",
    num: "04",
    view: "side view",
    title: "Ant Bus Stop",
    summary: "A tiny bus shelter on one stake about 50 cm beside the nest, with a timetable and the nest’s QR code.",
    people: "Charming enough to stop for, and links to the app.",
    ants: "Never roofs or shades the entrance; one shallow stake.",
    distance: "About 50 cm beside the entrance",
    bestFor: "Visible spots where people stop: benches, bus stops, gates",
    materials: ["One 40 cm wooden stake", "A small roofed sign (scrap wood or cardboard sealed with varnish)", "The nest QR code, printed"],
    steps: [
      "Pick a spot 50 cm to the side of the entrance, never above it.",
      "Push the stake in by hand, no deeper than 15 cm, away from any trail.",
      "Add the timetable for your species, e.g. “Winter ants: active Nov–Mar”.",
      "Attach the QR code so passers-by can find the nest in the app.",
    ],
  },
];

export const SHELTER_BY_KEY = Object.fromEntries(SHELTERS.map((s) => [s.key, s]));

// The app uses one shelter design. Change this key to switch it.
export const SHELTER = SHELTER_BY_KEY.logs;

export const SHELTER_RULES = [
  "Never cover, roof or shade the entrance.",
  "Never dig, stake or pour anything within 30 cm of the hole.",
  "No pesticides, bait or boiling water nearby.",
  "Don't move the nest; protect it where it is.",
];

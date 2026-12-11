// The shelter the app recommends: the Ridged Ant Shelter, a laser-cut two-arch
// frame with a clear peaked roof and an ANT NEST sign. Its files live in
// public/shelter/. The exploded diagram is drawn to scale from the laser files
// by scripts/exploded-diagram.py. All dimensions are in millimetres.

export const SHELTER_PHOTO = {
  src: "/shelter/ridged-shelter.jpg",
  alt: "Render of the Ridged Ant Shelter beside a garden path: a laser-cut plywood arch frame on four pointed feet, a clear peaked acrylic roof with raindrops, and a green ANT NEST sign with a blank QR space. The ant mound and its entrance sit underneath, between the feet.",
};

export const SHELTER_DIAGRAM = {
  src: "/shelter/ridged-shelter-exploded.svg",
  // Same drawing with each part in its own group, so it can slide together.
  animated: "/shelter/ridged-shelter-assembly.svg",
  alt: "Exploded view, drawn to scale: the front and rear plywood arches slide onto two side rails, two clear roof panels drop onto the arch slopes, and the ANT NEST sign bolts to the tab on the rear arch. The front arch is 180 mm wide, the rails 132 mm long and the sign 114 mm square.",
};

export const SHELTER_FILES = {
  href: "/shelter/ridged-shelter-laser-files.zip",
  label: "SVG and DXF cut files, plus the sign artwork",
};

export const RIDGED = {
  title: "Ridged Ant Shelter",
  summary: "Seven laser-cut parts that slot together into a small clear-roofed shelter with an ANT NEST sign. The roof covers about 194 × 144 mm.",
  // Numbers match the callouts on the exploded diagram.
  pieces: [
    { num: 1, name: "Front arch", qty: 1, material: "6 mm plywood" },
    { num: 2, name: "Rear arch with sign tab", qty: 1, material: "6 mm plywood" },
    { num: 3, name: "Side rail", qty: 2, material: "6 mm plywood" },
    { num: 4, name: "Clear roof panel", qty: 2, material: "3 mm acrylic" },
    { num: 5, name: "ANT NEST sign", qty: 1, material: "3 mm acrylic or plywood" },
  ],
  fasteners: "4 retaining pins (3 mm), 4 roof ties (5 mm), 2 M3 × 16 bolts with nuts, and clear tape for the ridge.",
};

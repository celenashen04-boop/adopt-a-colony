// Shelter diagrams, ported from the canvas artboards (Shelter-1…4).
const NEST = (
  <>
    <circle cx="228" cy="135" r="36" fill="none" stroke="#B5541E" strokeWidth="2" strokeDasharray="5 5" />
    <circle cx="228" cy="135" r="7" fill="#2A2018" />
  </>
);

const ART = {
  stones: {
    label: "Top view: an arc of flat stepping stones about 1 metre from the nest steers walkers around it.",
    body: (
      <>
        <rect x="0" y="0" width="456" height="270" fill="#CDBFA8" />
        <path d="M40 150 L125 97 L148 60 L183 34 L228 25 L273 34 L308 60 L331 97 L410 150" stroke="#171615" strokeWidth="2" strokeDasharray="6 6" fill="none" />
        <polygon points="406,140 424,160 400,160" fill="#171615" />
        {[[125, 97], [148, 60], [183, 34], [228, 25], [273, 34], [308, 60], [331, 97]].map(([x, y]) => (
          <ellipse key={x} cx={x} cy={y} rx="17" ry="12" fill="#8C857B" />
        ))}
        {NEST}
        <path d="M228 135 C240 175 250 215 262 262" stroke="#171615" strokeWidth="3" strokeLinecap="round" strokeDasharray="1 7" fill="none" />
      </>
    ),
  },
  logs: {
    label: "Top view: a loose half circle of short log rounds about 70 centimetres from the nest, with gaps the ants walk through.",
    body: (
      <>
        <rect x="0" y="0" width="456" height="236" fill="#CDBFA8" />
        <rect x="0" y="236" width="456" height="34" fill="#DAD6CE" />
        <path d="M228 135 C222 175 214 215 206 236" stroke="#171615" strokeWidth="3" strokeLinecap="round" strokeDasharray="1 7" fill="none" />
        <path d="M228 135 C260 100 300 50 330 0" stroke="#171615" strokeWidth="3" strokeLinecap="round" strokeDasharray="1 7" fill="none" />
        {NEST}
        {[[307, 164], [289, 192], [262, 212], [194, 212], [167, 192], [149, 164]].map(([x, y]) => (
          <circle key={x} cx={x} cy={y} r="13" fill="#A9825A" stroke="#5A4630" strokeWidth="3" />
        ))}
      </>
    ),
  },
  pebbles: {
    label: "Top view: a single thin ring of pale pebbles about 50 centimetres around the nest.",
    body: (
      <>
        <rect x="0" y="0" width="456" height="270" fill="#CDBFA8" />
        {NEST}
        <path d="M228 135 C180 150 100 190 20 240" stroke="#171615" strokeWidth="3" strokeLinecap="round" strokeDasharray="1 7" fill="none" />
        <g fill="#EFEBE3" stroke="#A8A196" strokeWidth="1.5">
          {Array.from({ length: 24 }, (_, i) => {
            const a = (i / 24) * Math.PI * 2;
            return <circle key={i} cx={228 + Math.cos(a) * 62} cy={135 + Math.sin(a) * 62} r={i % 2 ? 5 : 6} />;
          })}
        </g>
      </>
    ),
  },
  busstop: {
    label: "Side view: a tiny bus shelter sign on one stake about 50 centimetres beside the nest entrance, not over it.",
    body: (
      <>
        <rect x="0" y="0" width="456" height="200" fill="#ECE9E2" />
        <rect x="0" y="200" width="456" height="70" fill="#CDBFA8" />
        <path d="M120 200 C118 220 108 235 96 250 M120 200 C126 222 140 236 156 244" stroke="#5A4630" strokeWidth="5" strokeLinecap="round" fill="none" />
        <ellipse cx="120" cy="200" rx="12" ry="5" fill="#2A2018" />
        <ellipse cx="96" cy="196" rx="4" ry="2.5" fill="#171615" />
        <ellipse cx="148" cy="197" rx="4" ry="2.5" fill="#171615" />
        <ellipse cx="170" cy="197" rx="4" ry="2.5" fill="#171615" />
        <rect x="333" y="64" width="8" height="166" fill="#8A6A4A" />
        <rect x="262" y="66" width="120" height="12" fill="#B5541E" />
        <rect x="274" y="78" width="72" height="72" fill="#FBFAF7" stroke="#171615" strokeWidth="2" />
        <path d="M284 94 H336 M284 106 H330 M284 118 H336 M284 130 H322" stroke="#8A867F" strokeWidth="3" />
        <rect x="278" y="168" width="64" height="7" fill="#8A6A4A" />
        <rect x="282" y="175" width="5" height="25" fill="#8A6A4A" />
        <rect x="333" y="175" width="5" height="25" fill="#8A6A4A" />
        <circle cx="337" cy="50" r="14" fill="#171615" />
        <path d="M120 236 H337" stroke="#171615" strokeWidth="2" />
        <path d="M120 228 V244 M337 228 V244" stroke="#171615" strokeWidth="2" />
      </>
    ),
  },
};

export default function ShelterArt({ kind, className }) {
  const art = ART[kind];
  if (!art) return null;
  return (
    <svg viewBox="0 0 456 270" className={className} role="img" aria-label={art.label} preserveAspectRatio="xMidYMid slice">
      {art.body}
    </svg>
  );
}

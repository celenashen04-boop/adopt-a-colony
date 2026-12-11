const DAY = 24 * 60 * 60 * 1000;

export const pad3 = (n) => String(n).padStart(3, "0");

export const fmtDate = (t) =>
  new Date(t).toLocaleDateString("en-US", { month: "short", day: "numeric" });

export const daysSince = (t) => Math.floor((Date.now() - t) / DAY);

export const OBSERVATIONS = [
  { key: "active", label: "Ants coming and going", tag: "Active", tone: "good" },
  { key: "entrance_open", label: "Entrance open, not buried", tag: "Entrance open", tone: "good" },
  { key: "wet", label: "Ground wet from sprinklers", tag: "Ground wet", tone: "warn", flag: true },
  { key: "disturbed", label: "Raking, digging or trampling", tag: "Disturbance", tone: "warn", flag: true },
  { key: "invaders", label: "Tiny brown ants moving in", tag: "Invaders nearby", tone: "warn", flag: true },
];

// Direct threats to a nest that anyone can report.
export const THREATS = [
  { key: "trampled", label: "Trampled or stepped on", tag: "Trampled" },
  { key: "flooded", label: "Flooded by sprinklers or rain", tag: "Flooded" },
  { key: "buried", label: "Buried by leaves, mulch or soil", tag: "Buried" },
  { key: "construction", label: "Construction or digging nearby", tag: "Construction" },
  { key: "pesticide", label: "Pesticide spraying", tag: "Pesticide" },
  { key: "other", label: "Something else", tag: "Other threat" },
];
export const THREAT_BY_KEY = Object.fromEntries(THREATS.map((t) => [t.key, t]));

// Open threat reports on a native nest (invasive sightings are tracking only).
export const openReports = (nest) => (nest.status === "invasive" ? [] : nest.reports || []);
export const atRisk = (nest) => openReports(nest).length > 0;

export const COUNTS = [
  { key: "0", label: "None" },
  { key: "1-5", label: "1–5" },
  { key: "6-20", label: "6–20" },
  { key: "20+", label: "20+" },
];

export function statusTags(nest) {
  const latest = nest.entries?.[0];
  if (!latest) return [];
  const tags = OBSERVATIONS.filter((o) => latest.observations?.includes(o.key));
  if (!latest.observations?.includes("active")) tags.unshift({ key: "quiet", tag: "Quiet", tone: "neutral" });
  return tags;
}

// Title Case for headings: capitalise main words; keep short joining words
// lowercase unless first or last. Hyphenated parts are each capitalised.
const MINOR = new Set(["a", "an", "the", "and", "but", "or", "nor", "for", "so", "yet", "as", "at", "by", "in", "of", "off", "on", "per", "to", "up", "via", "from", "with"]);
export function titleCase(text = "") {
  const words = text.split(" ");
  return words
    .map((w, i) => {
      const lower = w.toLowerCase();
      if (i > 0 && i < words.length - 1 && MINOR.has(lower)) return lower;
      return w
        .split("-")
        .map((part) => (part ? part[0].toUpperCase() + part.slice(1) : part))
        .join("-");
    })
    .join(" ");
}

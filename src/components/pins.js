import L from "leaflet";
import { atRisk } from "../lib/format.js";

export function pinKind(nest) {
  if (nest.status === "invasive") return "invasive";
  if (nest.status === "unadopted") return "needs";
  return nest.guardian === "me" ? "mine" : "other";
}

// Ant-badge pins (kit v0.3). Drawn on a 40px box centred at 20,20.
const C = { ink: "#1B2430", leaf: "#6DA003", deep: "#4A7200", sky: "#AFCDE9", stone: "#858585", cloud: "#E2E1E1" };

export function antGlyph(cx, cy, color, scale = 1, opacity = 1) {
  return `<g transform="translate(${cx} ${cy}) rotate(-90) scale(${scale})" fill="${color}" stroke="${color}" stroke-width="1.3" stroke-linecap="round" opacity="${opacity}">` +
    '<circle cx="-6.6" cy="0" r="2.6"/><ellipse cx="-1.2" cy="0" rx="2.3" ry="1.8"/><ellipse cx="5.4" cy="0" rx="4.1" ry="3.2"/>' +
    '<path d="M-1.2 0l-3-5.2M-1.2 0l-3 5.2M-1.2 0v-5.8M-1.2 0v5.8M-1.2 0l2.6-5.2M-1.2 0l2.6 5.2M-8.4-1.4l-2.6-3.4M-8.4 1.4l-2.6 3.4" fill="none"/></g>';
}

function badge(kind) {
  const c = 20;
  if (kind === "mine")
    return `<circle cx="${c}" cy="${c}" r="19" fill="${C.sky}"/><circle cx="${c}" cy="${c}" r="15" fill="${C.leaf}" stroke="${C.ink}" stroke-width="2"/>` + antGlyph(c, c, C.ink);
  if (kind === "other")
    return `<circle cx="${c}" cy="${c}" r="14" fill="${C.leaf}" stroke="${C.ink}" stroke-width="2"/>` + antGlyph(c, c, C.ink, 14 / 15);
  if (kind === "needs")
    return `<circle cx="${c}" cy="${c}" r="14" fill="#FFFFFF" stroke="${C.deep}" stroke-width="2.5" stroke-dasharray="4 3"/>` + antGlyph(c, c, C.deep, 14 / 15);
  const k = 5.6; // invasive: small grey ant, crossed out
  return `<circle cx="${c}" cy="${c}" r="9" fill="${C.cloud}"/>` + antGlyph(c, c, C.stone, 9 / 14) +
    `<path d="M${c - k} ${c + k}L${c + k} ${c - k}" stroke="#FFFFFF" stroke-width="4" stroke-linecap="round"/>` +
    `<path d="M${c - k} ${c + k}L${c + k} ${c - k}" stroke="${C.stone}" stroke-width="2" stroke-linecap="round"/>`;
}

// One pin as an SVG string, `size` px square.
export function pinSvg(kind, size = 40) {
  return `<svg width="${size}" height="${size}" viewBox="0 0 40 40" aria-hidden="true">${badge(kind)}</svg>`;
}

const cache = new Map();

// `fresh` drops the pin onto the map, for nests that arrive while you watch.
export function pinIcon(nest, selected, fresh = false) {
  const kind = pinKind(nest);
  const risk = atRisk(nest);
  const key = `${kind}-${selected ? 1 : 0}-${risk ? 1 : 0}-${fresh ? 1 : 0}`;
  if (!cache.has(key)) {
    cache.set(
      key,
      L.divIcon({
        className: "pin-wrap",
        html: `<div class="pin-body${fresh ? " is-fresh" : ""}"><div class="pin pin--${kind}${selected ? " is-selected" : ""}">${pinSvg(kind)}</div>${risk ? '<span class="pin-risk">!</span>' : ""}</div>`,
        iconSize: [44, 48], // 44px+ tap target around the 40px badge
        iconAnchor: [22, 24], // badges sit centred on the nest
      }),
    );
  }
  return cache.get(key);
}

export const BERKELEY = [37.8765, -122.2565];
export const TILE_URL = "https://tile.openstreetmap.org/{z}/{x}/{y}.png";
export const TILE_ATTR = '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors';

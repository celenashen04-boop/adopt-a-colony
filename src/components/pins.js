import L from "leaflet";

export function pinKind(nest) {
  if (nest.status === "invasive") return "invasive";
  if (nest.status === "unadopted") return "needs";
  return nest.guardian === "me" ? "mine" : "other";
}

const cache = new Map();

export function pinIcon(nest, selected) {
  const kind = pinKind(nest);
  const key = `${kind}-${selected ? 1 : 0}`;
  if (!cache.has(key)) {
    cache.set(
      key,
      L.divIcon({
        className: "pin-wrap",
        html: `<div class="pin pin--${kind}${selected ? " is-selected" : ""}"></div>`,
        iconSize: [44, 48], // 44px+ tap target around the 30px pin
        iconAnchor: [22, 43],
      }),
    );
  }
  return cache.get(key);
}

export const BERKELEY = [37.8765, -122.2565];
export const TILE_URL = "https://tile.openstreetmap.org/{z}/{x}/{y}.png";
export const TILE_ATTR = '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors';

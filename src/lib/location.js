// One place for location requests, with errors people can act on.
export function locationProblem(err) {
  if (!window.isSecureContext) return "Location only works on the https link (or localhost).";
  if (!navigator.geolocation) return "This browser can’t share location.";
  if (err?.code === 1) return "Location is off for this site. Allow it in your browser’s site settings.";
  if (err?.code === 3) return "Location timed out. Try again outside or near a window.";
  return "Couldn’t get your location. Try again.";
}

export function getLocation({ timeout = 10000 } = {}) {
  return new Promise((resolve, reject) => {
    if (!window.isSecureContext || !navigator.geolocation) {
      reject(new Error(locationProblem()));
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (p) => resolve([p.coords.latitude, p.coords.longitude]),
      (err) => reject(new Error(locationProblem(err))),
      { enableHighAccuracy: true, timeout, maximumAge: 60000 },
    );
  });
}

// Rough distance in km, to decide whether to recentre the map on the user.
export function kmBetween([a, b], [c, d]) {
  const R = 6371;
  const toRad = (x) => (x * Math.PI) / 180;
  const dLat = toRad(c - a);
  const dLng = toRad(d - b);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a)) * Math.cos(toRad(c)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

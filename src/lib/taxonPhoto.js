import { useEffect, useState } from "react";

// Openly licensed species photos from iNaturalist, picked at runtime so each
// one carries its photographer credit. All-rights-reserved photos are skipped.
const PREFERRED = ["cc0", "cc-by", "cc-by-sa"];
const cache = new Map();

function lookup(scientific) {
  const q = scientific.replace(/\s+spp?\.?$/i, "").trim();
  if (!cache.has(q)) {
    cache.set(
      q,
      (async () => {
        const rank = q.includes(" ") ? "species" : "genus";
        const s = await fetch(`https://api.inaturalist.org/v1/taxa?q=${encodeURIComponent(q)}&rank=${rank}&per_page=1`).then((r) => r.json());
        const id = s.results?.[0]?.id;
        if (!id) return null;
        const t = await fetch(`https://api.inaturalist.org/v1/taxa/${id}`).then((r) => r.json());
        const photos = (t.results?.[0]?.taxon_photos || []).map((tp) => tp.photo).filter((p) => p.license_code);
        const pick = photos.find((p) => PREFERRED.includes(p.license_code)) || photos[0];
        return pick ? { url: pick.medium_url, credit: pick.attribution } : null;
      })().catch(() => {
        cache.delete(q);
        return null;
      }),
    );
  }
  return cache.get(q);
}

export function useTaxonPhoto(scientific) {
  const [photo, setPhoto] = useState(undefined); // undefined = loading, null = none
  useEffect(() => {
    let alive = true;
    if (!scientific) {
      setPhoto(null);
      return;
    }
    setPhoto(undefined);
    lookup(scientific).then((p) => alive && setPhoto(p));
    return () => {
      alive = false;
    };
  }, [scientific]);
  return photo;
}

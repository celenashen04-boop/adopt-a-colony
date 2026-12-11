"""Build a labelled ant photo set from iNaturalist (links only, no downloads).

For each species the app knows, take research-grade observations near Berkeley
(California for the fire ant, which isn't established in the Bay Area) with an
openly licensed photo. Writes:
  eval/testset.json    - photos to score the identifier on (TEST_PER_SPECIES each)
  eval/references.json - a separate few photos per species to show the model as examples

Run: python3 eval/build-testset.py
"""
import json, time, urllib.parse, urllib.request
from pathlib import Path

TEST_PER_SPECIES = 10
REF_PER_SPECIES = 2
TAXA = {
    "winter_ant": (68142, "native"),
    "velvety_tree_ant": (68993, "native"),
    "harvester_ant": (370875, "native"),
    "field_ant": (47339, "native"),
    "odorous_house_ant": (47340, "native"),
    "carpenter_ant": (62781, "native"),
    "argentine_ant": (68165, "invasive"),
    "pavement_ant": (569552, "invasive"),
    "fire_ant": (67598, "invasive"),
}
LICENSES = "cc0,cc-by,cc-by-sa,cc-by-nc,cc-by-nc-sa"
OUT = Path(__file__).parent


def get(params):
    url = "https://api.inaturalist.org/v1/observations?" + urllib.parse.urlencode(params)
    req = urllib.request.Request(url, headers={"User-Agent": "adopt-a-nest-eval/0.1"})
    return json.load(urllib.request.urlopen(req, timeout=30))["results"]


def item(key, status, obs):
    photo = obs["photos"][0]
    lat, lng = (obs.get("location") or "0,0").split(",")
    return {
        "species_key": key,
        "status": status,
        "photo_url": photo["url"].replace("square", "medium"),
        "observation_url": obs["uri"],
        "license": photo.get("license_code"),
        "attribution": photo.get("attribution"),
        "observed_on": obs.get("observed_on"),
        "lat": round(float(lat), 2),
        "lng": round(float(lng), 2),
    }


test, refs = [], []
for key, (taxon, status) in TAXA.items():
    params = {"taxon_id": taxon, "quality_grade": "research", "photo_license": LICENSES,
              "photos": "true", "per_page": 60, "order_by": "votes"}
    if key == "fire_ant":
        params["place_id"] = 14  # California
    else:
        params.update(lat=37.87, lng=-122.26, radius=100)
    rows = [o for o in get(params) if o.get("photos") and o["photos"][0].get("license_code")]
    picked = rows[:: max(1, len(rows) // (TEST_PER_SPECIES + REF_PER_SPECIES))]
    refs += [item(key, status, o) for o in picked[:REF_PER_SPECIES]]
    test += [item(key, status, o) for o in picked[REF_PER_SPECIES:REF_PER_SPECIES + TEST_PER_SPECIES]]
    print(f"{key:18} refs {min(REF_PER_SPECIES, len(picked))}  test {len(picked[REF_PER_SPECIES:REF_PER_SPECIES + TEST_PER_SPECIES])}")
    time.sleep(1)

(OUT / "testset.json").write_text(json.dumps(test, indent=1))
(OUT / "references.json").write_text(json.dumps(refs, indent=1))
print(f"wrote {len(test)} test photos and {len(refs)} reference photos")

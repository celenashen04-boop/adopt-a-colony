// Sample colonies so the map is not empty on first launch. Locations and
// entries are illustrative; others' nests are shown at approximate spots.

const DAY = 24 * 60 * 60 * 1000;

export function seedState(now = Date.now()) {
  const nests = [
    {
      id: "n017",
      num: 17,
      name: "Juniper",
      lat: 37.8752,
      lng: -122.2431,
      place: "Canyon edge path",
      species: "winter_ant",
      status: "adopted",
      guardian: "me",
      shelter: "logs",
      createdAt: now - 21 * DAY,
      sample: true,
      reports: [
        { id: "r2", kind: "buried", note: "Leaf blower pile pushed onto the entrance this morning.", date: now - 1 * DAY, mine: false },
      ],
      entries: [
        {
          id: "e3",
          date: now - 7 * DAY,
          photo: null,
          note: "About 20 ants at noon, 12°C. Busy entrance.",
          observations: ["active", "entrance_open"],
          count: "6-20",
        },
        {
          id: "e2",
          date: now - 14 * DAY,
          photo: null,
          note: "Leaves raked right up to the hole. Reported to grounds staff.",
          observations: ["entrance_open", "disturbed"],
          count: "1-5",
        },
        {
          id: "e1",
          date: now - 21 * DAY,
          photo: null,
          note: "First photo, stake placed.",
          observations: ["active"],
          count: "6-20",
        },
      ],
    },
    { id: "n004", num: 4, name: "Oak Hollow", lat: 37.8826, lng: -122.2712, place: "Live Oak Park", species: "velvety_tree_ant", status: "adopted", guardian: "other" },
    { id: "n009", num: 9, name: "Creekside", lat: 37.8727, lng: -122.2628, place: "Strawberry Creek", species: "winter_ant", status: "adopted", guardian: "other" },
    { id: "n012", num: 12, name: "Seedfall", lat: 37.8703, lng: -122.3165, place: "César Chávez Park", species: "harvester_ant", status: "adopted", guardian: "other" },
    { id: "n014", num: 14, name: "Glade", lat: 37.8716, lng: -122.2563, place: "Faculty Glade", species: "winter_ant", status: "unadopted", guardian: null,
      reports: [{ id: "r1", kind: "trampled", note: "A shortcut across the lawn runs right over the entrance.", date: now - 2 * DAY, mine: false }] },
    { id: "n015", num: 15, name: "Rose Steps", lat: 37.8859, lng: -122.2637, place: "Rose Garden", species: "field_ant", status: "unadopted", guardian: null },
    { id: "n016", num: 16, name: "Ohlone", lat: 37.8731, lng: -122.2781, place: "Ohlone Park", species: "odorous_house_ant", status: "unadopted", guardian: null },
    { id: "n011", num: 11, name: "Shattuck sighting", lat: 37.8697, lng: -122.2682, place: "Downtown planters", species: "argentine_ant", status: "invasive", guardian: null },
  ].map((n) => ({ shelter: null, createdAt: now - 40 * DAY, sample: true, entries: [], reports: [], ...n }));

  return { version: 1, nests };
}

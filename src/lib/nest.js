import { SPECIES_BY_KEY } from "../data/species.js";
import { titleCase } from "./format.js";

// The species name shown on a nest: catalogue name when the AI matched a
// known Berkeley species, else the name the AI gave.
export function speciesName(nest) {
  const sp = SPECIES_BY_KEY[nest.species];
  if (sp) return sp.common;
  const ai = nest.identification;
  if (ai && ai.source === "ai" && ai.common) return titleCase(ai.common);
  return "Unidentified Ant";
}

export function speciesStatus(nest) {
  return SPECIES_BY_KEY[nest.species]?.status ?? nest.identification?.status ?? "unknown";
}

export function speciesScientific(nest) {
  const sp = SPECIES_BY_KEY[nest.species];
  if (sp) return sp.scientific;
  const ai = nest.identification;
  return ai && ai.source === "ai" && ai.scientific ? ai.scientific : null;
}

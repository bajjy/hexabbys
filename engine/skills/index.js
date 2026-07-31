import { CHTHONID_UNITS } from "./chthonids.js";
import { FUNGOID_UNITS } from "./fungoids.js";
import { HUMAN_UNITS } from "./humans.js";
import { SAVAGE_UNITS } from "./savages.js";

export const UNITS = Object.freeze({
  ...CHTHONID_UNITS,
  ...FUNGOID_UNITS,
  ...HUMAN_UNITS,
  ...SAVAGE_UNITS,
});

export function getSkill(unitType, skillId) {
  return UNITS[unitType]?.skills.find((entry) => entry.id === skillId) ?? null;
}

export function activeSkills(unitType) {
  return UNITS[unitType]?.skills.filter((entry) => entry.category !== "passive") ?? [];
}

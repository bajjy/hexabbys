import { buildUnitCatalog } from "./create-unit.js";

// All mechanical variables for each Savage skill live in this configuration.
export const SAVAGE_SKILL_CONFIG = Object.freeze({
  shambler: {
    nameKey: "unit.shambler.name", faction: "savages", movement: 3, origin: "savage",
    skills: [
      { id: "claw", nameKey: "skill.shambler.claw.name", category: "melee" },
      { id: "regeneration", nameKey: "skill.shambler.regeneration.name", category: "passive", variables: { regenerateOnActivation: true } },
    ],
  },
  shadow: {
    nameKey: "unit.shadow.name", faction: "savages", movement: 4, origin: "savage",
    skills: [
      { id: "shadowTentacles", nameKey: "skill.shadow.shadowTentacles.name", category: "melee" },
      { id: "intangibility", nameKey: "skill.shadow.intangibility.name", category: "passive", variables: { ignoreBind: true } },
    ],
  },
  arsonist: {
    nameKey: "unit.arsonist.name", faction: "savages", movement: 2, origin: "savage",
    skills: [
      { id: "flamethrower", nameKey: "skill.arsonist.flamethrower.name", category: "ranged", variables: { range: 3, radius: 1, success: 5, resolver: "radiusAttack", damageType: "fire" } },
      { id: "hardening", nameKey: "skill.arsonist.hardening.name", category: "passive", variables: { immunity: "fire" } },
    ],
  },
  caveDweller: {
    nameKey: "unit.caveDweller.name", faction: "savages", movement: 2, origin: "savage",
    skills: [
      { id: "hallucinations", nameKey: "skill.caveDweller.hallucinations.name", category: "distortion", variables: { range: 4, success: 3, resolver: "hallucinations" } },
      { id: "daze", nameKey: "skill.caveDweller.daze.name", category: "distortion", variables: { range: 4, success: 4, resolver: "daze" } },
    ],
  },
  creature: {
    nameKey: "unit.creature.name", faction: "savages", movement: 3, origin: "savage",
    skills: [
      { id: "acidSlime", nameKey: "skill.creature.acidSlime.name", category: "melee" },
      { id: "lure", nameKey: "skill.creature.lure.name", category: "buff", variables: { range: 3, success: 4, resolver: "pull" } },
    ],
  },
  swamper: {
    nameKey: "unit.swamper.name", faction: "savages", movement: 2, origin: "savage",
    skills: [
      { id: "quagmire", nameKey: "skill.swamper.quagmire.name", category: "passive", variables: { tileMovementMaximum: 1 } },
      { id: "defense", nameKey: "skill.swamper.defense.name", category: "passive", variables: { attackedPenalty: { melee: -1, ranged: -1 } } },
    ],
  },
  fang: {
    nameKey: "unit.fang.name", faction: "savages", movement: 3, origin: "savage",
    skills: [
      { id: "sharpTeeth", nameKey: "skill.fang.sharpTeeth.name", category: "melee", variables: { success: 5 } },
      { id: "charge", nameKey: "skill.fang.charge.name", category: "buff", variables: { range: 2, success: 4, resolver: "charge" } },
    ],
  },
  maliciousOne: {
    nameKey: "unit.maliciousOne.name", faction: "savages", movement: 3, origin: "savage",
    skills: [
      { id: "jump", nameKey: "skill.maliciousOne.jump.name", category: "movement", variables: { range: 3, jump: true } },
      { id: "concussion", nameKey: "skill.maliciousOne.concussion.name", category: "melee", variables: { radius: 1, success: 5, afterMovement: true, bind: false, targeting: "self", resolver: "areaSingleRoll" } },
      { id: "invulnerability", nameKey: "skill.maliciousOne.invulnerability.name", category: "passive", variables: { attackedPenalty: { ranged: -1 } } },
    ],
  },
});

export const SAVAGE_UNITS = buildUnitCatalog(SAVAGE_SKILL_CONFIG);

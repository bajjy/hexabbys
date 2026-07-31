import { buildUnitCatalog } from "./create-unit.js";

// All mechanical variables for each Fungoid skill live in this configuration.
export const FUNGOID_SKILL_CONFIG = Object.freeze({
  mistwalker: {
    nameKey: "unit.mistwalker.name", faction: "fungoids", movement: 3, origin: "core",
    skills: [
      { id: "hallucinations", nameKey: "skill.mistwalker.hallucinations.name", category: "distortion", variables: { range: 4, success: 4, resolver: "hallucinations" } },
      { id: "mold", nameKey: "skill.mistwalker.mold.name", category: "distortion", variables: { range: 3, success: 4, duration: "persistent", resolver: "mold" } },
    ],
  },
  webWeaver: {
    nameKey: "unit.webWeaver.name", faction: "fungoids", movement: 2, origin: "core",
    skills: [
      { id: "control", nameKey: "skill.webWeaver.control.name", category: "distortion", variables: { range: 4, success: 4, duration: "persistent", resolver: "controlWounded" } },
      { id: "parasites", nameKey: "skill.webWeaver.parasites.name", category: "distortion", variables: { range: 4, success: 4, duration: "persistent", resolver: "controlSavages", maxTargets: 2 } },
    ],
  },
  sporocyte: {
    nameKey: "unit.sporocyte.name", faction: "fungoids", movement: 3, origin: "core",
    skills: [
      { id: "parasitism", nameKey: "skill.sporocyte.parasitism.name", category: "melee", variables: { range: 1, success: 4, duration: "persistent", resolver: "parasitism" } },
    ],
  },
  firefly: {
    nameKey: "unit.firefly.name", faction: "fungoids", movement: 3, origin: "core",
    skills: [
      { id: "daze", nameKey: "skill.firefly.daze.name", category: "distortion", variables: { range: 4, success: 3, resolver: "daze" } },
      { id: "parasites", nameKey: "skill.firefly.parasites.name", category: "distortion", variables: { range: 4, success: 4, duration: "persistent", resolver: "controlSavages", maxTargets: 2 } },
    ],
  },
  fungusQueen: {
    nameKey: "unit.fungusQueen.name", faction: "fungoids", movement: 2, origin: "core",
    skills: [
      { id: "microphage", nameKey: "skill.fungusQueen.microphage.name", category: "summoning", variables: { range: 1, success: 4, summon: "microphage", limitGroup: "queenSpawn", limit: 3 } },
      { id: "sporophageSpit", nameKey: "skill.fungusQueen.sporophageSpit.name", category: "summoning", variables: { range: 3, success: 4, summon: "sporophage", limitGroup: "queenSpawn", limit: 3 } },
    ],
  },
  rottingOne: {
    nameKey: "unit.rottingOne.name", faction: "fungoids", movement: 2, origin: "core",
    skills: [
      { id: "delegation", nameKey: "skill.rottingOne.delegation.name", category: "distortion", variables: { range: 4, success: 3, duration: "oneTime", resolver: "delegation" } },
      { id: "bonds", nameKey: "skill.rottingOne.bonds.name", category: "distortion", variables: { radius: 2, success: 4, areaEffect: true, aura: true, duration: "oneTime", status: "noMelee" } },
    ],
  },
  microphage: {
    nameKey: "unit.microphage.name", faction: "fungoids", movement: 2, origin: "spawned",
    skills: [
      { id: "explosion", nameKey: "skill.microphage.explosion.name", category: "distortion", variables: { radius: 1, success: 4, afterMovement: true, suicide: true, targeting: "self", resolver: "explosion", excludeFaction: "fungoids" } },
      { id: "fastDeath", nameKey: "skill.microphage.fastDeath.name", category: "passive", variables: { fastDeath: true, deathExplosion: true } },
    ],
  },
  sporophage: {
    nameKey: "unit.sporophage.name", faction: "fungoids", movement: 0, origin: "spawned",
    skills: [
      { id: "paralysis", nameKey: "skill.sporophage.paralysis.name", category: "distortion", variables: { radius: 1, success: 4, areaEffect: true, status: "skip", excludeFaction: "fungoids" } },
      { id: "fastDeath", nameKey: "skill.sporophage.fastDeath.name", category: "passive", variables: { fastDeath: true, diesAfterImmediate: true } },
    ],
  },
});

export const FUNGOID_UNITS = buildUnitCatalog(FUNGOID_SKILL_CONFIG);

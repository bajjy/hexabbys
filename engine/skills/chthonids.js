import { buildUnitCatalog } from "./create-unit.js";

// All mechanical variables for each Chthonid skill live in this configuration.
export const CHTHONID_SKILL_CONFIG = Object.freeze({
  dualFaced: {
    nameKey: "unit.dualFaced.name", faction: "chthonids", movement: 3, origin: "core", variables: { bodies: 2 },
    skills: [
      { id: "shred", nameKey: "skill.dualFaced.shred.name", category: "melee" },
      { id: "unity", nameKey: "skill.dualFaced.unity.name", category: "buff", variables: { success: 3, resolver: "unity" } },
      { id: "connection", nameKey: "skill.dualFaced.connection.name", category: "passive", variables: { resolver: "connection" } },
    ],
  },
  guardian: {
    nameKey: "unit.guardian.name", faction: "chthonids", movement: 3, origin: "core",
    skills: [
      { id: "timeLord", nameKey: "skill.guardian.timeLord.name", category: "distortion", variables: { range: 4, success: 3, resolver: "timeLord" } },
      { id: "chainDeath", nameKey: "skill.guardian.chainDeath.name", category: "distortion", variables: { range: 3, success: 3, resolver: "chainDeath", simultaneous: true } },
    ],
  },
  legion: {
    nameKey: "unit.legion.name", faction: "chthonids", movement: 3, origin: "core",
    skills: [
      { id: "castling", nameKey: "skill.legion.castling.name", category: "distortion", variables: { range: 3, radius: 3, success: 3, resolver: "castling" } },
      { id: "thousandFaces", nameKey: "skill.legion.thousandFaces.name", category: "buff", variables: { range: 3, success: 3, duration: "oneTime", resolver: "copySkills" } },
    ],
  },
  arcanum: {
    nameKey: "unit.arcanum.name", faction: "chthonids", movement: 3, origin: "core",
    skills: [
      { id: "menagerie", nameKey: "skill.arcanum.menagerie.name", category: "summoning", variables: { range: 1, success: 3, summon: "randomSavage", limit: 1 } },
      { id: "paralyzingStrike", nameKey: "skill.arcanum.paralyzingStrike.name", category: "melee", variables: { range: 2, success: 3, status: "skip", damage: false, bind: true, afterMovement: true, mountainSight: true } },
    ],
  },
  deathleaper: {
    nameKey: "unit.deathleaper.name", faction: "chthonids", movement: 4, origin: "core",
    skills: [
      { id: "vacuum", nameKey: "skill.deathleaper.vacuum.name", category: "distortion", variables: { range: 3, success: 3, duration: "oneTime", status: "vacuum", alsoSkip: true } },
      { id: "piercingLeap", nameKey: "skill.deathleaper.piercingLeap.name", category: "distortion", variables: { range: 4, success: 2, resolver: "piercingLeap", simultaneous: true } },
    ],
  },
  gravekeeper: {
    nameKey: "unit.gravekeeper.name", faction: "chthonids", movement: 3, origin: "core",
    skills: [
      { id: "corpseVenom", nameKey: "skill.gravekeeper.corpseVenom.name", category: "ranged", variables: { range: 2, success: 4, resolver: "piercingLine" } },
      { id: "carrionEater", nameKey: "skill.gravekeeper.carrionEater.name", category: "distortion", variables: { range: 5, success: 4, resolver: "carrionEater" } },
    ],
  },
});

export const CHTHONID_UNITS = buildUnitCatalog(CHTHONID_SKILL_CONFIG);

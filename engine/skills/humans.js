import { buildUnitCatalog } from "./create-unit.js";

// All mechanical variables for each Human skill live in this configuration.
export const HUMAN_SKILL_CONFIG = Object.freeze({
  ballistician: {
    nameKey: "unit.ballistician.name", faction: "humans", movement: 2, origin: "core",
    skills: [
      { id: "ballista", nameKey: "skill.ballistician.ballista.name", category: "ranged", variables: { range: 2, success: 4, resolver: "ballista" } },
      { id: "tracerRound", nameKey: "skill.ballistician.tracerRound.name", category: "ranged", variables: { range: 3, success: 4, duration: "oneTime", status: "marked", damage: false } },
    ],
  },
  tank: {
    nameKey: "unit.tank.name", faction: "humans", movement: 2, origin: "core",
    skills: [
      { id: "meatGrinder", nameKey: "skill.tank.meatGrinder.name", category: "melee", variables: { radius: 1, success: 4, afterMovement: true, targeting: "self", resolver: "explosion" } },
      { id: "defense", nameKey: "skill.tank.defense.name", category: "passive", variables: { attackedPenalty: { melee: -1, ranged: -1 } } },
    ],
  },
  cleric: {
    nameKey: "unit.cleric.name", faction: "humans", movement: 2, origin: "core",
    skills: [
      { id: "prayer", nameKey: "skill.cleric.prayer.name", category: "distortion", variables: { range: 2, success: 4, resolver: "prayer", modes: ["healing", "concentration", "exorcism"] } },
    ],
  },
  pyrotechnician: {
    nameKey: "unit.pyrotechnician.name", faction: "humans", movement: 2, origin: "core",
    skills: [
      { id: "fireBlast", nameKey: "skill.pyrotechnician.fireBlast.name", category: "ranged", variables: { range: 3, radius: 1, success: 4, resolver: "radiusAttack" } },
      { id: "teleport", nameKey: "skill.pyrotechnician.teleport.name", category: "distortion", variables: { range: 3, success: 4, resolver: "teleportTarget" } },
    ],
  },
  assassin: {
    nameKey: "unit.assassin.name", faction: "humans", movement: 3, origin: "core",
    skills: [
      { id: "slash", nameKey: "skill.assassin.slash.name", category: "melee" },
      { id: "hook", nameKey: "skill.assassin.hook.name", category: "buff", variables: { range: 3, success: 4, resolver: "pull" } },
      { id: "stealth", nameKey: "skill.assassin.stealth.name", category: "passive", variables: { untargetableAt: 4 } },
    ],
  },
  fighter: {
    nameKey: "unit.fighter.name", faction: "humans", movement: 3, origin: "core",
    skills: [
      { id: "lunge", nameKey: "skill.fighter.lunge.name", category: "melee" },
      { id: "acceleration", nameKey: "skill.fighter.acceleration.name", category: "buff", variables: { success: 4, movementBonus: 2, duration: "activation" } },
    ],
  },
  sniper: {
    nameKey: "unit.sniper.name", faction: "humans", movement: 2, origin: "core",
    skills: [
      { id: "rifle", nameKey: "skill.sniper.rifle.name", category: "ranged", variables: { range: 4, success: 4, minimumRange: 3 } },
      { id: "telescopicSight", nameKey: "skill.sniper.telescopicSight.name", category: "buff", variables: { success: 4, rangedRangeBonus: 1, duration: "activation" } },
      { id: "blindSpot", nameKey: "skill.sniper.blindSpot.name", category: "passive", variables: { rangedMinimum: 3 } },
    ],
  },
  mechanic: {
    nameKey: "unit.mechanic.name", faction: "humans", movement: 2, origin: "core",
    skills: [
      { id: "demolitionDrone", nameKey: "skill.mechanic.demolitionDrone.name", category: "summoning", variables: { range: 1, success: 4, summon: "demolitionDrone", limitGroup: "mechanicDrone", limit: 2 } },
      { id: "jammingDrone", nameKey: "skill.mechanic.jammingDrone.name", category: "summoning", variables: { range: 1, success: 4, summon: "jammingDrone", limitGroup: "mechanicDrone", limit: 2 } },
    ],
  },
  demolitionDrone: {
    nameKey: "unit.demolitionDrone.name", faction: "humans", movement: 3, origin: "drone",
    skills: [
      { id: "explosion", nameKey: "skill.demolitionDrone.explosion.name", category: "distortion", variables: { radius: 1, success: 4, afterMovement: true, suicide: true, targeting: "self", resolver: "explosion" } },
      { id: "fastDeath", nameKey: "skill.demolitionDrone.fastDeath.name", category: "passive", variables: { fastDeath: true } },
    ],
  },
  jammingDrone: {
    nameKey: "unit.jammingDrone.name", faction: "humans", movement: 3, origin: "drone",
    skills: [
      { id: "jammingField", nameKey: "skill.jammingDrone.jammingField.name", category: "passive", variables: { radius: 2, enemyRollPenalty: -1 } },
      { id: "fastDeath", nameKey: "skill.jammingDrone.fastDeath.name", category: "passive", variables: { fastDeath: true } },
    ],
  },
});

export const HUMAN_UNITS = buildUnitCatalog(HUMAN_SKILL_CONFIG);

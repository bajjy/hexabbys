export { UNITS, activeSkills, getSkill } from "./skills/index.js";
export { FACILITIES, LANDSCAPES, TERRAIN } from "./board/terrain.js";
import { translate } from "./i18n/index.js";

function localizeCatalog(config, keyPrefix) {
  return Object.freeze(Object.fromEntries(
    Object.entries(config).map(([id, entry]) => [
      id,
      Object.freeze({
        ...entry,
        nameKey: `${keyPrefix}.${id}.name`,
        name: translate(`${keyPrefix}.${id}.name`),
      }),
    ]),
  ));
}

export const CATEGORY = Object.freeze({
  movement: { endsActivation: false },
  melee: { success: 4, range: 1, damage: true, bind: true, afterMovement: true },
  ranged: { success: 4, damage: true, lineOfSight: true },
  distortion: { success: 4, range: 0 },
  summoning: { success: 4, range: 1 },
  buff: { success: 4, range: 0 },
  passive: {},
});

export const FACTION_CONFIG = Object.freeze({
  chthonids: {
    core: ["dualFaced", "guardian", "legion", "arcanum", "deathleaper", "gravekeeper"],
    ability: "teleportation",
  },
  fungoids: {
    core: ["mistwalker", "webWeaver", "sporocyte", "firefly", "fungusQueen", "rottingOne"],
    ability: "sporeRebirth",
    organicVulnerability: true,
  },
  humans: {
    core: ["ballistician", "tank", "cleric", "pyrotechnician", "assassin", "fighter", "sniper", "mechanic"],
    ability: "tacticalRelocation",
  },
});

export const FACTIONS = localizeCatalog(FACTION_CONFIG, "faction");

export const SAVAGE_DECK = Object.freeze([
  "shambler", "shadow", "arsonist", "caveDweller", "creature", "swamper", "fang", "maliciousOne",
]);

export const TROPHY_SUBSTANCE_CONFIG = Object.freeze({
  liqueur: { resolver: "reviveAdjacent" },
  stimulant: { nextRoll: 1 },
  secondChance: { reroll: true },
  energetic: { movementBonus: 1 },
  hashish: { ignoreBind: true },
  powerSolution: { fireflyExtraSkill: true },
});

export const TROPHY_SUBSTANCES = localizeCatalog(TROPHY_SUBSTANCE_CONFIG, "trophy.substance");

export const CANONICAL_TOTEM_CONFIG = Object.freeze({
  sharpSpike: { category: "melee", range: 1, success: 4 },
  sphereOfChains: { resolver: "chainDeath", category: "distortion", range: 3, success: 4 },
  transformation: { resolver: "copySkills", category: "buff", range: 3, success: 4 },
  paralyzer: { category: "distortion", range: 2, success: 4, status: "skip" },
  scrollOfVacuum: { category: "distortion", range: 3, success: 4, status: "vacuum", alsoSkip: true },
  teleport: { resolver: "teleportTarget", category: "distortion", range: 3, success: 4 },
  hallucinogen: { resolver: "hallucinations", category: "distortion", range: 4, success: 4 },
  spores: { resolver: "controlWounded", category: "distortion", range: 4, success: 4, duration: "persistent" },
  mutagen: { resolver: "copySkills", category: "buff", range: 3, success: 4 },
  marker: { category: "ranged", range: 3, success: 4, status: "marked" },
  stoneFist: { category: "melee", range: 1, success: 4 },
  sealOfPurity: { resolver: "prayer", category: "distortion", range: 2, success: 4 },
  scrollOfTeleportation: { resolver: "teleportTarget", category: "distortion", range: 3, success: 4 },
  hook: { resolver: "pull", category: "buff", range: 3, success: 4 },
  rustyKnife: { category: "melee", range: 1, success: 4 },
  steamFist: { category: "ranged", range: 3, success: 4 },
  details: { resolver: "activateDrone" },
  cloakOfShadows: { category: "buff", success: 4, status: "intangible", duration: "oneTime" },
  fireball: { resolver: "radiusAttack", category: "ranged", range: 2, radius: 1, success: 5 },
  bottleOfGlue: { category: "ranged", range: 3, success: 4, status: "skip" },
  dazes: { resolver: "daze", category: "distortion", range: 4, success: 4 },
  germination: { category: "summoning", range: 1, success: 4, summon: "microphage", limitGroup: "queenSpawn", limit: 3 },
  intangibility: { category: "distortion", radius: 2, success: 4, areaEffect: true, aura: true, duration: "oneTime", status: "noMelee" },
  claw: { category: "melee", range: 1, success: 4 },
  dazeEssence: { resolver: "daze", category: "distortion", range: 4, success: 4 },
  acidSlime: { category: "melee", range: 1, success: 4 },
  sharpTeeth: { category: "melee", range: 1, success: 5 },
  monsterClaws: { category: "melee", range: 1, success: 4 },
});

export const CANONICAL_TOTEMS = localizeCatalog(CANONICAL_TOTEM_CONFIG, "trophy.totem");

export const EVENTS = Object.freeze([]);

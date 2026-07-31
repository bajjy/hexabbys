import { translate } from "../i18n/index.js";

/*
 * EDITING TERRAIN AND FACILITIES
 * 1. Add one stable ID to TERRAIN_CONFIG.
 * 2. Put its name/description under terrain.<id>.* in i18n/strings.en.js.
 * 3. Set kind to "landscape" or "facility".
 * 4. Add only the mechanical flags the engine should apply.
 *
 * This raw configuration contains no display text. TERRAIN is the localized
 * runtime catalog retained for engine/UI compatibility.
 */
export const TERRAIN_CONFIG = Object.freeze({
  plain: {
    nameKey: "terrain.plain.name",
    descriptionKey: "terrain.plain.description",
    kind: "landscape",
    moveCost: 1,
  },
  forest: {
    nameKey: "terrain.forest.name",
    descriptionKey: "terrain.forest.description",
    kind: "landscape",
    moveCost: 2,
  },
  mountain: {
    nameKey: "terrain.mountain.name",
    descriptionKey: "terrain.mountain.description",
    kind: "landscape",
    impassable: true,
    blocksSight: true,
  },
  water: {
    nameKey: "terrain.water.name",
    descriptionKey: "terrain.water.description",
    kind: "landscape",
    impassable: true,
  },
  hill: {
    nameKey: "terrain.hill.name",
    descriptionKey: "terrain.hill.description",
    kind: "landscape",
    moveCost: 1,
    rangedRange: 1,
  },
  fortification: {
    nameKey: "terrain.fortification.name",
    descriptionKey: "terrain.fortification.description",
    kind: "facility",
    moveCost: 1,
    meleeRoll: 1,
  },
  powerSite: {
    nameKey: "terrain.powerSite.name",
    descriptionKey: "terrain.powerSite.description",
    kind: "facility",
    moveCost: 1,
    distortionRoll: 1,
  },
  cave: {
    nameKey: "terrain.cave.name",
    descriptionKey: "terrain.cave.description",
    kind: "facility",
    moveCost: 1,
    spawnSavage: true,
    spawnCount: 1,
    activationTiming: "savageStepAfterExploration",
  },
  cradle: {
    nameKey: "terrain.cradle.name",
    descriptionKey: "terrain.cradle.description",
    kind: "facility",
    moveCost: 1,
    summoningRoll: 1,
  },
});

function localizeTerrain(config) {
  return Object.freeze(Object.fromEntries(
    Object.entries(config).map(([id, entry]) => [
      id,
      Object.freeze({
        id,
        ...entry,
        name: translate(entry.nameKey),
        description: translate(entry.descriptionKey),
      }),
    ]),
  ));
}

export const TERRAIN = localizeTerrain(TERRAIN_CONFIG);

export const FACILITIES = Object.freeze(Object.fromEntries(
  Object.entries(TERRAIN).filter(([, config]) => config.kind === "facility"),
));

export const LANDSCAPES = Object.freeze(Object.fromEntries(
  Object.entries(TERRAIN).filter(([, config]) => config.kind === "landscape"),
));

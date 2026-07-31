/*
 * TILE EDITING GUIDE
 *
 * TILE_SHAPE is physical geometry and normally must not change.
 * FIELD_LAYOUTS controls where complete physical tiles are placed.
 * DIGITAL_TILE_FACE_CONFIG controls the terrain printed/generated on each
 * hidden face. Face cells use the visible labels C1...C12, never array indexes.
 * TILE_GENERATION_CONFIG controls probabilities and standard setup quantities.
 */
export const TILE_GENERATION_CONFIG = Object.freeze({
  ordinaryTilesPerPlayer: 3,
  defaultSeed: 104729,
  startTile: Object.freeze({
    terrainId: "plain",
    faceNameKey: "tileFace.start.name",
  }),
  dwelling: Object.freeze({
    chance: 0.70,
    cell: "C8",
    terrainId: "cave",
  }),
});

// Authoritative physical form from references/single_tile.png: rows 2, 3, 4, 3.
export const TILE_SHAPE = Object.freeze([
  { id: "C1", q: 0, r: 0 }, { id: "C2", q: 1, r: 0 },
  { id: "C3", q: -1, r: 1 }, { id: "C4", q: 0, r: 1 }, { id: "C5", q: 1, r: 1 },
  { id: "C6", q: -2, r: 2 }, { id: "C7", q: -1, r: 2 },
  { id: "C8", q: 0, r: 2 }, { id: "C9", q: 1, r: 2 },
  { id: "C10", q: -2, r: 3 }, { id: "C11", q: -1, r: 3 }, { id: "C12", q: 0, r: 3 },
]);

// Backward-compatible export used by scenario/tests.
export const TILE_CELLS = TILE_SHAPE;

// Complete-edge attachment vectors on the physical tile lattice.
export const TILE_DIRECTIONS = Object.freeze([
  { u: 1, v: 0 }, { u: 0, v: 1 }, { u: -1, v: 1 },
  { u: -1, v: 0 }, { u: 0, v: -1 }, { u: 1, v: -1 },
]);

// Verified layouts transcribed from references/2_player_field.png and 3_player_field.png.
export const FIELD_LAYOUTS = Object.freeze({
  2: {
    starts: [{ u: -3, v: 2 }, { u: 2, v: -1 }],
    maps: [
      { u: -2, v: 1 }, { u: -1, v: 1 }, { u: -1, v: 0 },
      { u: 0, v: 0 }, { u: 0, v: -1 }, { u: 1, v: -1 },
    ],
    centralTileIds: ["map-3", "map-4"],
  },
  3: {
    starts: [{ u: -2, v: 2 }, { u: 1, v: -3 }, { u: 3, v: -1 }],
    maps: [
      { u: -1, v: 1 }, { u: -1, v: 0 }, { u: 0, v: 0 },
      { u: 0, v: 1 }, { u: 1, v: 0 }, { u: 1, v: -1 },
      { u: 0, v: -1 }, { u: 1, v: -2 }, { u: 2, v: -1 },
    ],
    centralTileIds: ["map-3"],
  },
});

/*
 * Temporary deterministic digital face deck.
 * To change a face, edit only its cells map. Omitted cells are Plain.
 * Example: cells: { C4: "forest", C8: "hill" }.
 */
export const DIGITAL_TILE_FACE_CONFIG = Object.freeze([
  { id: "deepForest", nameKey: "tileFace.deepForest.name", cells: { C4: "forest", C7: "forest", C8: "forest", C11: "forest" } },
  { id: "highGround", nameKey: "tileFace.highGround.name", cells: { C5: "hill", C8: "hill", C2: "fortification" } },
  { id: "oldBastion", nameKey: "tileFace.oldBastion.name", cells: { C8: "fortification", C11: "powerSite" } },
  { id: "abyssalFocus", nameKey: "tileFace.abyssalFocus.name", cells: { C8: "powerSite" } },
  { id: "savageDen", nameKey: "tileFace.savageDen.name", cells: { C8: "cave", C3: "fortification", C4: "forest" } },
  { id: "livingCradle", nameKey: "tileFace.livingCradle.name", cells: { C8: "cradle", C11: "powerSite" } },
  { id: "floodedPass", nameKey: "tileFace.floodedPass.name", cells: { C7: "water", C8: "water", C11: "water", C12: "fortification" } },
  { id: "brokenPeaks", nameKey: "tileFace.brokenPeaks.name", cells: { C4: "mountain", C8: "mountain", C12: "mountain", C1: "fortification", C6: "hill" } },
  { id: "wildFrontier", nameKey: "tileFace.wildFrontier.name", cells: { C3: "forest", C8: "cave", C11: "hill", C12: "fortification" } },
  { id: "desertedVillage", nameKey: "tileFace.desertedVillage.name", cells: { C8: "cave", C11: "fortification", C12: "cave" } },
  { id: "riverCrossing", nameKey: "tileFace.riverCrossing.name", cells: { C8: "water", C11: "water", C12: "fortification" } },
  { id: "sacredSpring", nameKey: "tileFace.sacredSpring.name", cells: { C8: "cave", C11: "fortification", C12: "cave" } },
  { id: "forgottenOutpost", nameKey: "tileFace.forgottenOutpost.name", cells: { C8: "cave", C11: "powerSite", C12: "cave" } },
]);

// Backward-compatible name for consumers; entries remain raw and language-neutral.
export const DIGITAL_TILE_FACES = DIGITAL_TILE_FACE_CONFIG;

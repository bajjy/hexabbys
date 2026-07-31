import { keyOf } from "./geometry.js";
import {
  DIGITAL_TILE_FACES, FIELD_LAYOUTS, TILE_CELLS, TILE_DIRECTIONS, TILE_GENERATION_CONFIG,
} from "./board/tile-config.js";
import { translate } from "./i18n/index.js";

export { TILE_CELLS, TILE_DIRECTIONS } from "./board/tile-config.js";

function latticeToCellOrigin({ u, v }) {
  return {
    q: 4 * u + 2 * v,
    r: -2 * u + 2 * v,
  };
}

function rotateList(values, amount) {
  if (!values.length) return [];
  const offset = ((amount % values.length) + values.length) % values.length;
  return [...values.slice(offset), ...values.slice(0, offset)];
}

function seededChance(seed, index) {
  let value = ((Number(seed) || TILE_GENERATION_CONFIG.defaultSeed) ^ Math.imul(index + 1, 0x9e3779b9)) >>> 0;
  value ^= value >>> 16;
  value = Math.imul(value, 0x7feb352d);
  value ^= value >>> 15;
  value = Math.imul(value, 0x846ca68b);
  value ^= value >>> 16;
  return (value >>> 0) / 0x100000000;
}

function prepareDigitalFace(face, seed, index) {
  const cells = Object.fromEntries(
    Object.entries(face.cells).filter(([, terrainId]) => terrainId !== TILE_GENERATION_CONFIG.dwelling.terrainId),
  );
  if (seededChance(seed, index) < TILE_GENERATION_CONFIG.dwelling.chance) {
    cells[TILE_GENERATION_CONFIG.dwelling.cell] = TILE_GENERATION_CONFIG.dwelling.terrainId;
  }
  return {
    ...face,
    faceName: cells[TILE_GENERATION_CONFIG.dwelling.cell] === TILE_GENERATION_CONFIG.dwelling.terrainId
      ? translate("scenario.dwellingSuffix", { face: translate(face.nameKey) })
      : translate(face.nameKey),
    cells,
  };
}

function buildTile({ id, position, tileType, startPlayer, face, contributedBy }) {
  const origin = latticeToCellOrigin(position);
  const cells = TILE_CELLS.map((local, index) => {
    const q = origin.q + local.q;
    const r = origin.r + local.r;
    return {
      id: keyOf(q, r),
      q,
      r,
      tileId: id,
      tileType,
      startPlayer,
      localIndex: index,
      localLabel: local.id,
      terrain: tileType === "start"
        ? TILE_GENERATION_CONFIG.startTile.terrainId
        : (face?.cells?.[local.id] ?? TILE_GENERATION_CONFIG.startTile.terrainId),
      revealed: tileType === "start",
    };
  });
  return {
    tile: {
      id,
      tileType,
      startPlayer,
      contributedBy,
      lattice: { ...position },
      orientation: 0,
      faceDown: tileType !== "start",
      faceName: face?.faceName ?? translate(TILE_GENERATION_CONFIG.startTile.faceNameKey),
      cellIds: cells.map((cell) => cell.id),
    },
    cells,
  };
}

export function createStandardScenario(playerCount, { mapSeed = 0 } = {}) {
  const layout = FIELD_LAYOUTS[playerCount];
  if (!layout) {
    throw new Error(translate("scenario.unsupportedPlayers"));
  }

  const faceDeck = rotateList(DIGITAL_TILE_FACES, Number(mapSeed) || 0);
  const built = [];

  layout.starts.forEach((position, playerIndex) => {
    built.push(buildTile({
      id: `start-${playerIndex + 1}`,
      position,
      tileType: "start",
      startPlayer: playerIndex,
    }));
  });

  layout.maps.forEach((position, index) => {
    const face = prepareDigitalFace(faceDeck[index % faceDeck.length], mapSeed, index);
    built.push(buildTile({
      id: `map-${index + 1}`,
      position,
      tileType: "map",
      face,
      contributedBy: index % playerCount,
    }));
  });

  const tiles = built.map((entry) => entry.tile);
  const cells = built.flatMap((entry) => entry.cells);
  const centralCells = layout.centralTileIds.flatMap(
    (tileId) => tiles.find((tile) => tile.id === tileId)?.cellIds ?? [],
  );

  return {
    id: `standard-${playerCount}-player`,
    name: translate("scenario.name", { players: playerCount }),
    disclaimer: translate("scenario.disclaimer"),
    mode: "standardElimination",
    playerCount,
    verifiedPhysicalLayout: true,
    cells,
    tiles,
    centralCells,
    events: [],
    savageDeck: ["shambler", "shadow", "arsonist", "caveDweller", "creature", "swamper", "fang", "maliciousOne"],
  };
}

export function createTestScenario(playerCount, { mapSeed = 0 } = {}) {
  const scenario = createStandardScenario(playerCount, { mapSeed });
  return {
    ...scenario,
    id: `test-lab-${playerCount}-player`,
    name: translate("scenario.testLab.name", { players: playerCount }),
    disclaimer: translate("scenario.testLab.disclaimer"),
    mode: "testSandbox",
    cells: scenario.cells.map((cell) => ({ ...cell, revealed: true })),
    tiles: scenario.tiles.map((tile) => ({ ...tile, faceDown: false })),
  };
}

// Backward-compatible name used by the existing client and tests.
export const createSchematicScenario = createStandardScenario;

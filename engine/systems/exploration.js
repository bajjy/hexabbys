import { TERRAIN } from "../board/terrain.js";
import { axialDistance } from "../geometry.js";
import { translate } from "../i18n/index.js";
import { UNITS } from "../skills/index.js";

export const EXPLORATION_CONFIG = Object.freeze({
  revealAllAdjacentTiles: true,
  spawnFacilityFlag: "spawnSavage",
  spawnedController: null,
});

export function resolveExploration(ctx) {
  const tileIds = new Set(ctx.explorationPreview().tileIds);
  for (const tileId of tileIds) revealTile(ctx, tileId, true);
  ctx.state.lastExploration = [...tileIds];
  if (!tileIds.size) {
    ctx.log("exploration", translate("engine.log.noExploration", { player: ctx.currentPlayer().name }));
  }
}

export function revealTile(ctx, tileId, spawn = true) {
  const tile = ctx.state.tiles[tileId];
  if (!tile || !tile.faceDown) return;
  tile.faceDown = false;
  const cells = Object.values(ctx.state.cells).filter((cell) => cell.tileId === tileId);
  cells.forEach((cell) => { cell.revealed = true; });
  ctx.state.revealedThisTurn.push(tileId);
  ctx.log("exploration", translate("engine.log.tileReveal", { tile: tileId }));
  if (!spawn) return;
  for (const cave of cells.filter((cell) => TERRAIN[cell.terrain]?.spawnSavage)) {
    spawnCaveSavage(ctx, cave);
  }
}

export function spawnCaveSavage(ctx, cave) {
  const type = drawSavageType(ctx);
  let destination = cave;
  if (destination.occupantId || TERRAIN[destination.terrain]?.impassable) {
    destination = Object.values(ctx.state.cells)
      .filter((cell) => (
        cell.tileId === cave.tileId
        && cell.revealed
        && !cell.occupantId
        && !TERRAIN[cell.terrain]?.impassable
      ))
      .sort((a, b) => axialDistance(cave, a) - axialDistance(cave, b))[0];
  }
  if (!destination) {
    ctx.state.savageDeck.unshift(type);
    ctx.log("savage", translate("engine.log.savageNoCell", {
      savage: UNITS[type].name,
      tile: cave.tileId,
    }));
    return;
  }
  const savage = ctx.createUnit(type, ctx.currentPlayer().id, destination.id, {
    spawnTileId: cave.tileId,
    revealingPlayerId: ctx.currentPlayer().id,
  });
  savage.controllerId = EXPLORATION_CONFIG.spawnedController;
  ctx.state.spawnedSavagesThisTurn.push(savage.id);
  ctx.log("savage", translate("engine.log.savageSpawn", {
    savage: UNITS[type].name,
    cell: destination.id,
  }));
}

export function drawSavageType(ctx) {
  if (!ctx.state.savageDeck.length) {
    ctx.state.savageDeck = ctx.state.savageDiscard.splice(0);
    if (!ctx.state.savageDeck.length) ctx.fail("SAVAGE_DECK", "engine.error.savageDeck");
  }
  return ctx.state.savageDeck.shift();
}

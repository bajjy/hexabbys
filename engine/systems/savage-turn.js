import { CATEGORY, TERRAIN, activeSkills } from "../catalog.js";
import { shortestPath } from "../geometry.js";
import { translate } from "../i18n/index.js";
import {
  SAVAGE_CONTROL_MODES,
  selectSavageAction,
  selectSavageMovementTarget,
} from "../../dai/savage-control.js";

export const SAVAGE_TURN_CONFIG = Object.freeze({
  hostileCategories: ["melee", "ranged", "distortion"],
  fallbackSuccess: 4,
  uncontrolledController: null,
  dazeResolver: "daze",
  skipLogKey: "engine.log.savageSkip",
  vacuumLogKey: "engine.log.savageVacuum",
});

export function resolveSavageStep(ctx) {
  ctx.state.savageQueue = Object.values(ctx.state.units)
    .filter((unit) => (
      unit.origin === "savage"
      && unit.state !== "dead"
      && unit.controllerId === SAVAGE_TURN_CONFIG.uncontrolledController
      && !unit.createdBy
      && !ctx.state.releasedSavages.includes(unit.id)
      && (ctx.state.spawnedSavagesThisTurn.includes(unit.id)
        || unit.revealingPlayerId === ctx.currentPlayer().id)
    ))
    .map((unit) => unit.id);
  continueSavageQueue(ctx);
}

export function continueSavageQueue(ctx) {
  while (ctx.state.savageQueue.length && !ctx.state.pending.length) {
    const savage = ctx.getUnit(ctx.state.savageQueue.shift());
    if (savage) runSavageActivation(ctx, savage);
  }
}

function hostileSkills(type) {
  return activeSkills(type).filter((entry) => SAVAGE_TURN_CONFIG.hostileCategories.includes(entry.category));
}

function resolveSuccessfulSkill(ctx, savage, skill, target, roll) {
  if (roll.final < (skill.success ?? SAVAGE_TURN_CONFIG.fallbackSuccess)) return;
  const declaration = { targetId: target.id };
  if (skill.resolver === SAVAGE_TURN_CONFIG.dazeResolver) {
    declaration.destinationId = ctx.forcedMovementOptions(target.id).legalNext[0];
    declaration.route = [target.cellId, declaration.destinationId];
  }
  ctx.resolveSkill(savage, skill, declaration, roll);
}

export function runSavageActivation(ctx, savage, declaredChoice = null) {
  if (savage.controllerId !== SAVAGE_TURN_CONFIG.uncontrolledController) return;
  if (savage.state === "wounded" && ctx.hasPassive(savage, "regenerateOnActivation")) {
    savage.state = "alive";
  }
  if (savage.state !== "alive") return;
  if (savage.skipMarkers > 0) {
    savage.skipMarkers -= 1;
    savage.skipSources ??= [];
    savage.skipSources.shift();
    ctx.log("skip", translate(SAVAGE_TURN_CONFIG.skipLogKey, { savage: ctx.getCard(savage).name }));
    return;
  }
  if (ctx.hasStatus(savage, "vacuum")) {
    ctx.log("savage", translate(SAVAGE_TURN_CONFIG.vacuumLogKey, { savage: ctx.getCard(savage).name }));
    return;
  }
  const enemies = Object.values(ctx.state.units).filter((unit) => (
    unit.state !== "dead"
    && (unit.origin !== "savage" || unit.controllerId !== SAVAGE_TURN_CONFIG.uncontrolledController)
    && unit.id !== savage.id
    && unit.cellId
    && unit.controllerId !== savage.controllerId
    && !ctx.hasStatus(unit, "vacuum")
  ));
  if (!enemies.length) return;
  enemies.sort((a, b) => ctx.distance(savage.cellId, a.cellId) - ctx.distance(savage.cellId, b.cellId));
  const closestDistance = ctx.distance(savage.cellId, enemies[0].cellId);
  const tiedClosest = enemies.filter((unit) => ctx.distance(savage.cellId, unit.cellId) === closestDistance);

  const choices = tiedClosest.flatMap((target) => hostileSkills(savage.type)
    .filter((entry) => (
      ctx.distance(savage.cellId, target.cellId)
        <= (entry.range ?? CATEGORY[entry.category]?.range ?? 0)
    ))
    .filter((entry) => (
      entry.resolver !== SAVAGE_TURN_CONFIG.dazeResolver
      || ctx.forcedMovementOptions(target.id).legalNext.length
    ))
    .map((entry) => ({
      targetId: target.id,
      skillId: entry.id,
      targetState: target.state,
      resolver: entry.resolver,
      category: entry.category,
      damage: entry.damage ?? CATEGORY[entry.category]?.damage ?? false,
      success: entry.success ?? SAVAGE_TURN_CONFIG.fallbackSuccess,
      label: translate("engine.savage.choiceLabel", {
        skill: entry.name,
        target: ctx.getCard(target).name,
        cell: target.cellId,
      }),
    })));

  let chosen = declaredChoice;
  if (!chosen) {
    const decision = selectSavageAction({
      mode: ctx.state.options?.savageControlMode,
      choices,
      savage,
      players: ctx.state.players,
      units: Object.values(ctx.state.units),
      distance: ctx.distance,
      rollD6: ctx.rollD6,
    });
    const automatic = ctx.state.options?.savageControlMode === SAVAGE_CONTROL_MODES.DAI_SAVAGE_BASE;
    ctx.log("savage", automatic
      ? translate("engine.log.savageDaiControl", { savage: ctx.getCard(savage).name })
      : translate("engine.log.savageControl", {
        controller: ctx.state.players.find((player) => player.id === decision.controllerId)?.name
          ?? translate("engine.log.savageProcedure"),
        savage: ctx.getCard(savage).name,
      }));
    if (decision.requiresHuman) {
      ctx.state.pending.push({
        type: "savageChoice",
        savageId: savage.id,
        controllerId: decision.controllerId,
        prompt: translate("engine.savage.choicePrompt", { savage: ctx.getCard(savage).name }),
        choices,
      });
      return;
    }
    chosen = decision.choice;
  }

  const movementTarget = selectSavageMovementTarget({
    mode: ctx.state.options?.savageControlMode,
    targets: tiedClosest,
  });
  const target = chosen ? ctx.requireUnit(chosen.targetId) : movementTarget;
  if (!target) return;
  const hostile = chosen ? ctx.effectiveSkill(savage, chosen.skillId) : null;
  if (hostile) {
    const roll = ctx.rollFor(savage, hostile, target);
    ctx.log("savage", translate("engine.log.savageAttack", {
      savage: ctx.getCard(savage).name,
      skill: hostile.name,
      target: ctx.getCard(target).name,
      roll: roll.final,
    }));
    resolveSuccessfulSkill(ctx, savage, hostile, target, roll);
    return;
  }

  const startCell = ctx.getCell(savage.cellId);
  const currentDistance = ctx.distance(savage.cellId, target.cellId);
  const reachableTowardTarget = Object.values(ctx.state.cells)
    .filter((cell) => (
      cell.tileId === savage.spawnTileId
      && cell.revealed
      && !TERRAIN[cell.terrain]?.impassable
      && (!cell.occupantId || cell.id === savage.cellId)
    ))
    .map((cell) => ({
      cell,
      distance: ctx.distance(cell.id, target.cellId),
      result: shortestPath({
        start: startCell,
        goal: cell,
        cellAt: (id) => ctx.getCell(id),
        canEnter: (next) => (
          next.tileId === savage.spawnTileId
          && next.revealed
          && !TERRAIN[next.terrain]?.impassable
          && (!next.occupantId || next.id === savage.cellId)
        ),
        movementCost: (next) => TERRAIN[next.terrain]?.moveCost ?? 1,
        maximum: ctx.getCard(savage).movement,
      }),
    }))
    .filter((entry) => entry.result && entry.distance < currentDistance)
    .sort((a, b) => (
      a.distance - b.distance
      || a.result.cost - b.result.cost
      || a.cell.id.localeCompare(b.cell.id)
    ));
  const result = reachableTowardTarget[0]?.result ?? null;
  if (!result || result.path.length <= 1) return;
  const destinationId = result.path.at(-1);
  if (!destinationId || destinationId === savage.cellId) return;

  ctx.setUnitCell(savage, destinationId);
  ctx.log("savage", translate("engine.log.savageMove", {
    savage: ctx.getCard(savage).name,
    cell: destinationId,
    target: ctx.getCard(target).name,
  }));
  const followUp = hostileSkills(savage.type).find((entry) => (
    ctx.distance(savage.cellId, target.cellId)
      <= (entry.range ?? CATEGORY[entry.category]?.range ?? 0)
  ));
  if (!followUp) return;
  const roll = ctx.rollFor(savage, followUp, target);
  ctx.log("savage", translate("engine.log.savageFollowup", {
    savage: ctx.getCard(savage).name,
    skill: followUp.name,
    roll: roll.final,
  }));
  resolveSuccessfulSkill(ctx, savage, followUp, target, roll);
}

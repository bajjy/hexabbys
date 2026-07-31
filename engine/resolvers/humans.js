import { neighbors, keyOf, shortestPath } from "../geometry.js";
import { TERRAIN } from "../board/terrain.js";
import { translate } from "../i18n/index.js";

// Human resolver variables are centralized here, above all implementation.
export const HUMAN_RESOLVER_CONFIG = Object.freeze({
  prayer: { modes: ["healing", "concentration", "exorcism"], concentrationModifier: 1 },
  teleportTarget: { range: 3 },
  pull: { destinationDistance: 1 },
  ballista: { range: 2, secondaryAdjacency: 1 },
  activateDrone: { reasonKey: "resolver.reason.detailsTotem" },
});

export const HUMAN_RESOLVERS = Object.freeze({
  prayer: (ctx, source, skill, declaration) => {
    const target = ctx.requireUnit(declaration.targetId);
    if (declaration.mode === "healing") ctx.revive(target, false);
    else if (declaration.mode === "concentration") {
      ctx.linkedUnits(target).forEach((linked) => {
        linked.effects.push(ctx.effect(source.id, "nextRoll", {
          modifier: HUMAN_RESOLVER_CONFIG.prayer.concentrationModifier,
          duration: "nextRoll",
        }));
      });
    } else if (declaration.mode === "exorcism") {
      const negative = ctx.state.effects.find((entry) => (
        entry.targetId === target.id && entry.modifier < 0 && entry.category === "distortion"
      ));
      if (negative) ctx.removeEffect(negative.id);
    } else {
      ctx.fail("MODE", "resolver.prayerMode");
    }
  },

  teleportTarget: (ctx, source, skill, declaration) => {
    const target = declaration.targetId ? ctx.requireUnit(declaration.targetId) : source;
    const destination = ctx.requireCell(declaration.destinationId);
    if (ctx.distance(target.cellId, destination.id) > HUMAN_RESOLVER_CONFIG.teleportTarget.range) {
      ctx.fail("RANGE", "resolver.teleportRange");
    }
    ctx.requireEmptyLegalDestination(destination);
    ctx.setUnitCell(target, destination.id);
    ctx.trackMoved(target);
  },

  pull: (ctx, source, skill, declaration) => {
    const target = ctx.requireUnit(declaration.targetId);
    const adjacent = neighbors(ctx.getCell(source.cellId))
      .map((cell) => ctx.getCell(keyOf(cell.q, cell.r)))
      .filter((cell) => cell && !cell.occupantId && !TERRAIN[cell.terrain]?.impassable)
      .sort((a, b) => ctx.distance(target.cellId, a.id) - ctx.distance(target.cellId, b.id))[0];
    if (!adjacent) ctx.fail("DESTINATION", "resolver.pullDestination");
    const result = shortestPath({
      start: ctx.getCell(target.cellId),
      goal: adjacent,
      cellAt: (id) => ctx.getCell(id),
      canEnter: (cell, goal) => ctx.canTraverse(target, cell, goal),
      maximum: Infinity,
    });
    if (!result) ctx.fail("ROUTE", "resolver.pullRoute");
    ctx.setUnitCell(target, adjacent.id);
    ctx.trackMoved(target);
  },

  ballista: (ctx, source, skill, declaration) => {
    const config = HUMAN_RESOLVER_CONFIG.ballista;
    const [primary, secondary] = ctx.declarationTargets(declaration);
    if (!primary) ctx.fail("TARGET", "resolver.ballistaTarget");
    ctx.damage(primary, source, skill.name);
    if (secondary) {
      if (ctx.distance(primary.cellId, secondary.cellId) !== config.secondaryAdjacency
          || ctx.distance(source.cellId, secondary.cellId) > config.range
          || !ctx.hasLineOfSight(source, secondary)) {
        ctx.fail("SECOND_TARGET", "resolver.ballistaSecondary");
      }
      const secondRoll = ctx.rollFor(source, skill, secondary);
      if (secondRoll.final >= skill.success) ctx.damage(secondary, source, skill.name);
    }
  },

  activateDrone: (ctx, source, skill, declaration) => {
    const drone = ctx.requireUnit(declaration.targetId);
    if (drone.controllerId !== source.controllerId || drone.origin !== "drone" || drone.state !== "alive") {
      ctx.fail("DRONE", "resolver.droneTarget");
    }
    ctx.activate(drone.id, {
      immediate: true,
      reason: translate(HUMAN_RESOLVER_CONFIG.activateDrone.reasonKey),
    });
  },
});

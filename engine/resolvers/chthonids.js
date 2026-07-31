import { activeSkills } from "../skills/index.js";
import { hexLine, keyOf, neighbors } from "../geometry.js";
import { translate } from "../i18n/index.js";

// Chthonid resolver variables are centralized here, above all implementation.
export const CHTHONID_RESOLVER_CONFIG = Object.freeze({
  unity: { partnerDistance: 1 },
  timeLord: { faction: "chthonids", repeatReasonKey: "resolver.reason.timeLordRepeat" },
  chainDeath: { spreadsThroughAdjacentUnits: true },
  castling: { radius: 3, targets: 2 },
  copySkills: { idPrefix: "copy-" },
  piercingLeap: { maximumPath: 4, crossedTargetSuccess: 4 },
  piercingLine: { cellsBeyondPrimary: 1 },
  carrionEater: { destinationDistance: 1 },
});

export const CHTHONID_RESOLVERS = Object.freeze({
  unity: (ctx, source, skill, declaration) => {
    const partner = Object.values(ctx.state.units).find((unit) => (
      unit.linkId && unit.linkId === source.linkId && unit.id !== source.id && unit.state !== "dead"
    ));
    if (!partner) ctx.fail("PARTNER", "resolver.partnerMissing");
    const destination = ctx.requireCell(declaration.destinationId);
    if (ctx.distance(destination.id, partner.cellId) !== CHTHONID_RESOLVER_CONFIG.unity.partnerDistance) {
      ctx.fail("ADJACENCY", "resolver.unityAdjacency");
    }
    ctx.requireEmptyLegalDestination(destination);
    ctx.setUnitCell(source, destination.id);
    ctx.trackMoved(source);
  },

  timeLord: (ctx, source, skill, declaration) => {
    const config = CHTHONID_RESOLVER_CONFIG.timeLord;
    const target = ctx.requireUnit(declaration.targetId);
    if (target.controllerId !== source.controllerId || target.faction !== config.faction
        || target.state !== "alive" || !target.cellId) {
      ctx.fail("TIME_TARGET", "resolver.timeLordTarget");
    }
    const completed = [...ctx.state.completedActivations].reverse().find((entry) => (
      entry.unitId === target.id && entry.round === ctx.state.round
    ));
    if (!completed) ctx.fail("HISTORY", "resolver.historyMissing");
    const snapshot = ctx.snapshots.get(completed.snapshotId);
    if (!snapshot) ctx.fail("HISTORY", "resolver.snapshotMissing");
    const affectedIds = new Set([target.id, ...(completed.affectedUnitIds ?? [])]);
    for (const cell of Object.values(ctx.state.cells)) {
      if (cell.occupantId && affectedIds.has(cell.occupantId)) cell.occupantId = null;
    }
    for (const id of affectedIds) {
      const restored = snapshot.units[id];
      if (restored) ctx.state.units[id] = ctx.clone(restored);
      else delete ctx.state.units[id];
    }
    for (const id of affectedIds) {
      const restored = ctx.state.units[id];
      if (!restored?.cellId) continue;
      const cell = ctx.getCell(restored.cellId);
      if (cell.occupantId && !affectedIds.has(cell.occupantId)) {
        ctx.fail("TIME_PARADOX", "resolver.timeParadox", { unit: ctx.getCard(restored).name, cell: cell.id });
      }
      cell.occupantId = id;
    }
    const affectedEffects = new Set(completed.affectedEffectIds ?? []);
    ctx.state.effects = ctx.state.effects.filter((effect) => !affectedEffects.has(effect.id));
    ctx.state.effects.push(...snapshot.effects.filter((effect) => affectedEffects.has(effect.id)).map(ctx.clone));
    ctx.log("rewind", ctx.text("resolver.timeLordLog", { unit: ctx.getCard(target).name }));
    ctx.activate(target.id, {
      immediate: true,
      reason: translate(config.repeatReasonKey),
    });
  },

  chainDeath: (ctx, source, skill, declaration) => {
    const start = ctx.requireUnit(declaration.targetId);
    const affected = [];
    const queue = [start];
    const seen = new Set();
    while (queue.length) {
      const current = queue.shift();
      if (seen.has(current.id)) continue;
      seen.add(current.id);
      affected.push(current);
      for (const coordinate of neighbors(ctx.getCell(current.cellId))) {
        const occupantId = ctx.getCell(keyOf(coordinate.q, coordinate.r))?.occupantId;
        if (occupantId && !seen.has(occupantId)) queue.push(ctx.getUnit(occupantId));
      }
    }
    const hits = affected.filter((target) => ctx.rollFor(source, skill, target).final >= skill.success);
    hits.forEach((target) => ctx.damage(target, source, skill.name));
  },

  castling: (ctx, source, skill, declaration) => {
    const [a, b] = ctx.declarationTargets(declaration);
    if (!a || !b || a.id === b.id) ctx.fail("TARGETS", "resolver.castlingTargets");
    const radius = CHTHONID_RESOLVER_CONFIG.castling.radius;
    if (ctx.distance(source.cellId, a.cellId) > radius || ctx.distance(source.cellId, b.cellId) > radius) {
      ctx.fail("RADIUS", "resolver.castlingRadius");
    }
    const aCell = a.cellId;
    const bCell = b.cellId;
    ctx.getCell(aCell).occupantId = null;
    ctx.getCell(bCell).occupantId = null;
    try {
      ctx.requireEmptyLegalDestination(ctx.getCell(bCell));
      ctx.requireEmptyLegalDestination(ctx.getCell(aCell));
      ctx.occupy(a, bCell);
      ctx.occupy(b, aCell);
      ctx.trackMoved(a);
      ctx.trackMoved(b);
    } catch (error) {
      ctx.occupy(a, aCell);
      ctx.occupy(b, bCell);
      throw error;
    }
  },

  copySkills: (ctx, source, skill, declaration) => {
    const target = ctx.requireUnit(declaration.targetId);
    source.copiedSkills = activeSkills(target.type).map((copied) => ({
      sourceId: source.id,
      copiedFromUnitId: target.id,
      grantedBySkillId: skill.id,
      grantedBySkillName: skill.name,
      provenance: skill.provenance ?? null,
      expiresBeforePlayerTurnOf: source.controllerId,
      createdRound: ctx.state.round,
      skill: { ...copied, id: `${CHTHONID_RESOLVER_CONFIG.copySkills.idPrefix}${copied.id}` },
    }));
  },

  piercingLeap: (ctx, source, skill, declaration) => {
    const config = CHTHONID_RESOLVER_CONFIG.piercingLeap;
    const destination = ctx.requireCell(declaration.destinationId);
    const route = declaration.route
      ?? hexLine(ctx.getCell(source.cellId), destination).map((cell) => keyOf(cell.q, cell.r));
    if (route.length - 1 > config.maximumPath || route[0] !== source.cellId || route.at(-1) !== destination.id) {
      ctx.fail("LEAP_PATH", "resolver.leapPath");
    }
    ctx.requireEmptyLegalDestination(destination);
    const crossed = [...new Set(route.slice(1, -1)
      .map((id) => ctx.getCell(id)?.occupantId).filter(Boolean))]
      .map((id) => ctx.getUnit(id));
    ctx.setUnitCell(source, destination.id);
    ctx.trackMoved(source);
    const hits = crossed.filter((target) => (
      ctx.rollFor(source, { ...skill, success: config.crossedTargetSuccess }, target).final
        >= config.crossedTargetSuccess
    ));
    hits.forEach((target) => ctx.damage(target, source, skill.name));
  },

  piercingLine: (ctx, source, skill, declaration) => {
    const primary = ctx.requireUnit(declaration.targetId);
    const sourceCell = ctx.getCell(source.cellId);
    const targetCell = ctx.getCell(primary.cellId);
    if (!sourceCell || !targetCell) ctx.fail("PIERCING_LINE_POSITION", "resolver.piercingLinePosition");
    const line = hexLine(sourceCell, targetCell);
    const preceding = line.at(-2) ?? sourceCell;
    const dq = targetCell.q - preceding.q;
    const dr = targetCell.r - preceding.r;
    const beyond = ctx.getCell(keyOf(targetCell.q + dq, targetCell.r + dr));
    // Capture the complete line before damage: defeating a Wounded primary
    // removes it from the board, but the printed piercing effect still
    // continues through the hex it occupied.
    ctx.damage(primary, source, skill.name);
    if (beyond?.occupantId) ctx.damage(ctx.getUnit(beyond.occupantId), source, skill.name);
  },

  carrionEater: (ctx, source, skill, declaration) => {
    const target = ctx.requireUnit(declaration.targetId);
    if (target.state !== "wounded") ctx.fail("WOUNDED", "resolver.woundedCarrion");
    const destination = ctx.requireCell(declaration.destinationId);
    if (ctx.distance(source.cellId, destination.id) !== CHTHONID_RESOLVER_CONFIG.carrionEater.destinationDistance) {
      ctx.fail("ADJACENCY", "resolver.gravekeeperAdjacency");
    }
    ctx.requireEmptyLegalDestination(destination);
    ctx.setUnitCell(target, destination.id);
    ctx.trackMoved(target);
  },
});

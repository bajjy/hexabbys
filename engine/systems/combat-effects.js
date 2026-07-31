import { CATEGORY, getSkill } from "../catalog.js";
import { axialDistance } from "../geometry.js";
import { translate } from "../i18n/index.js";

export const COMBAT_CONFIG = Object.freeze({
  fallbackSuccess: 4,
  trophyAwardRange: 3,
  defaultEffectCategory: "distortion",
  uncontrolledSavageController: null,
});

function linkedTargets(ctx, unit) {
  if (!unit?.linkId) return [unit];
  return Object.values(ctx.state.units).filter((entry) =>
    entry.linkId === unit.linkId && entry.state !== "dead");
}

export function createEffect(ctx, sourceId, type, extra = {}) {
  const source = ctx.getUnit(sourceId);
  return {
    id: `e${++ctx.state.sequence}`,
    sourceId,
    type,
    category: extra.category ?? COMBAT_CONFIG.defaultEffectCategory,
    createdRound: ctx.state.round,
    createdByPlayerId: source?.controllerId
      ?? ctx.state.players[ctx.state.currentPlayerIndex]?.id
      ?? null,
    ...extra,
  };
}

export function applyStatus(ctx, target, status, source, duration = "instant", details = {}) {
  for (const linked of linkedTargets(ctx, target)) {
    if (status === "skip") {
      linked.skipMarkers += 1;
      linked.skipSources ??= [];
      linked.skipSources.push({
        sourceId: source.id,
        name: details.name ?? status,
        provenance: details.provenance ?? null,
        createdRound: ctx.state.round,
      });
    }
    else {
      ctx.state.effects.push(createEffect(ctx, source.id, status, {
        targetId: linked.id,
        duration,
        name: details.name ?? status,
        provenance: details.provenance ?? null,
      }));
    }
  }
}

export function hasStatus(ctx, unit, status) {
  return unit.effects.some((entry) => entry.type === status)
    || ctx.state.effects.some((entry) => entry.targetId === unit.id && entry.type === status)
    || ctx.state.effects.some((entry) => {
      if (!entry.aura || entry.type !== status || !unit.cellId) return false;
      const source = ctx.getUnit(entry.sourceId);
      return source?.cellId && source.state !== "dead"
        && ctx.distance(source.cellId, unit.cellId) <= entry.radius;
    });
}

export function statusSourceController(ctx, unit, status) {
  const effect = ctx.state.effects.find((entry) => entry.targetId === unit.id && entry.type === status);
  return ctx.getUnit(effect?.sourceId)?.controllerId ?? null;
}

export function hasPassive(ctx, unit, property) {
  return ctx.getCard(unit)?.skills.some((entry) => entry.category === "passive" && entry[property]);
}

export function resolveRadius(ctx, source, skill, declaration, excludeSelf = false) {
  const centerId = declaration.centerCellId ?? source.cellId;
  const center = ctx.requireCell(centerId);
  const targets = Object.values(ctx.state.units).filter((unit) => (
    unit.state !== "dead"
    && unit.cellId
    && axialDistance(center, ctx.getCell(unit.cellId)) <= skill.radius
    && !(excludeSelf && unit.id === source.id)
    && (!skill.excludeFaction || unit.faction !== skill.excludeFaction)
    && !hasStatus(ctx, unit, "vacuum")
  ));
  if (skill.areaEffect) {
    for (const target of targets) {
      if (skill.damage !== false && (skill.damage || CATEGORY[skill.category]?.damage)) {
        damage(ctx, target, source, skill.name, skill.damageType);
      }
      if (skill.status) applyStatus(ctx, target, skill.status, source, skill.duration, {
        name: skill.name,
        provenance: skill.provenance ?? null,
      });
    }
    return;
  }
  const hits = targets.filter((target) => (
    ctx.rollFor(source, skill, target).final >= (skill.success ?? COMBAT_CONFIG.fallbackSuccess)
  ));
  hits.forEach((target) => {
    if (skill.damage !== false
        && (skill.damage || CATEGORY[skill.category]?.damage || skill.resolver === "explosion")) {
      damage(ctx, target, source, skill.name, skill.damageType);
    }
    if (skill.status) applyStatus(ctx, target, skill.status, source, skill.duration, {
      name: skill.name,
      provenance: skill.provenance ?? null,
    });
  });
}

export function damage(ctx, target, killer, reason, damageType = null) {
  if (!target || target.state === "dead" || hasStatus(ctx, target, "vacuum")) return;
  if (damageType && ctx.getCard(target).skills.some((entry) => entry.immunity === damageType)) {
    ctx.log("immune", translate("engine.log.immune", { unit: ctx.getCard(target).name, damageType }));
    return;
  }
  if (hasPassive(ctx, target, "fastDeath")) {
    if (hasPassive(ctx, target, "deathExplosion") && !target.deathExplosionResolved) {
      target.deathExplosionResolved = true;
      resolveRadius(ctx, target, getSkill(target.type, "explosion"), {}, true);
    }
    kill(ctx, target, killer, reason);
    return;
  }
  if (target.state === "alive") {
    target.state = "wounded";
    ctx.log("damage", translate("engine.log.damage", { unit: ctx.getCard(target).name, reason }));
    mirrorLinkedState(ctx, target, "wounded");
    endEffectsFromSource(ctx, target.id);
  } else {
    kill(ctx, target, killer, reason);
  }
}

export function kill(ctx, target, killer, reason) {
  if (!target || target.state === "dead") return;
  target.lastCellId = target.cellId;
  target.state = "dead";
  if (target.cellId && ctx.getCell(target.cellId)?.occupantId === target.id) {
    ctx.getCell(target.cellId).occupantId = null;
  }
  target.cellId = null;
  endEffectsFromSource(ctx, target.id);
  mirrorLinkedState(ctx, target, "dead");
  if (target.hostOf) {
    const parasite = ctx.getUnit(target.hostOf);
    if (parasite) {
      ctx.log("control", translate("resolver.parasitismControlEnd", {
        parasite: ctx.getCard(parasite).name,
        host: ctx.getCard(target).name,
        reason: translate("engine.reason.hostDeath"),
      }), {
        sourceId: parasite.id,
        targetId: target.id,
        controllerId: target.ownerId,
        active: false,
        mechanism: "parasitism",
      });
      target.hostOf = null;
      parasite.embeddedIn = null;
      kill(ctx, parasite, killer, translate("engine.reason.hostDeath"));
    }
  }
  if (target.embeddedIn) {
    const host = ctx.getUnit(target.embeddedIn);
    if (host) {
      host.hostOf = null;
      host.controllerId = host.origin === "savage" ? null : host.ownerId;
      host.copiedSkills = host.copiedSkills.filter((entry) => entry.sourceId !== target.id);
      ctx.log("control", translate("resolver.parasitismControlEnd", {
        parasite: ctx.getCard(target).name,
        host: ctx.getCard(host).name,
        reason: translate("engine.reason.parasiteRemoved"),
      }), {
        sourceId: target.id,
        targetId: host.id,
        controllerId: host.controllerId,
        active: false,
        mechanism: "parasitism",
      });
    }
    target.embeddedIn = null;
  }
  for (const trophy of target.trophies.splice(0)) {
    ctx.log("trophy", translate("engine.log.trophyReturn", { trophy: trophy.name }));
  }
  awardTrophy(ctx, target, killer);
  ctx.log("death", translate("engine.log.death", { unit: ctx.getCard(target).name, reason }));
}

export function mirrorLinkedState(ctx, unit, state) {
  if (!unit.linkId) return;
  for (const partner of Object.values(ctx.state.units).filter((entry) => (
    entry.linkId === unit.linkId && entry.id !== unit.id && entry.state !== "dead"
  ))) {
    partner.state = state;
    if (state === "wounded" || state === "dead") endEffectsFromSource(ctx, partner.id);
    if (state === "dead" && partner.cellId) {
      ctx.getCell(partner.cellId).occupantId = null;
      partner.cellId = null;
    }
  }
}

export function awardTrophy(ctx, dead, killer) {
  const canCarry = killer?.origin === "core"
    || (killer?.origin === "savage" && killer.controllerId !== COMBAT_CONFIG.uncontrolledSavageController);
  const deny = (reason) => ctx.log("trophy", translate("engine.log.trophyDenied", {
    killer: killer ? ctx.getCard(killer).name : translate("engine.log.noKiller"),
    dead: ctx.getCard(dead).name,
    reason,
  }), { awarded: false, killerId: killer?.id ?? null, deadId: dead.id, reason });
  if (!killer) return deny(translate("engine.trophy.noKiller"));
  if (killer.state !== "alive") return deny(translate("engine.trophy.killerNotAlive"));
  if (!canCarry) return deny(translate("engine.trophy.ineligibleKiller"));
  if (!killer.cellId) return deny(translate("engine.trophy.killerOffBoard"));
  const deathCell = dead.lastCellId ?? dead.cellId;
  if (deathCell && ctx.distance(killer.cellId, deathCell) > COMBAT_CONFIG.trophyAwardRange) {
    return deny(translate("engine.trophy.outOfRange", {
      distance: ctx.distance(killer.cellId, deathCell),
      range: COMBAT_CONFIG.trophyAwardRange,
    }));
  }
  if (dead.linkId) {
    const partnerAlive = Object.values(ctx.state.units).some((unit) => (
      unit.linkId === dead.linkId && unit.id !== dead.id && unit.state !== "dead"
    ));
    if (partnerAlive) return deny(translate("engine.trophy.linkedPartnerAlive"));
    if (killer.trophies.some((trophy) => trophy.linkId === dead.linkId)) {
      return deny(translate("engine.trophy.linkedAlreadyClaimed"));
    }
  }
  const trophy = {
    sharedTrophyId: `tr${++ctx.state.sequence}`,
    name: ctx.getCard(dead).name,
    unitType: dead.type,
    linkId: dead.linkId,
    effects: ctx.clone(ctx.getCard(dead).trophies),
  };
  linkedTargets(ctx, killer).forEach((recipient) => recipient.trophies.push(ctx.clone(trophy)));
  ctx.log("trophy", translate("engine.log.trophyAward", {
    killer: ctx.getCard(killer).name,
    dead: ctx.getCard(dead).name,
  }), { awarded: true, killerId: killer.id, deadId: dead.id, trophy });
}

export function revive(ctx, target, withSkip, details = {}) {
  if (target.state !== "wounded" || hasPassive(ctx, target, "fastDeath")) {
    ctx.fail("REVIVE", "engine.error.revive");
  }
  linkedTargets(ctx, target).forEach((linked) => {
    linked.state = "alive";
    if (withSkip) {
      linked.skipMarkers += 1;
      linked.skipSources ??= [];
      linked.skipSources.push({
        sourceId: details.sourceId ?? null,
        name: details.name ?? translate("engine.status.paralyzedName"),
        provenance: details.provenance ?? null,
        createdRound: ctx.state.round,
      });
    }
  });
  ctx.log("revive", translate("engine.log.revive", {
    unit: ctx.getCard(target).name,
    suffix: withSkip ? translate("engine.log.skipSuffix") : "",
  }));
}

export function control(ctx, source, target, skill) {
  linkedTargets(ctx, target).forEach((linked) => {
    linked.controllerId = source.controllerId;
    linked.cannotActRound = ctx.state.round;
    ctx.state.effects.push(createEffect(ctx, source.id, "control", {
      targetId: linked.id,
      rangeAnchorId: target.id,
      duration: "persistent",
      range: skill.range,
      name: skill.name,
      provenance: skill.provenance ?? null,
      mechanism: skill.resolver ?? "control",
    }));
  });
  ctx.log("control", translate("engine.log.control", {
    source: ctx.getCard(source).name,
    target: ctx.getCard(target).name,
  }), {
    sourceId: source.id,
    targetId: target.id,
    controllerId: source.controllerId,
    active: true,
    mechanism: skill.resolver ?? "control",
    effectName: skill.name,
    provenance: skill.provenance ?? null,
  });
}

export function removeUnit(ctx, unit, award = false) {
  if (unit.cellId && ctx.getCell(unit.cellId)?.occupantId === unit.id) {
    ctx.getCell(unit.cellId).occupantId = null;
  }
  unit.state = "dead";
  unit.cellId = null;
  endEffectsFromSource(ctx, unit.id);
  if (!award) unit.trophies = [];
}

export function endEffectsFromSource(ctx, sourceId) {
  const ending = ctx.state.effects.filter((effect) => effect.sourceId === sourceId);
  ending.forEach((effect) => {
    if (effect.type === "control") {
      const source = ctx.getUnit(sourceId);
      ctx.log("control", translate("engine.log.controlSourceEnd", {
        effect: effect.name ?? effect.type,
        source: source ? ctx.getCard(source).name : sourceId,
        state: source?.state ?? "removed",
      }), {
        sourceId,
        targetId: effect.targetId,
        active: false,
      });
    }
    removeEffect(ctx, effect.id);
  });
  for (const unit of Object.values(ctx.state.units)) {
    unit.copiedSkills = unit.copiedSkills.filter((entry) => entry.sourceId !== sourceId);
    if (unit.createdBy === sourceId && unit.state !== "dead") {
      kill(ctx, unit, null, translate("engine.reason.summonerRemoved"));
    }
  }
}

export function removeEffect(ctx, effectId) {
  const effect = ctx.state.effects.find((entry) => entry.id === effectId);
  if (effect?.type === "control") {
    const target = ctx.getUnit(effect.targetId);
    const anotherControl = ctx.state.effects.some((entry) =>
      entry.id !== effect.id && entry.type === "control" && entry.targetId === effect.targetId);
    if (target && target.state !== "dead" && !anotherControl) {
      target.controllerId = target.origin === "savage"
        ? COMBAT_CONFIG.uncontrolledSavageController
        : target.ownerId;
      if (target.origin === "savage") {
        target.spawnTileId = target.cellId
          ? ctx.getCell(target.cellId)?.tileId ?? target.spawnTileId
          : target.spawnTileId;
        for (const trophy of target.trophies.splice(0)) {
          ctx.log("trophy", translate("engine.log.trophyReturn", { trophy: trophy.name }));
        }
        if (!ctx.state.releasedSavages.includes(target.id)) ctx.state.releasedSavages.push(target.id);
      }
    }
  }
  ctx.state.effects = ctx.state.effects.filter((entry) => entry.id !== effectId);
}

export function expireEffects(ctx, timing, playerId) {
  const expires = ctx.state.effects.filter((effect) => (
    timing === "playerTurnEnd"
      && effect.duration === "playerTurn"
      && ctx.getUnit(effect.sourceId)?.controllerId === playerId
  ) || (timing === "playerTurnStart" && effect.duration === "activation")
    || (timing === "playerTurnStart"
      && effect.duration === "oneTime"
      && (effect.createdByPlayerId ?? ctx.getUnit(effect.sourceId)?.controllerId) === playerId
      && (effect.createdRound ?? ctx.state.round - 1) < ctx.state.round));
  expires.forEach((effect) => removeEffect(ctx, effect.id));
  if (timing === "playerTurnStart") {
    for (const unit of Object.values(ctx.state.units)) {
      unit.copiedSkills = unit.copiedSkills.filter((entry) => !(
        (entry.expiresBeforePlayerTurnOf
          ?? ctx.getUnit(entry.expiresBeforeActivationOf)?.controllerId) === playerId
        && (entry.createdRound ?? ctx.state.round - 1) < ctx.state.round
      ));
    }
  }
}

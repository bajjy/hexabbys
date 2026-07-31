import { CATEGORY, TERRAIN } from "../catalog.js";
import { activeSkills } from "../skills/index.js";
import { shortestPath } from "../geometry.js";
import { translate } from "../i18n/index.js";

// Fungoid resolver variables are centralized here, above all implementation.
export const FUNGOID_RESOLVER_CONFIG = Object.freeze({
  hallucinations: {
    categories: ["melee", "ranged", "distortion"],
    // These skills cannot legally be directed at an opponent, so they are not
    // Combat skills for Hallucinations even though they have a ranged category.
    excludedResolvers: [
      "activateDrone",
      "castling",
      "delegation",
      "hallucinations",
      "prayer",
      "timeLord",
      "unity",
    ],
    fallbackSuccess: 4,
  },
  mold: { alliedModifier: 1, enemyModifier: -1, effectNameKey: "resolver.effect.mold" },
  controlSavages: { minimumTargets: 1, maximumTargets: 2 },
  parasitism: {
    mechanism: "parasitism",
    hostSkillId: "host-parasitism",
    hostChangeReasonKey: "resolver.reason.parasitismHostChange",
    controlBeginKey: "resolver.parasitismControlBegin",
    controlEndKey: "resolver.parasitismControlEnd",
  },
  daze: { routeMaximum: "targetMovement" },
  delegation: { faction: "fungoids", range: 4, idPrefix: "delegated-" },
});

export const FUNGOID_RESOLVERS = Object.freeze({
  hallucinations: (ctx, source, skill, declaration) => {
    const config = FUNGOID_RESOLVER_CONFIG.hallucinations;
    const target = ctx.requireUnit(declaration.targetId);
    const candidates = ctx.effectiveSkills(target).filter((entry) =>
      config.categories.includes(entry.category)
      && !config.excludedResolvers.includes(entry.resolver)
      && (entry.range ?? CATEGORY[entry.category]?.range ?? 0) > 0);
    const forced = candidates.find((entry) => entry.id === declaration.forcedSkillId) ?? candidates[0];
    if (!forced) return;
    const enemies = Object.values(ctx.state.units)
      .filter((unit) => unit.id !== target.id && unit.state !== "dead" && unit.cellId)
      .filter((unit) => {
        const distance = ctx.distance(target.cellId, unit.cellId);
        if (distance > (forced.range ?? CATEGORY[forced.category]?.range ?? 0)
            || distance < (forced.minimumRange ?? 0)) return false;
        if (ctx.hasStatus(unit, "vacuum")) return false;
        if (unit.type === "assassin" && distance >= 4) return false;
        return !(forced.lineOfSight ?? CATEGORY[forced.category]?.lineOfSight)
          || ctx.hasLineOfSight(target, unit);
      })
      .sort((a, b) => ctx.distance(target.cellId, a.cellId) - ctx.distance(target.cellId, b.cellId));
    const closest = enemies.length ? ctx.distance(target.cellId, enemies[0].cellId) : Infinity;
    const nearest = enemies.filter((entry) => ctx.distance(target.cellId, entry.cellId) === closest);
    const forcedTarget = nearest.find((entry) => entry.id === declaration.forcedTargetId) ?? nearest[0];
    if (!forcedTarget) return;
    ctx.log("forced", ctx.text("resolver.hallucinationsForcedLog", {
      source: ctx.getCard(source).name,
      target: ctx.getCard(target).name,
      skill: forced.name,
      forcedTarget: ctx.getCard(forcedTarget).name,
    }), {
      sourceId: source.id,
      targetId: target.id,
      forcedSkillId: forced.id,
      forcedTargetId: forcedTarget.id,
      consumesNormalActivation: false,
    });
    const attackRoll = ctx.rollFor(target, forced, forcedTarget);
    if (attackRoll.final >= (forced.success ?? config.fallbackSuccess)) {
      const forcedDeclaration = {
        targetId: forcedTarget.id,
        targetIds: [forcedTarget.id],
      };
      if (forced.resolver === "daze") {
        const destinationId = [...ctx.forcedMovementOptions(forcedTarget.id).legalNext].sort()[0];
        if (!destinationId) return;
        forcedDeclaration.destinationId = destinationId;
        forcedDeclaration.route = [forcedTarget.cellId, destinationId];
      }
      ctx.resolveForcedSkill(target, forced, forcedDeclaration, attackRoll);
    }
  },

  mold: (ctx, source, skill, declaration) => {
    const config = FUNGOID_RESOLVER_CONFIG.mold;
    const target = ctx.requireUnit(declaration.targetId);
    const modifier = target.controllerId === source.controllerId
      ? config.alliedModifier
      : config.enemyModifier;
    ctx.linkedUnits(target).forEach((linked) => {
      ctx.state.effects.push(ctx.effect(source.id, "rollModifier", {
        targetId: linked.id,
        rangeAnchorId: target.id,
        modifier,
        duration: "persistent",
        range: skill.range,
        name: translate(config.effectNameKey),
        provenance: skill.provenance ?? null,
      }));
    });
  },

  controlWounded: (ctx, source, skill, declaration) => {
    const target = ctx.requireUnit(declaration.targetId);
    if (target.state !== "wounded") ctx.fail("WOUNDED", "resolver.woundedControl");
    ctx.revive(target, false);
    ctx.control(source, target, skill);
  },

  controlSavages: (ctx, source, skill, declaration) => {
    const config = FUNGOID_RESOLVER_CONFIG.controlSavages;
    const targets = ctx.declarationTargets(declaration);
    if (targets.length < config.minimumTargets || targets.length > config.maximumTargets
        || targets.some((target) => target.origin !== "savage")) {
      ctx.fail("SAVAGES", "resolver.savageTargets");
    }
    targets.forEach((target) => ctx.control(source, target, skill));
  },

  parasitism: (ctx, source, skill, declaration) => {
    const config = FUNGOID_RESOLVER_CONFIG.parasitism;
    const host = ctx.requireUnit(declaration.targetId);
    if (host.id === source.id) ctx.fail("HOST", "resolver.parasitismHost");
    const parasite = source.hostOf ? ctx.requireUnit(source.hostOf) : source;
    const previous = source.hostOf ? source : ctx.getUnit(parasite.embeddedIn);
    if (previous && previous.state !== "dead") {
      ctx.log("control", ctx.text(config.controlEndKey, {
        parasite: ctx.getCard(parasite).name,
        host: ctx.getCard(previous).name,
        reason: translate(config.hostChangeReasonKey),
      }), {
        sourceId: parasite.id,
        targetId: previous.id,
        controllerId: previous.ownerId,
        active: false,
        mechanism: config.mechanism,
      });
      previous.hostOf = null;
      previous.controllerId = previous.ownerId;
      previous.copiedSkills = previous.copiedSkills.filter((entry) => entry.sourceId !== parasite.id);
      ctx.damage(previous, parasite, translate(config.hostChangeReasonKey));
    } else if (parasite.cellId) {
      ctx.getCell(parasite.cellId).occupantId = null;
      parasite.cellId = null;
    }
    parasite.embeddedIn = host.id;
    host.hostOf = parasite.id;
    host.controllerId = parasite.ownerId;
    host.cannotActRound = ctx.state.round;
    host.copiedSkills.push({
      sourceId: parasite.id,
      copiedFromUnitId: parasite.id,
      grantedBySkillId: skill.id,
      grantedBySkillName: skill.name,
      provenance: { kind: "parasitism", parasiteId: parasite.id },
      skill: { ...skill, id: config.hostSkillId },
    });
    ctx.log("control", ctx.text(config.controlBeginKey, {
      parasite: ctx.getCard(parasite).name,
      host: ctx.getCard(host).name,
      controller: ctx.state.players.find((player) => player.id === parasite.ownerId)?.name ?? parasite.ownerId,
    }), {
      sourceId: parasite.id,
      targetId: host.id,
      controllerId: parasite.ownerId,
      active: true,
      mechanism: config.mechanism,
      embedded: true,
    });
  },

  daze: (ctx, source, skill, declaration) => {
    const target = ctx.requireUnit(declaration.targetId);
    const destination = ctx.requireCell(declaration.destinationId);
    const routeResult = declaration.route?.length
      ? ctx.forcedMovementOptions(target.id, declaration.route)
      : shortestPath({
        start: ctx.getCell(target.cellId),
        goal: destination,
        cellAt: (id) => ctx.getCell(id),
        canEnter: (cell, goal) => ctx.canTraverse(target, cell, goal),
        movementCost: (cell) => TERRAIN[cell.terrain]?.moveCost ?? 1,
        maximum: ctx.getCard(target).movement,
      });
    if (!routeResult || (routeResult.destinationId ?? routeResult.path?.at(-1)) !== destination.id) {
      ctx.fail("ROUTE", "resolver.dazeRoute");
    }
    ctx.setUnitCell(target, destination.id);
    ctx.trackMoved(target);
  },

  delegation: (ctx, source, skill, declaration) => {
    const config = FUNGOID_RESOLVER_CONFIG.delegation;
    const donor = ctx.requireUnit(declaration.donorId);
    const recipient = ctx.requireUnit(declaration.recipientId);
    if (donor.faction !== config.faction || recipient.faction !== config.faction
        || ctx.distance(source.cellId, donor.cellId) > config.range
        || ctx.distance(source.cellId, recipient.cellId) > config.range) {
      ctx.fail("DELEGATION", "resolver.delegationTargets");
    }
    const copied = activeSkills(donor.type).find((entry) => entry.id === declaration.copiedSkillId);
    if (!copied) ctx.fail("SKILL", "resolver.activeDonorSkill");
    recipient.copiedSkills.push({
      sourceId: source.id,
      copiedFromUnitId: donor.id,
      grantedBySkillId: skill.id,
      grantedBySkillName: skill.name,
      provenance: skill.provenance ?? null,
      expiresBeforePlayerTurnOf: source.controllerId,
      createdRound: ctx.state.round,
      skill: { ...copied, id: `${config.idPrefix}${copied.id}` },
    });
  },
});

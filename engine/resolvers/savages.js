import { getSkill } from "../skills/index.js";
import { translate } from "../i18n/index.js";

// Savage resolver variables are centralized here, above all implementation.
export const SAVAGE_RESOLVER_CONFIG = Object.freeze({
  charge: {
    requiredDistance: 2,
    destinationAdjacency: 1,
    maximumDestinationDistance: 2,
    followupSkill: "sharpTeeth",
    followupModifier: 2,
    reasonKey: "resolver.reason.chargeSharpTeeth",
  },
});

export const SAVAGE_RESOLVERS = Object.freeze({
  charge: (ctx, source, skill, declaration) => {
    const config = SAVAGE_RESOLVER_CONFIG.charge;
    const target = ctx.requireUnit(declaration.targetId);
    if (ctx.distance(source.cellId, target.cellId) !== config.requiredDistance) {
      ctx.fail("DISTANCE", "resolver.chargeDistance");
    }
    const destination = ctx.requireCell(declaration.destinationId);
    if (ctx.distance(destination.id, target.cellId) !== config.destinationAdjacency) {
      ctx.fail("DESTINATION", "resolver.chargeDestination");
    }
    ctx.requireEmptyLegalDestination(destination);
    if (ctx.distance(source.cellId, destination.id) > config.maximumDestinationDistance) {
      ctx.fail("CHARGE_PATH", "resolver.chargePath");
    }
    ctx.setUnitCell(source, destination.id);
    ctx.trackMoved(source);
    const teeth = getSkill("fang", config.followupSkill);
    const attack = ctx.rollFor(source, teeth, target);
    attack.final = ctx.clampDie(attack.final + config.followupModifier);
    if (attack.final >= teeth.success) ctx.damage(target, source, translate(config.reasonKey));
  },
});

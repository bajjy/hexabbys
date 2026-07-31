import { CATEGORY, TERRAIN } from "../catalog.js";
import { RuleError } from "../core/rule-error.js";
import { translate } from "../i18n/index.js";
import { clampDie, DICE_CONFIG } from "./seeded-dice.js";

// All dice-resolution variables live here, above the implementation.
export const DICE_RESOLVER_CONFIG = Object.freeze({
  sides: DICE_CONFIG.sides,
  historyLimit: 48,
  fallbackSuccess: 4,
  terrainModifierByCategory: Object.freeze({
    melee: "meleeRoll",
    distortion: "distortionRoll",
    summoning: "summoningRoll",
  }),
  sourceModifierEffects: Object.freeze(["nextRoll", "rollModifier"]),
  consumedSourceEffect: "nextRoll",
  rerollEffect: "reroll",
  markedStatus: "marked",
  markedCategories: Object.freeze(["melee", "ranged", "distortion"]),
  markedModifier: 1,
  jammingUnitType: "jammingDrone",
  jammingRadius: 2,
  jammingModifier: -1,
});

function validateNatural(value, errorKey) {
  if (!Number.isInteger(value) || value < 1 || value > DICE_RESOLVER_CONFIG.sides) {
    throw new RuleError("DIE", translate(errorKey));
  }
  return value;
}

export function drawNaturalRoll(ctx, source, skill, target = null, supplied = null, reroll = false) {
  const queuedTestRoll = !reroll && ctx.state.scenario.mode === "testSandbox"
    ? ctx.state.testNextRoll
    : null;
  const natural = supplied ?? queuedTestRoll ?? (ctx.externalRoller
    ? ctx.externalRoller({
      state: ctx.getView(),
      source,
      skill,
      target,
      ...(reroll ? { reroll: true } : {}),
    })
    : ctx.dice.d6());
  if (!reroll && supplied == null && queuedTestRoll != null) ctx.state.testNextRoll = null;
  return validateNatural(natural, reroll ? "engine.error.rerollDie" : "engine.error.die");
}

export function calculateRollModifier(ctx, source, skill, target = null) {
  const config = DICE_RESOLVER_CONFIG;
  let modifier = 0;
  const terrain = TERRAIN[ctx.getCell(source.cellId)?.terrain];
  const terrainProperty = config.terrainModifierByCategory[skill.category];
  if (terrainProperty) modifier += terrain?.[terrainProperty] ?? 0;

  const sourceEffects = [
    ...source.effects,
    ...ctx.state.effects.filter((effect) => effect.targetId === source.id),
  ];
  for (const effect of sourceEffects) {
    if (config.sourceModifierEffects.includes(effect.type)) modifier += effect.modifier ?? 0;
  }

  if (target) {
    const targetCard = ctx.getCard(target);
    for (const passive of targetCard.skills.filter((entry) => entry.category === "passive")) {
      modifier += passive.attackedPenalty?.[skill.category] ?? 0;
    }
    if (ctx.hasStatus(target, config.markedStatus)
        && config.markedCategories.includes(skill.category)
        && source.controllerId === ctx.statusSourceController(target, config.markedStatus)) {
      modifier += config.markedModifier;
    }
  }

  for (const drone of Object.values(ctx.state.units)) {
    if (drone.type === config.jammingUnitType
        && drone.state === "alive"
        && drone.controllerId !== source.controllerId
        && ctx.distance(drone.cellId, source.cellId) <= config.jammingRadius) {
      modifier += config.jammingModifier;
    }
  }
  return modifier;
}

export function resolveDiceRoll(ctx, source, skill, target = null, supplied = null) {
  const config = DICE_RESOLVER_CONFIG;
  const natural = drawNaturalRoll(ctx, source, skill, target, supplied);
  const modifier = calculateRollModifier(ctx, source, skill, target);
  const required = skill.success ?? CATEGORY[skill.category]?.success ?? null;
  let final = clampDie(natural + modifier);
  const rerollEffect = source.effects.find((effect) => effect.type === config.rerollEffect);
  let reroll = null;

  if (rerollEffect && final < (required ?? config.fallbackSuccess)) {
    reroll = drawNaturalRoll(ctx, source, skill, target, null, true);
    final = clampDie(reroll + modifier);
    source.effects = source.effects.filter((effect) => effect.id !== rerollEffect.id);
    ctx.log("reroll", translate("engine.log.reroll", {
      unit: ctx.getCard(source).name,
      natural,
      reroll,
    }));
  }

  source.effects = source.effects.filter((effect) => effect.type !== config.consumedSourceEffect);
  ctx.state.effects = ctx.state.effects.filter((effect) => !(
    effect.targetId === source.id && effect.type === config.consumedSourceEffect
  ));

  const result = {
    id: `roll-${Date.now()}-${ctx.state.rollHistory.length + 1}`,
    groupId: ctx.state.activeRollGroupId
      ?? `${ctx.state.sequence ?? 0}:${source.id}:${skill.id ?? skill.name}`,
    round: ctx.state.round,
    skillId: skill.id ?? null,
    sourceId: source.id,
    sourceName: ctx.getCard(source).name,
    targetId: target?.id ?? null,
    targetName: target ? ctx.getCard(target).name : null,
    skillName: skill.name,
    natural,
    modifier,
    final,
    reroll,
    required,
    success: required == null ? null : final >= required,
  };
  ctx.state.lastRoll = result;
  ctx.state.rollHistory.push(result);
  if (ctx.state.rollHistory.length > config.historyLimit) ctx.state.rollHistory.shift();
  return result;
}

import {
  chooseEasyDaiUnit,
  rankEasyDaiActions,
  rankEasyDaiFactionActions,
} from "./dai-player-easy-base.js";

// Normal DAI is deliberately a rules-driven tactical opponent, not a random
// score layer.  It uses the real engine for its short plans, then asks three
// questions before committing: is the result better than passing, does it
// leave a valuable unit exposed, and does it advance this faction's playbook?
export const DAI_PLAYER_NORMAL_BASE_CONFIG = Object.freeze({
  id: "daiNormalBase",
  maximumTurnDecisions: 180,
  // Each branch is resolved by a cloned, real engine state. These bounded
  // limits keep autoplay responsive while still evaluating tactical chains.
  candidateLimitPerUnit: 6,
  followUpCandidateLimit: 4,
  planningDepth: 2,
  variationChance: 0.10,
  variationScoreRatio: 0.92,
  minimumCommitment: 1,
  score: Object.freeze({
    aliveCore: 150,
    woundedCore: 38,
    createdUnit: 42,
    controlledSavage: 76,
    carriedTrophy: 32,
    activeControl: 48,
    activeStatus: 20,
    followUpWeight: 0.72,
    dangerPerThreat: 34,
    savageDangerMultiplier: 1.45,
    exposedWoundedCore: 110,
    forcedSuccessValue: 0.10,
  }),
});

const HOSTILE_CATEGORIES = new Set(["melee", "ranged", "distortion"]);
const stableCompare = (a, b) => b.score - a.score || String(a.tie ?? "").localeCompare(String(b.tie ?? ""));
const boardUnits = (ctx) => Object.values(ctx.state.units).filter((unit) => unit.state !== "dead" && unit.cellId);
const skillId = (candidate) => candidate.skill?.id ?? "";

function hostileUnits(ctx, playerId) {
  return boardUnits(ctx).filter((unit) => unit.controllerId !== playerId && !ctx.hasStatus(unit, "vacuum"));
}

function hostileReach(ctx, hostile, cellId) {
  const card = ctx.getCard(hostile);
  const distance = ctx.distance(hostile.cellId, cellId);
  const range = card.skills
    .filter((skill) => HOSTILE_CATEGORIES.has(skill.category))
    .reduce((best, skill) => Math.max(best, skill.range ?? (skill.category === "melee" ? 1 : 0)), 0);
  if (distance <= range) return 1;
  // A hostile that can arrive beside the unit on its next Movement is still a
  // threat. This is intentionally conservative around uncontrolled Savages.
  return distance <= range + (card.movement ?? 0) ? 0.45 : 0;
}

function exposureAt(ctx, unit, cellId, playerId) {
  const score = DAI_PLAYER_NORMAL_BASE_CONFIG.score;
  if (!cellId || unit.state === "dead") return 0;
  return hostileUnits(ctx, playerId).reduce((total, hostile) => {
    const reach = hostileReach(ctx, hostile, cellId);
    if (!reach) return total;
    const savage = hostile.origin === "savage" && hostile.controllerId === null;
    const core = unit.origin === "core" ? (unit.state === "wounded" ? score.exposedWoundedCore : score.aliveCore * 0.45) : score.createdUnit;
    return total + reach * core * (savage ? score.savageDangerMultiplier : 1);
  }, 0);
}

function totalExposure(ctx, playerId) {
  return boardUnits(ctx)
    .filter((unit) => unit.controllerId === playerId)
    .reduce((total, unit) => total + exposureAt(ctx, unit, unit.cellId, playerId), 0);
}

function unitValue(unit, playerId) {
  const score = DAI_PLAYER_NORMAL_BASE_CONFIG.score;
  const friendly = unit.controllerId === playerId;
  const sign = friendly ? 1 : -1;
  let value = unit.origin === "core"
    ? unit.state === "alive" ? score.aliveCore : score.woundedCore
    : unit.origin === "savage" && friendly ? score.controlledSavage : score.createdUnit;
  value += (unit.trophies?.length ?? 0) * score.carriedTrophy;
  return sign * value;
}

function stateValue(ctx, playerId) {
  const score = DAI_PLAYER_NORMAL_BASE_CONFIG.score;
  const unitScore = boardUnits(ctx).reduce((total, unit) => total + unitValue(unit, playerId), 0);
  const effectScore = ctx.state.effects.reduce((total, effect) => {
    const target = ctx.getUnit(effect.targetId);
    if (!target?.cellId) return total;
    const sign = target.controllerId === playerId ? 1 : -1;
    if (effect.type === "control") return total + sign * score.activeControl;
    if (["skip", "noMelee", "marked", "vacuum", "rollModifier"].includes(effect.type)) return total - sign * score.activeStatus;
    return total;
  }, 0);
  return unitScore + effectScore - totalExposure(ctx, playerId);
}

function successChance(candidate) {
  const needed = candidate.skill?.success;
  if (needed == null) return 1;
  return Math.max(0, Math.min(1, (7 - needed) / 6));
}

function nextActors(ctx, playerId) {
  if (ctx.state.activation) {
    const actor = ctx.getUnit(ctx.state.activation.unitId);
    return actor?.controllerId === playerId ? [actor] : [];
  }
  return ctx.legalPrimaryUnits().filter((unit) => unit.controllerId === playerId);
}

function bestFollowUp(ctx, playerId, depth) {
  if (depth <= 0 || ctx.state.winner || ctx.state.draw || ctx.state.pending.length) return 0;
  const candidates = nextActors(ctx, playerId)
    .flatMap((unit) => rankEasyDaiActions(ctx, unit).map((candidate) => ({ unit, candidate })))
    .sort((a, b) => stableCompare(a.candidate, b.candidate))
    .slice(0, DAI_PLAYER_NORMAL_BASE_CONFIG.followUpCandidateLimit);
  const before = stateValue(ctx, playerId);
  const results = candidates.map(({ unit, candidate }) => ctx.simulateDaiCandidate(unit.id, candidate, (afterCtx) => (
    stateValue(afterCtx, playerId) - before
    + DAI_PLAYER_NORMAL_BASE_CONFIG.score.followUpWeight * bestFollowUp(afterCtx, playerId, depth - 1)
  ))).filter((value) => Number.isFinite(value));
  return Math.max(0, ...results);
}

function factionIntent(ctx, unit, candidate, projected, afterCtx, playerId) {
  const id = skillId(candidate);
  const faction = unit.faction;
  const target = ctx.getUnit(candidate.targetId ?? candidate.declaration?.targetId ?? candidate.declaration?.targetIds?.[0]);
  const targetThreat = target?.cellId ? hostileReach(ctx, target, unit.cellId) : 0;
  const exposureChange = totalExposure(afterCtx, playerId) - totalExposure(ctx, playerId);
  let value = -Math.max(0, exposureChange);

  // Humans are an advancing firing line: reward actual finishes, safe area
  // attacks and controlled repositioning; do not spend turns on empty buffs.
  if (faction === "humans") {
    if (["fireBlast", "ballista", "rifle", "meatGrinder", "slash", "lunge"].includes(id) && projected.direct > 0) value += 22;
    if (["jammingDrone", "demolitionDrone"].includes(id) && projected.direct > 0) value += 12;
    if (["tracerRound", "hook", "acceleration", "teleport"].includes(id) && projected.followUp < 28) value -= 45;
  }

  // Fungoids win by denying turns and converting pieces, but must preserve the
  // controller and the range link. A control/status without a relevant threat
  // or later action is not a tactical gain.
  if (faction === "fungoids") {
    if (["control", "parasites", "parasitism", "hallucinations", "daze", "bonds"].includes(id)) {
      value += targetThreat || projected.followUp >= 28 ? 28 : -42;
    }
    if (["microphage", "sporophageSpit"].includes(id) && projected.followUp < 24) value -= 36;
    if (id === "delegation" && projected.followUp < 42) value -= 55;
  }

  // Chthonids are a tempo/combo faction. Their utility is only worthwhile when
  // it produces a named tactical result in the current short plan.
  if (faction === "chthonids") {
    if (["timeLord", "thousandFaces"].includes(id) && projected.followUp < 42) value -= 80;
    if (id === "castling" && projected.direct < 18 && exposureChange >= 0) value -= 80;
    if (["vacuum", "paralyzingStrike"].includes(id)) value += targetThreat || projected.followUp >= 28 ? 24 : -48;
    if (id === "menagerie" && exposureChange > 0) value -= 90;
    // Chain Death is a deliberate sacrifice only if its full engine result is
    // net-positive. This prevents the exact Round 15 audit failure.
    if (id === "chainDeath" && projected.total <= 0) value -= 1000;
  }
  return value;
}

function planCandidate(ctx, unit, candidate) {
  const playerId = ctx.currentPlayer().id;
  const before = stateValue(ctx, playerId);
  const projected = ctx.simulateDaiCandidate(unit.id, candidate, (afterCtx) => {
    const direct = stateValue(afterCtx, playerId) - before;
    const followUp = bestFollowUp(afterCtx, playerId, DAI_PLAYER_NORMAL_BASE_CONFIG.planningDepth - 1);
    return { direct, followUp, total: direct + DAI_PLAYER_NORMAL_BASE_CONFIG.score.followUpWeight * followUp, afterCtx };
  });
  if (!projected) return null;
  const intent = factionIntent(ctx, unit, candidate, projected, projected.afterCtx, playerId);
  const chance = successChance(candidate);
  const total = projected.total + intent;
  const score = total * chance + candidate.score * DAI_PLAYER_NORMAL_BASE_CONFIG.score.forcedSuccessValue * (1 - chance);
  return {
    ...candidate,
    score,
    plan: {
      direct: projected.direct,
      followUp: projected.followUp,
      total: projected.total,
      intent,
      exposure: totalExposure(projected.afterCtx, playerId) - totalExposure(ctx, playerId),
      chance,
    },
  };
}

export function rankNormalDaiActions(ctx, unit) {
  return rankEasyDaiActions(ctx, unit)
    .slice(0, DAI_PLAYER_NORMAL_BASE_CONFIG.candidateLimitPerUnit)
    .map((candidate) => planCandidate(ctx, unit, candidate))
    .filter((candidate) => candidate && candidate.score > DAI_PLAYER_NORMAL_BASE_CONFIG.minimumCommitment)
    .sort(stableCompare);
}

export function rankNormalDaiFactionActions(ctx) {
  const playerId = ctx.currentPlayer().id;
  const faction = ctx.currentPlayer().faction;
  const before = stateValue(ctx, playerId);
  return rankEasyDaiFactionActions(ctx).map((candidate) => {
    const projected = ctx.simulateDaiFactionCandidate?.(candidate, (afterCtx) => ({
      direct: stateValue(afterCtx, playerId) - before,
      exposure: totalExposure(afterCtx, playerId) - totalExposure(ctx, playerId),
    }));
    if (!projected) return null;
    let intent = -Math.max(0, projected.exposure);
    if (faction === "humans" && candidate.ability === "tacticalRelocation") {
      // A second activation is only valuable when it creates a real immediate
      // opportunity; a generic hand-off is not enough.
      intent += projected.direct > 0 ? 30 : -50;
    }
    if (faction === "chthonids" && candidate.ability === "teleportation") {
      intent += projected.exposure < 0 ? 32 : projected.direct > 0 ? 16 : -45;
    }
    if (faction === "fungoids" && candidate.ability === "sporeRebirth") {
      intent += projected.direct > 0 ? 38 : -70;
    }
    const score = (projected.direct + intent) * (2 / 3)
      + candidate.score * DAI_PLAYER_NORMAL_BASE_CONFIG.score.forcedSuccessValue * (1 / 3);
    return { ...candidate, score, plan: { direct: projected.direct, intent, exposure: projected.exposure, chance: 2 / 3 } };
  }).filter((candidate) => candidate && candidate.score > DAI_PLAYER_NORMAL_BASE_CONFIG.minimumCommitment)
    .sort(stableCompare);
}

export function chooseNormalDaiAction(candidates, random = Math.random) {
  if (!candidates.length) return null;
  const close = candidates.filter((candidate) => candidate.score >= candidates[0].score * DAI_PLAYER_NORMAL_BASE_CONFIG.variationScoreRatio);
  return close.length > 1 && random() < DAI_PLAYER_NORMAL_BASE_CONFIG.variationChance
    ? close[Math.floor(random() * close.length)]
    : candidates[0];
}

export function chooseNormalDaiUnit(ctx, units) {
  const playerId = ctx.currentPlayer().id;
  // Planning every action for every unit multiplies full engine simulations.
  // Select a promising actor cheaply, then apply the full safety/playbook plan
  // to that unit's actual decision. A unit with no safe plan simply passes.
  return [...units].sort((left, right) => {
    const leftLead = rankEasyDaiActions(ctx, left)[0]?.score ?? 0;
    const rightLead = rankEasyDaiActions(ctx, right)[0]?.score ?? 0;
    const leftRisk = exposureAt(ctx, left, left.cellId, playerId);
    const rightRisk = exposureAt(ctx, right, right.cellId, playerId);
    return rightLead - leftLead || leftRisk - rightRisk || left.id.localeCompare(right.id);
  })[0] ?? chooseEasyDaiUnit(ctx, units);
}

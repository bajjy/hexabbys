import {
  DAI_PLAYER_EASY_BASE_CONFIG,
  chooseEasyDaiUnit,
  rankEasyDaiActions,
  rankEasyDaiFactionActions,
} from "../../dai/dai-player-easy-base.js";
import { PLAYER_CONTROL_MODES } from "../../dai/player-control.js";

export const DAI_PLAYER_TURN_CONFIG = Object.freeze({
  supportedMode: PLAYER_CONTROL_MODES.DAI_EASY_BASE,
  passReasonKey: "dai.player.easy.passReason",
});

function executeCandidate(ctx, unit, candidate) {
  ctx.audit("dai.action.select", {
    unitId: unit.id,
    actionType: candidate.type,
    skillId: candidate.skill?.id ?? null,
    targetId: candidate.targetId ?? candidate.declaration?.targetId ?? null,
    targetIds: candidate.declaration?.targetIds ?? [],
    destinationId: candidate.destinationId ?? candidate.declaration?.destinationId ?? null,
    score: candidate.score ?? null,
  }, `${ctx.getCard(unit).name} DAI selects ${candidate.skill?.name ?? candidate.type}.`);
  if (candidate.type === "finish") {
    ctx.finishAdjacent(unit.id, candidate.targetId);
    return;
  }
  if (candidate.type === "move") {
    ctx.move(unit.id, candidate.destinationId, { route: candidate.route });
    return;
  }
  if (candidate.type === "skill") {
    ctx.useSkill(unit.id, candidate.skill.id, candidate.declaration);
    return;
  }
  if (candidate.type === "trophy") {
    ctx.useTrophy(unit.id, candidate.trophyIndex, candidate.mode, candidate.declaration);
  }
}

export function runEasyDaiPlayerTurn(ctx) {
  const player = ctx.currentPlayer();
  if (player.controlMode !== DAI_PLAYER_TURN_CONFIG.supportedMode) return false;
  if (ctx.state.phase === "deployment") {
    ctx.autoDeployCurrentPlayer();
    return true;
  }
  if (!["chooseUnit", "activation"].includes(ctx.state.phase) || ctx.state.pending.length) return false;

  // A nested resolution can leave an activation already cleared while the
  // public phase still says "activation". Normalize that recoverable state
  // before choosing an action, otherwise autoplay would repeatedly no-op.
  if (ctx.state.phase === "activation" && !ctx.state.activation) {
    ctx.state.phase = "chooseUnit";
    ctx.log("repair", ctx.text("dai.player.easy.activationRepair"));
  }

  ctx.log("dai", ctx.text("engine.log.playerDaiBegin", { player: player.name }));
  const passReason = ctx.text(DAI_PLAYER_TURN_CONFIG.passReasonKey);
  let decisions = 0;
  let factionAttempted = false;
  while (decisions < DAI_PLAYER_EASY_BASE_CONFIG.maximumTurnDecisions) {
    decisions += 1;
    if (ctx.state.winner || ctx.state.draw || ctx.state.pending.length) return true;
    if (ctx.state.phase === "activation" && ctx.state.activation) {
      const unit = ctx.getUnit(ctx.state.activation.unitId);
      if (!unit) {
        ctx.endActivation(passReason);
        continue;
      }
      const candidates = rankEasyDaiActions(ctx, unit);
      let executed = false;
      for (const candidate of candidates) {
        try {
          executeCandidate(ctx, unit, candidate);
          executed = true;
          break;
        } catch (error) {
          if (!ctx.isRuleError(error)) throw error;
        }
      }
      if (!executed && ctx.state.activation?.unitId === unit.id) {
        ctx.endActivation(passReason);
      }
      continue;
    }
    if (ctx.state.phase !== "chooseUnit") return true;
    if (!factionAttempted) {
      const factionCandidates = rankEasyDaiFactionActions(ctx);
      if (factionCandidates.length || player.faction !== "humans") factionAttempted = true;
      for (const candidate of factionCandidates) {
        try {
          ctx.audit("dai.faction.select", {
            playerId: player.id,
            ability: candidate.ability,
            declaration: candidate.declaration,
            score: candidate.score ?? null,
          }, `${player.name} DAI selects ${candidate.ability}.`);
          ctx.useFactionAbility(candidate.ability, candidate.declaration);
          break;
        } catch (error) {
          if (!ctx.isRuleError(error)) throw error;
        }
      }
      if (ctx.state.phase === "activation") continue;
    }
    const units = ctx.legalPrimaryUnits();
    if (!units.length) {
      ctx.log("dai", ctx.text("engine.log.playerDaiEnd", { player: player.name }));
      ctx.endPlayerTurn();
      return true;
    }
    const unit = chooseEasyDaiUnit(ctx, units);
    if (!unit) {
      ctx.endPlayerTurn();
      return true;
    }
    ctx.audit("dai.unit.select", {
      playerId: player.id,
      unitId: unit.id,
    }, `${player.name} DAI selects ${ctx.getCard(unit).name} for activation.`);
    ctx.activate(unit.id);
  }
  ctx.log("dai", ctx.text("engine.log.playerDaiGuard", { player: player.name }));
  if (ctx.state.activation) ctx.endActivation(passReason);
  if (ctx.state.phase === "chooseUnit") ctx.endPlayerTurn();
  return true;
}

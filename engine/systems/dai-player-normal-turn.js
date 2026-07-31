import {
  DAI_PLAYER_NORMAL_BASE_CONFIG,
  chooseNormalDaiAction,
  chooseNormalDaiUnit,
  rankNormalDaiActions,
  rankNormalDaiFactionActions,
} from "../../dai/dai-player-normal-base.js";
import { PLAYER_CONTROL_MODES } from "../../dai/player-control.js";

function executeCandidate(ctx, unit, candidate) {
  ctx.audit("dai.normal.action.select", {
    unitId: unit.id, actionType: candidate.type, skillId: candidate.skill?.id ?? null,
    targetId: candidate.targetId ?? candidate.declaration?.targetId ?? null,
    targetIds: candidate.declaration?.targetIds ?? [],
    destinationId: candidate.destinationId ?? candidate.declaration?.destinationId ?? null,
    score: candidate.score ?? null, plan: candidate.plan ?? null,
  }, `${ctx.getCard(unit).name} Normal DAI selects ${candidate.skill?.name ?? candidate.type}.`);
  if (candidate.type === "finish") return ctx.finishAdjacent(unit.id, candidate.targetId);
  if (candidate.type === "move") return ctx.move(unit.id, candidate.destinationId, { route: candidate.route });
  if (candidate.type === "skill") return ctx.useSkill(unit.id, candidate.skill.id, candidate.declaration);
  if (candidate.type === "trophy") return ctx.useTrophy(unit.id, candidate.trophyIndex, candidate.mode, candidate.declaration);
}

export function runNormalDaiPlayerTurn(ctx) {
  const player = ctx.currentPlayer();
  if (player.controlMode !== PLAYER_CONTROL_MODES.DAI_NORMAL_BASE) return false;
  if (ctx.state.phase === "deployment") { ctx.autoDeployCurrentPlayer(); return true; }
  if (!["chooseUnit", "activation"].includes(ctx.state.phase) || ctx.state.pending.length) return false;
  if (ctx.state.phase === "activation" && !ctx.state.activation) {
    ctx.state.phase = "chooseUnit";
    ctx.log("repair", ctx.text("dai.player.normal.activationRepair"));
  }
  ctx.log("dai", ctx.text("engine.log.playerNormalDaiBegin", { player: player.name }));
  let decisions = 0;
  let factionAttempted = false;
  while (decisions < DAI_PLAYER_NORMAL_BASE_CONFIG.maximumTurnDecisions) {
    decisions += 1;
    if (ctx.state.winner || ctx.state.draw || ctx.state.pending.length) return true;
    if (ctx.state.phase === "activation" && ctx.state.activation) {
      const unit = ctx.getUnit(ctx.state.activation.unitId);
      if (!unit) { ctx.endActivation(ctx.text("dai.player.normal.passReason")); continue; }
      const candidates = rankNormalDaiActions(ctx, unit);
      const preferred = chooseNormalDaiAction(candidates);
      const ordered = preferred ? [preferred, ...candidates.filter((entry) => entry !== preferred)] : candidates;
      let executed = false;
      for (const candidate of ordered) {
        try { executeCandidate(ctx, unit, candidate); executed = true; break; }
        catch (error) { if (!ctx.isRuleError(error)) throw error; }
      }
      if (!executed && ctx.state.activation?.unitId === unit.id) ctx.endActivation(ctx.text("dai.player.normal.passReason"));
      continue;
    }
    if (ctx.state.phase !== "chooseUnit") return true;
    if (!factionAttempted) {
      factionAttempted = true;
      for (const candidate of rankNormalDaiFactionActions(ctx)) {
        try {
          ctx.audit("dai.normal.faction.select", {
            playerId: player.id, ability: candidate.ability, declaration: candidate.declaration,
            score: candidate.score ?? null, plan: candidate.plan ?? null,
          }, `${player.name} Normal DAI selects ${candidate.ability}.`);
          ctx.useFactionAbility(candidate.ability, candidate.declaration);
          break;
        }
        catch (error) { if (!ctx.isRuleError(error)) throw error; }
      }
      if (ctx.state.phase === "activation") continue;
    }
    const units = ctx.legalPrimaryUnits();
    if (!units.length) { ctx.log("dai", ctx.text("engine.log.playerNormalDaiEnd", { player: player.name })); ctx.endPlayerTurn(); return true; }
    const unit = chooseNormalDaiUnit(ctx, units);
    if (!unit) { ctx.endPlayerTurn(); return true; }
    ctx.audit("dai.normal.unit.select", { playerId: player.id, unitId: unit.id }, `${player.name} Normal DAI selects ${ctx.getCard(unit).name} for activation.`);
    ctx.activate(unit.id);
  }
  ctx.log("dai", ctx.text("engine.log.playerNormalDaiGuard", { player: player.name }));
  if (ctx.state.activation) ctx.endActivation(ctx.text("dai.player.normal.passReason"));
  if (ctx.state.phase === "chooseUnit") ctx.endPlayerTurn();
  return true;
}

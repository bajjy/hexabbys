import { FACTIONS } from "../catalog.js";
import { translate } from "../i18n/index.js";
import { RuleError } from "./rule-error.js";
import { normalizePlayerControlMode } from "../../dai/player-control.js";

export const PLAYER_CONFIG = Object.freeze({
  minimumPlayers: 2,
  defaultSquadSize: 4,
});

export function normalisePlayers(players) {
  if (!Array.isArray(players) || players.length < PLAYER_CONFIG.minimumPlayers) {
    throw new RuleError("PLAYERS", translate("engine.error.players"));
  }
  return players.map((player, index) => {
    if (!FACTIONS[player.faction]) {
      throw new RuleError("FACTION", translate("engine.error.faction", { faction: player.faction }));
    }
    const defaultName = translate("engine.player.default", { number: index + 1 });
    const squad = [...new Set(
      player.squad ?? FACTIONS[player.faction].core.slice(0, PLAYER_CONFIG.defaultSquadSize),
    )];
    if (!squad.length || squad.some((type) => !FACTIONS[player.faction].core.includes(type))) {
      throw new RuleError("SQUAD", translate("engine.error.squad", { player: player.name || defaultName }));
    }
    return {
      id: player.id ?? `p${index + 1}`,
      name: player.name?.trim() || defaultName,
      faction: player.faction,
      squad,
      controlMode: normalizePlayerControlMode(player.controlMode),
      defeated: false,
      factionUsedThisTurn: false,
      sporeRebirthUsedRound: 0,
    };
  });
}

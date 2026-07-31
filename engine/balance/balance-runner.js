import { HexabbysEngine, FACTIONS } from "../engine.js";
import { createSchematicScenario } from "../scenario.js";
import { PLAYER_CONTROL_MODES } from "../../dai/player-control.js";
import { SAVAGE_CONTROL_MODES } from "../../dai/savage-control.js";

// Balance Lab configuration. These values are deliberately visible and easy to tune.
export const BALANCE_CONFIG = Object.freeze({
  factions: Object.freeze(["humans", "chthonids", "fungoids"]),
  defaultGamesPerMatchup: 100,
  minimumGamesPerMatchup: 2,
  maximumGamesPerMatchup: 500,
  defaultSquadMode: "recommended",
  defaultMaximumTurns: 120,
  gameSamplesLimit: 1200,
  recentLogLimit: 8,
  lengthBuckets: Object.freeze([
    { id: "short", label: "1–5 rounds", maximum: 5 },
    { id: "medium", label: "6–10 rounds", maximum: 10 },
    { id: "long", label: "11–15 rounds", maximum: 15 },
    { id: "epic", label: "16+ rounds", maximum: Infinity },
  ]),
});

const emptyStatuses = () => ({ alive: 0, wounded: 0, dead: 0 });
const emptyLengthDistribution = () => Object.fromEntries(
  BALANCE_CONFIG.lengthBuckets.map((bucket) => [bucket.id, 0]),
);

function randomSeed() {
  return Math.floor(Math.random() * 2_147_483_646) + 1;
}

export function selectBalanceSquad(faction, squadMode, random = Math.random) {
  const core = FACTIONS[faction].core;
  if (squadMode === "full") return [...core];
  if (squadMode !== "randomFour") return core.slice(0, 4);
  const available = [...core];
  for (let index = available.length - 1; index > 0; index -= 1) {
    const chosenIndex = Math.floor(random() * (index + 1));
    [available[index], available[chosenIndex]] = [available[chosenIndex], available[index]];
  }
  return available.slice(0, Math.min(4, available.length));
}

function matchupId(firstFaction, secondFaction) {
  return [firstFaction, secondFaction].sort().join("-vs-");
}

function orderedFactions(firstFaction, secondFaction, gameIndex) {
  return gameIndex % 2 === 0
    ? [firstFaction, secondFaction]
    : [secondFaction, firstFaction];
}

function playerFor(faction, side, squad) {
  return {
    name: `${FACTIONS[faction].name} ${side + 1}`,
    faction,
    squad,
    controlMode: PLAYER_CONTROL_MODES.DAI_EASY_BASE,
  };
}

function statusSummary(state, playerId) {
  return Object.values(state.units)
    .filter((unit) => unit.ownerId === playerId && unit.origin === "core")
    .reduce((summary, unit) => {
      summary[unit.state] = (summary[unit.state] ?? 0) + 1;
      return summary;
    }, emptyStatuses());
}

function lengthBucket(rounds) {
  return BALANCE_CONFIG.lengthBuckets.find((bucket) => rounds <= bucket.maximum)?.id ?? "epic";
}

function terminalReason(state) {
  if (state.winner) return "victory";
  if (state.draw) return "draw";
  return "timeout";
}

function createEngine(firstFaction, secondFaction, options) {
  const players = [firstFaction, secondFaction].map((faction, index) =>
    playerFor(faction, index, selectBalanceSquad(faction, options.squadMode)));
  const mapSeed = randomSeed();
  return {
    mapSeed,
    players,
    game: new HexabbysEngine({
      players,
      scenario: createSchematicScenario(2, { mapSeed }),
      diceMode: "random",
      seed: mapSeed,
      savageControlMode: SAVAGE_CONTROL_MODES.DAI_SAVAGE_BASE,
    }),
  };
}

export function runBalanceGame(firstFaction, secondFaction, options = {}) {
  const settings = {
    squadMode: options.squadMode ?? BALANCE_CONFIG.defaultSquadMode,
    maximumTurns: Number(options.maximumTurns ?? BALANCE_CONFIG.defaultMaximumTurns),
  };
  const startedAt = performance.now();
  const { game, mapSeed, players } = createEngine(firstFaction, secondFaction, settings);
  let turns = 0;
  let error = null;

  try {
    while (!game.state.winner && !game.state.draw && turns < settings.maximumTurns) {
      turns += 1;
      if (game.state.pending[0]?.type === "savageChoice") game.resolveDaiSavageChoice();
      else {
        const resolved = game.runCurrentDaiTurn();
        if (resolved === false) throw new Error(`DAI could not resolve ${game.state.phase}.`);
      }
    }
  } catch (caught) {
    error = caught instanceof Error ? caught.message : String(caught);
  }

  const state = game.getView();
  const winner = state.players.find((player) => player.id === state.winner) ?? null;
  const durationMs = performance.now() - startedAt;
  const result = {
    id: state.game.id,
    firstFaction,
    secondFaction,
    winnerFaction: winner?.faction ?? null,
    winnerSide: winner ? state.players.findIndex((player) => player.id === winner.id) : null,
    rounds: state.round,
    turns,
    mapSeed,
    durationMs,
    terminal: error ? "error" : terminalReason(state),
    error,
    firstSquad: [...players[0].squad],
    secondSquad: [...players[1].squad],
    firstSurvival: statusSummary(state, state.players[0].id),
    secondSurvival: statusSummary(state, state.players[1].id),
    finalLog: state.log.slice(-BALANCE_CONFIG.recentLogLimit).map((entry) => ({
      round: entry.round,
      type: entry.type,
      message: entry.message,
    })),
  };
  return result;
}

function aggregateFaction(target, faction, outcome, survival, rounds) {
  const entry = target[faction];
  entry.games += 1;
  entry.roundTotal += rounds;
  entry.survival.alive += survival.alive;
  entry.survival.wounded += survival.wounded;
  entry.survival.dead += survival.dead;
  if (outcome === "win") entry.wins += 1;
  else if (outcome === "draw") entry.draws += 1;
  else if (outcome === "loss") entry.losses += 1;
  else entry.invalid += 1;
}

export function createBalanceReport(options = {}) {
  const factionStats = Object.fromEntries(BALANCE_CONFIG.factions.map((faction) => [faction, {
    games: 0, wins: 0, draws: 0, losses: 0, invalid: 0, roundTotal: 0, survival: emptyStatuses(),
  }]));
  return {
    version: 1,
    startedAt: new Date().toISOString(),
    completedAt: null,
    status: "ready",
    options: {
      gamesPerMatchup: Number(options.gamesPerMatchup ?? BALANCE_CONFIG.defaultGamesPerMatchup),
      squadMode: options.squadMode ?? BALANCE_CONFIG.defaultSquadMode,
      maximumTurns: Number(options.maximumTurns ?? BALANCE_CONFIG.defaultMaximumTurns),
    },
    progress: { completed: 0, total: 0, current: null },
    factions: factionStats,
    matchups: {},
    firstPlayer: { games: 0, wins: 0, draws: 0, losses: 0 },
    outcomes: { victory: 0, draw: 0, timeout: 0, error: 0 },
    lengthDistribution: emptyLengthDistribution(),
    games: [],
  };
}

export function registerBalanceGame(report, result) {
  const matchupKey = matchupId(result.firstFaction, result.secondFaction);
  const matchup = report.matchups[matchupKey] ??= {
    id: matchupKey,
    factions: matchupKey.split("-vs-"),
    games: 0, wins: {}, draws: 0, timeouts: 0, errors: 0, roundTotal: 0,
    firstSideWins: 0, lengthDistribution: emptyLengthDistribution(),
  };
  const firstOutcome = result.terminal === "draw" ? "draw"
    : result.terminal === "victory" ? result.winnerFaction === result.firstFaction ? "win" : "loss"
      : "invalid";
  const secondOutcome = result.terminal === "draw" ? "draw"
    : result.terminal === "victory" ? result.winnerFaction === result.secondFaction ? "win" : "loss"
      : "invalid";

  aggregateFaction(report.factions, result.firstFaction, firstOutcome, result.firstSurvival, result.rounds);
  aggregateFaction(report.factions, result.secondFaction, secondOutcome, result.secondSurvival, result.rounds);
  matchup.games += 1;
  matchup.roundTotal += result.rounds;
  matchup.lengthDistribution[lengthBucket(result.rounds)] += 1;
  report.lengthDistribution[lengthBucket(result.rounds)] += 1;
  report.outcomes[result.terminal] += 1;

  if (result.terminal === "victory") {
    matchup.wins[result.winnerFaction] = (matchup.wins[result.winnerFaction] ?? 0) + 1;
    report.firstPlayer.games += 1;
    if (result.winnerSide === 0) {
      matchup.firstSideWins += 1;
      report.firstPlayer.wins += 1;
    } else report.firstPlayer.losses += 1;
  } else if (result.terminal === "draw") {
    matchup.draws += 1;
    report.firstPlayer.games += 1;
    report.firstPlayer.draws += 1;
  } else if (result.terminal === "timeout") matchup.timeouts += 1;
  else matchup.errors += 1;

  report.progress.completed += 1;
  report.games.push(result);
  if (report.games.length > BALANCE_CONFIG.gameSamplesLimit) report.games.shift();
  return report;
}

export function matchupSchedule(factions = BALANCE_CONFIG.factions, gamesPerMatchup = BALANCE_CONFIG.defaultGamesPerMatchup) {
  const games = Math.max(BALANCE_CONFIG.minimumGamesPerMatchup, Math.min(
    BALANCE_CONFIG.maximumGamesPerMatchup,
    Number(gamesPerMatchup) || BALANCE_CONFIG.defaultGamesPerMatchup,
  ));
  const schedule = [];
  for (let left = 0; left < factions.length; left += 1) {
    for (let right = left + 1; right < factions.length; right += 1) {
      for (let index = 0; index < games; index += 1) {
        const [firstFaction, secondFaction] = orderedFactions(factions[left], factions[right], index);
        schedule.push({ firstFaction, secondFaction, index, matchup: matchupId(factions[left], factions[right]) });
      }
    }
  }
  return schedule;
}

export function percentage(numerator, denominator) {
  return denominator ? (numerator / denominator) * 100 : 0;
}

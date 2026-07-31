import assert from "node:assert/strict";
import { CANONICAL_TOTEMS, HexabbysEngine, FACTIONS, RuleError, TERRAIN, TROPHY_SUBSTANCES, UNITS } from "./engine.js";
import { createSchematicScenario, createTestScenario } from "./scenario.js";
import { axialDistance, hexLine, keyOf, neighbors } from "./geometry.js";
import { SKILL_RESOLVERS } from "./resolvers/index.js";
import { DIGITAL_TILE_FACE_CONFIG, TILE_CELLS, TILE_GENERATION_CONFIG } from "./board/tile-config.js";
import { TERRAIN_CONFIG } from "./board/terrain.js";
import { translate } from "./i18n/index.js";
import {
  chooseDeterministicSavageAction,
  chooseDeterministicSavageTarget,
} from "../dai/dai-savage-base.js";
import {
  SAVAGE_CONTROL_MODES,
  normalizeSavageControlMode,
} from "../dai/savage-control.js";
import {
  PLAYER_CONTROL_MODES,
  isDaiPlayerControlMode,
  normalizePlayerControlMode,
} from "../dai/player-control.js";
import { RandomDice, RANDOM_DICE_CONFIG, rollRandomDie } from "./dice/dice-random-resolver.js";
import { createBalanceReport, matchupSchedule, registerBalanceGame, selectBalanceSquad } from "./balance/balance-runner.js";

const factions = ["humans", "chthonids", "fungoids"];
const alwaysSix = () => 6;

assert.equal(rollRandomDie(6, () => 0), RANDOM_DICE_CONFIG.minimumValue, "random die includes its minimum face");
assert.equal(rollRandomDie(6, () => 0.999999), 6, "random die includes its maximum face");
assert.equal(
  rollRandomDie(20, () => 0.5),
  Math.floor(0.5 * (20 - RANDOM_DICE_CONFIG.minimumValue + 1)) + RANDOM_DICE_CONFIG.minimumValue,
  "random resolver accepts any valid die size",
);
assert.equal(
  new RandomDice(() => 0.5).d6(),
  Math.floor(0.5 * (6 - RANDOM_DICE_CONFIG.minimumValue + 1)) + RANDOM_DICE_CONFIG.minimumValue,
  "RandomDice exposes the engine's d6 adapter",
);
assert.throws(() => rollRandomDie(1), RangeError, "invalid die sizes fail immediately");

{
  const schedule = matchupSchedule(["humans", "chthonids", "fungoids"], 2);
  assert.equal(schedule.length, 6, "Balance Lab schedules every unordered faction pairing");
  assert.deepEqual(
    schedule.slice(0, 2).map(({ firstFaction, secondFaction }) => [firstFaction, secondFaction]),
    [["humans", "chthonids"], ["chthonids", "humans"]],
    "Balance Lab alternates starting side within a matchup",
  );
  const report = createBalanceReport({ gamesPerMatchup: 2 });
  report.progress.total = schedule.length;
  registerBalanceGame(report, {
    id: "balance-test", firstFaction: "humans", secondFaction: "chthonids",
    winnerFaction: "humans", winnerSide: 0, terminal: "victory", rounds: 7, turns: 14,
    firstSurvival: { alive: 3, wounded: 1, dead: 0 },
    secondSurvival: { alive: 1, wounded: 2, dead: 1 }, finalLog: [],
  });
  assert.equal(report.factions.humans.wins, 1, "Balance Lab records the winning faction");
  assert.equal(report.factions.chthonids.losses, 1, "Balance Lab records the losing faction");
  assert.equal(report.matchups["chthonids-vs-humans"].firstSideWins, 1, "Balance Lab records first-player results");
  assert.equal(report.lengthDistribution.medium, 1, "Balance Lab records game length distribution");
  const randomSquad = selectBalanceSquad("humans", "randomFour", () => 0);
  assert.equal(randomSquad.length, 4, "Balance Lab random squad mode selects four units");
  assert.equal(new Set(randomSquad).size, 4, "Balance Lab random squad mode never duplicates a unit");
  assert.ok(randomSquad.every((unitId) => FACTIONS.humans.core.includes(unitId)), "Balance Lab random squad mode only selects faction Core units");
}

{
  const choices = [
    { targetId: "b", targetState: "alive", skillId: "claw", category: "melee", damage: true, success: 4 },
    { targetId: "a", targetState: "wounded", skillId: "daze", category: "distortion", damage: false, success: 3 },
    { targetId: "a", targetState: "wounded", skillId: "bite", category: "melee", damage: true, success: 5 },
  ];
  assert.equal(
    chooseDeterministicSavageAction(choices).skillId,
    "bite",
    "base Savage DAI prioritizes a damaging action against a Wounded closest target",
  );
  assert.equal(
    chooseDeterministicSavageTarget([
      { id: "z", state: "alive" },
      { id: "b", state: "wounded" },
      { id: "a", state: "wounded" },
    ]).id,
    "a",
    "base Savage DAI uses stable IDs after target-state priority",
  );
  assert.equal(
    normalizeSavageControlMode("unknown"),
    SAVAGE_CONTROL_MODES.HUMAN_BOARD_RULES,
    "unknown and legacy Savage policy values safely preserve human board rules",
  );
  assert.equal(
    normalizePlayerControlMode("unknown"),
    PLAYER_CONTROL_MODES.HUMAN,
    "unknown and legacy player controller values safely preserve human control",
  );
  assert.equal(isDaiPlayerControlMode(PLAYER_CONTROL_MODES.DAI_NORMAL_BASE), true,
    "Normal DAI is recognized as an automated player controller");
}

assert.equal(TILE_CELLS.length, 12, "tile config matches physical 12-cell form");
assert.equal(TILE_GENERATION_CONFIG.dwelling.chance, 0.70, "Dwelling generation chance remains explicit");
assert.equal(TILE_GENERATION_CONFIG.dwelling.cell, "C8", "Dwelling placement uses an explicit visible cell label");
for (const card of Object.values(UNITS)) {
  assert.notEqual(translate(card.nameKey), card.nameKey, `${card.id} has a translated unit name`);
  for (const skill of card.skills) {
    assert.notEqual(translate(skill.nameKey), skill.nameKey, `${card.id}.${skill.id} has a translated skill name`);
    if (skill.resolver) {
      assert.equal(typeof SKILL_RESOLVERS[skill.resolver], "function", `${card.id}.${skill.id} has a registered resolver`);
    }
  }
}
for (const [terrainId, config] of Object.entries(TERRAIN_CONFIG)) {
  assert.notEqual(translate(config.nameKey), config.nameKey, `${terrainId} has a translated terrain name`);
  assert.notEqual(translate(config.descriptionKey), config.descriptionKey, `${terrainId} has a translated terrain description`);
}
for (const face of DIGITAL_TILE_FACE_CONFIG) {
  assert.notEqual(translate(face.nameKey), face.nameKey, `${face.id} has a translated tile-face name`);
  for (const cellId of Object.keys(face.cells)) {
    assert.ok(TILE_CELLS.some((cell) => cell.id === cellId), `${face.id}.${cellId} uses a physical cell label`);
  }
}

function players(count, squads = {}) {
  return Array.from({ length: count }, (_, index) => {
    const faction = factions[index % factions.length];
    return {
      name: `Player ${index + 1}`,
      faction,
      squad: squads[index] ?? FACTIONS[faction].core.slice(0, 4),
    };
  });
}

function gameFor(roster, roller = alwaysSix) {
  return new HexabbysEngine({
    players: roster,
    scenario: createSchematicScenario(roster.length),
    roller,
    seed: 17,
  });
}

{
  const game = new HexabbysEngine({
    players: players(2),
    scenario: createTestScenario(2),
    autoDeploy: true,
    roller: alwaysSix,
    savageControlMode: SAVAGE_CONTROL_MODES.HUMAN_BOARD_RULES,
  });
  const center = Object.values(game.state.cells).find((cell) => cell.revealed && !TERRAIN[cell.terrain]?.impassable);
  const adjacent = adjacentEmpty(game, center.id);
  const savage = game.testAddUnit({ type: "shadow", ownerId: "p1", cellId: center.id });
  game.testAddUnit({ type: "fighter", ownerId: "p2", cellId: adjacent.id });
  game.state.units[savage.id].controllerId = null;
  game.state.units[savage.id].skipMarkers = 1;
  game.state.units[savage.id].skipSources = [{ name: "Paralyzing Strike" }];
  game.state.releasedSavages = [savage.id];
  game.testResetTurn("p2");
  game.state.releasedSavages = [savage.id];
  game.endPlayerTurn();
  assert.equal(game.state.pending.length, 0, "a skipped Savage never asks a player to choose a Savage action");
  assert.equal(game.state.units[savage.id].skipMarkers, 0, "a Savage consumes one skip marker when its Savage Activation begins");
  assert.ok(game.state.log.some((entry) => entry.message.includes("loses this Savage Activation")),
    "the skipped Savage Activation is explicitly logged");
}

{
  const game = new HexabbysEngine({
    players: players(2),
    scenario: createSchematicScenario(2, { mapSeed: 19 }),
    roller: alwaysSix,
    seed: 19,
    savageControlMode: SAVAGE_CONTROL_MODES.DAI_SAVAGE_BASE,
  });
  assert.equal(
    game.state.options.savageControlMode,
    SAVAGE_CONTROL_MODES.DAI_SAVAGE_BASE,
    "new games retain the selected Savage DAI policy",
  );
  const restored = HexabbysEngine.fromSavedGame(game.exportGame(), { roller: alwaysSix });
  assert.equal(
    restored.state.options.savageControlMode,
    SAVAGE_CONTROL_MODES.DAI_SAVAGE_BASE,
    "Savage DAI policy survives save and restore",
  );
  const legacy = game.exportGame();
  delete legacy.state.options;
  assert.equal(
    HexabbysEngine.fromSavedGame(legacy, { roller: alwaysSix }).state.options.savageControlMode,
    SAVAGE_CONTROL_MODES.HUMAN_BOARD_RULES,
    "legacy saves default to human board-rule Savage control",
  );
}

{
  const game = new HexabbysEngine({
    players: players(2),
    scenario: createTestScenario(2, { mapSeed: 23 }),
    roller: alwaysSix,
    seed: 23,
    savageControlMode: SAVAGE_CONTROL_MODES.DAI_SAVAGE_BASE,
  });
  const center = Object.values(game.state.cells).find((cell) => (
    cell.revealed
    && !TERRAIN[cell.terrain]?.impassable
    && neighbors(cell).filter((point) => {
      const adjacentCell = game.state.cells[keyOf(point.q, point.r)];
      return adjacentCell?.revealed && !TERRAIN[adjacentCell.terrain]?.impassable;
    }).length >= 2
  ));
  const adjacent = neighbors(center)
    .map((point) => game.state.cells[keyOf(point.q, point.r)])
    .filter((cell) => cell?.revealed && !TERRAIN[cell.terrain]?.impassable)
    .slice(0, 2);
  const savage = game.testAddUnit({ type: "shambler", ownerId: "p1", cellId: center.id });
  game.testAddUnit({ type: "fighter", ownerId: "p1", cellId: adjacent[0].id });
  const woundedTarget = game.testAddUnit({ type: "guardian", ownerId: "p2", cellId: adjacent[1].id });
  game.testSetUnitState(woundedTarget.id, "wounded");
  game.state.units[savage.id].controllerId = null;
  game.state.units[savage.id].revealingPlayerId = "p1";
  game.endPlayerTurn();
  assert.equal(game.state.pending.length, 0, "Savage DAI resolves tied legal attacks without a human prompt");
  assert.equal(game.state.units[woundedTarget.id].state, "dead", "Savage DAI applies its Wounded-target priority");
  assert.ok(
    game.state.log.some((entry) => entry.message.includes("Savage DAI resolves Shambler")),
    "automatic Savage decisions are public in the resolution log",
  );
}

{
  const roster = players(2);
  roster.forEach((player) => { player.controlMode = PLAYER_CONTROL_MODES.DAI_EASY_BASE; });
  const game = new HexabbysEngine({
    players: roster,
    scenario: createTestScenario(2, { mapSeed: 31 }),
    roller: alwaysSix,
    seed: 31,
    savageControlMode: SAVAGE_CONTROL_MODES.HUMAN_BOARD_RULES,
  });
  const center = Object.values(game.state.cells).find((cell) => (
    cell.revealed
    && !TERRAIN[cell.terrain]?.impassable
    && neighbors(cell).filter((point) => {
      const adjacent = game.state.cells[keyOf(point.q, point.r)];
      return adjacent?.revealed && !TERRAIN[adjacent.terrain]?.impassable;
    }).length >= 2
  ));
  const adjacent = neighbors(center)
    .map((point) => game.state.cells[keyOf(point.q, point.r)])
    .filter((cell) => cell?.revealed && !TERRAIN[cell.terrain]?.impassable)
    .slice(0, 2);
  const released = game.testAddUnit({ type: "caveDweller", ownerId: "p1", cellId: center.id });
  game.testAddUnit({ type: "fighter", ownerId: "p1", cellId: adjacent[0].id });
  game.testAddUnit({ type: "fighter", ownerId: "p2", cellId: adjacent[1].id });
  game.state.units[released.id].controllerId = null;
  game.state.releasedSavages = [released.id];
  game.testResetTurn("p2");
  game.state.releasedSavages = [released.id];
  game.endPlayerTurn();
  assert.equal(game.state.phase, "savage",
    "a released Savage requiring a decision pauses before the next round begins");
  assert.equal(game.state.pending[0]?.type, "savageChoice",
    "the released Savage choice remains synchronized with the Savage phase");
  assert.equal(game.state.round, 1, "the round does not advance while its released Savage waits");
  game.resolveDaiSavageChoice();
  assert.equal(game.state.pending.length, 0);
  assert.equal(game.state.phase, "chooseUnit");
  assert.equal(game.state.round, 2,
    "the next round begins only after the released Savage decision resolves");
}

{
  const roster = players(2);
  roster.forEach((player) => { player.controlMode = PLAYER_CONTROL_MODES.DAI_NORMAL_BASE; });
  const game = new HexabbysEngine({
    players: roster,
    scenario: createSchematicScenario(2, { mapSeed: 313 }),
    seed: 313,
  });
  assert.equal(game.runCurrentDaiTurn(), true, "Normal DAI deploys a player through the shared engine entry point");
  assert.equal(game.runCurrentDaiTurn(), true, "Normal DAI deploys the opposing player through the shared engine entry point");
  assert.ok(game.state.auditLog.some((entry) => entry.event.startsWith("dai.normal.")),
    "Normal DAI records its tactical unit/action choices in the audit log");
  const normalAction = game.state.auditLog.find((entry) => entry.event === "dai.normal.action.select");
  assert.ok(Number.isFinite(normalAction?.data?.plan?.total),
    "Normal DAI audit records the engine-simulated value of its selected action plan");
}

{
  const roster = players(2);
  roster[0].controlMode = PLAYER_CONTROL_MODES.DAI_EASY_BASE;
  const game = new HexabbysEngine({
    players: roster,
    scenario: createSchematicScenario(2, { mapSeed: 29 }),
    roller: alwaysSix,
    seed: 29,
    autoDeploy: false,
  });
  assert.equal(game.currentPlayer.controlMode, PLAYER_CONTROL_MODES.DAI_EASY_BASE);
  game.runCurrentDaiTurn();
  assert.equal(game.state.phase, "deployment", "Easy DAI completes its own deployment");
  assert.equal(game.state.currentPlayerIndex, 1, "deployment advances to the next player");
  assert.ok(
    Object.values(game.state.units)
      .filter((unit) => unit.ownerId === "p1" && unit.origin === "core")
      .every((unit) => unit.cellId),
    "Easy DAI places every selected Core Unit on its Starting Tile",
  );
  const restored = HexabbysEngine.fromSavedGame(game.exportGame(), { roller: alwaysSix });
  assert.equal(
    restored.state.players[0].controlMode,
    PLAYER_CONTROL_MODES.DAI_EASY_BASE,
    "per-player DAI control survives save and restore",
  );
  const legacy = game.exportGame();
  delete legacy.state.players[0].controlMode;
  assert.equal(
    HexabbysEngine.fromSavedGame(legacy, { roller: alwaysSix }).state.players[0].controlMode,
    PLAYER_CONTROL_MODES.HUMAN,
    "legacy saves default each player to Human control",
  );
}

for (const trophyTarget of [
  { type: "shambler", controllerId: null, label: "natural Cave Savage" },
  { type: "arsonist", controllerId: "p2", label: "persistently controlled Savage" },
  { type: "microphage", controllerId: "p2", label: "summoned unit with no documented effects" },
]) {
  const game = new HexabbysEngine({
    players: players(2),
    scenario: createTestScenario(2, { mapSeed: 35 }),
    roller: alwaysSix,
    seed: 35,
  });
  const center = Object.values(game.state.cells).find((cell) => (
    cell.revealed && !TERRAIN[cell.terrain]?.impassable
    && neighbors(cell).some((point) => {
      const adjacentCell = game.state.cells[keyOf(point.q, point.r)];
      return adjacentCell?.revealed && !TERRAIN[adjacentCell.terrain]?.impassable;
    })
  ));
  const adjacent = neighbors(center)
    .map((point) => game.state.cells[keyOf(point.q, point.r)])
    .find((cell) => cell?.revealed && !TERRAIN[cell.terrain]?.impassable);
  const fighter = game.testAddUnit({ type: "fighter", ownerId: "p1", cellId: center.id });
  const target = game.testAddUnit({ type: trophyTarget.type, ownerId: "p2", cellId: adjacent.id });
  game.state.units[target.id].controllerId = trophyTarget.controllerId;
  game.testSetUnitState(target.id, "wounded");
  game.activate(fighter.id);
  game.finishAdjacent(fighter.id, target.id);
  assert.ok(
    game.trophyOptions(fighter.id).some((trophy) => trophy.unitType === trophyTarget.type),
    `defeating a ${trophyTarget.label} awards its Unit Card as a trophy`,
  );
}

{
  const roster = [
    {
      name: "Fungoid DAI",
      faction: "fungoids",
      squad: ["fungusQueen"],
      controlMode: PLAYER_CONTROL_MODES.DAI_EASY_BASE,
    },
    { name: "Humans", faction: "humans", squad: ["fighter"] },
  ];
  const game = new HexabbysEngine({
    players: roster,
    scenario: createTestScenario(2, { mapSeed: 36 }),
    roller: alwaysSix,
    seed: 36,
  });
  const passable = Object.values(game.state.cells)
    .filter((cell) => cell.revealed && !TERRAIN[cell.terrain]?.impassable);
  const queenCell = passable.find((cell) => neighbors(cell).some((point) => {
    const adjacentCell = game.state.cells[keyOf(point.q, point.r)];
    return adjacentCell?.revealed && !TERRAIN[adjacentCell.terrain]?.impassable;
  }));
  const minionCell = neighbors(queenCell)
    .map((point) => game.state.cells[keyOf(point.q, point.r)])
    .find((cell) => cell?.revealed && !TERRAIN[cell.terrain]?.impassable);
  const enemyCell = [...passable]
    .filter((cell) => cell.id !== queenCell.id && cell.id !== minionCell.id)
    .sort((a, b) => axialDistance(b, queenCell) - axialDistance(a, queenCell))[0];
  const queen = game.testAddUnit({ type: "fungusQueen", ownerId: "p1", cellId: queenCell.id });
  const existingSpawn = game.testAddUnit({ type: "microphage", ownerId: "p1", cellId: minionCell.id });
  game.state.units[existingSpawn.id].createdBy = queen.id;
  game.state.units[existingSpawn.id].cannotActRound = game.state.round;
  game.testAddUnit({ type: "fighter", ownerId: "p2", cellId: enemyCell.id });
  game.runCurrentDaiTurn();
  assert.notEqual(
    game.state.units[queen.id].cellId,
    queenCell.id,
    "Easy DAI repositions Fungus Queen when she already has a living summon",
  );
}

{
  const roster = players(2);
  roster[0].controlMode = PLAYER_CONTROL_MODES.DAI_EASY_BASE;
  const game = new HexabbysEngine({
    players: roster,
    scenario: createTestScenario(2, { mapSeed: 33 }),
    roller: alwaysSix,
    seed: 33,
  });
  const center = Object.values(game.state.cells).find((cell) => {
    if (!cell.revealed || TERRAIN[cell.terrain]?.impassable) return false;
    return neighbors(cell).filter((point) => {
      const adjacentCell = game.state.cells[keyOf(point.q, point.r)];
      return adjacentCell?.revealed && !TERRAIN[adjacentCell.terrain]?.impassable;
    }).length >= 2;
  });
  const adjacent = neighbors(center)
    .map((point) => game.state.cells[keyOf(point.q, point.r)])
    .filter((cell) => cell?.revealed && !TERRAIN[cell.terrain]?.impassable)
    .slice(0, 2);
  const fighter = game.testAddUnit({ type: "fighter", ownerId: "p1", cellId: center.id });
  const woundedAlly = game.testAddUnit({ type: "cleric", ownerId: "p1", cellId: adjacent[0].id });
  game.testSetUnitState(woundedAlly.id, "wounded");
  const enemy = game.testAddUnit({ type: "guardian", ownerId: "p2", cellId: adjacent[1].id });
  game.testAddTrophy(fighter.id, "arcanum");
  game.runCurrentDaiTurn();
  assert.equal(game.state.units[woundedAlly.id].state, "alive", "Easy DAI uses a Liqueur trophy on an adjacent Wounded ally");
  assert.notEqual(game.state.units[enemy.id].state, "alive", "Easy DAI follows trophy support with an immediate legal attack");
}

{
  const roster = players(2);
  roster[0].controlMode = PLAYER_CONTROL_MODES.DAI_EASY_BASE;
  const game = new HexabbysEngine({
    players: roster,
    scenario: createTestScenario(2, { mapSeed: 31 }),
    roller: alwaysSix,
    seed: 31,
  });
  const center = Object.values(game.state.cells).find((cell) => (
    cell.revealed
    && !TERRAIN[cell.terrain]?.impassable
    && neighbors(cell).some((point) => {
      const adjacentCell = game.state.cells[keyOf(point.q, point.r)];
      return adjacentCell?.revealed && !TERRAIN[adjacentCell.terrain]?.impassable;
    })
  ));
  const adjacent = neighbors(center)
    .map((point) => game.state.cells[keyOf(point.q, point.r)])
    .find((cell) => cell?.revealed && !TERRAIN[cell.terrain]?.impassable);
  game.testAddUnit({ type: "fighter", ownerId: "p1", cellId: center.id });
  const target = game.testAddUnit({ type: "guardian", ownerId: "p2", cellId: adjacent.id });
  game.testSetUnitState(target.id, "wounded");
  game.runCurrentDaiTurn();
  assert.equal(game.state.units[target.id].state, "dead", "Easy DAI takes an immediate adjacent finishing opportunity");
  assert.equal(game.state.currentPlayerIndex, 1, "Easy DAI completes its Player Turn and hands off");
  assert.ok(
    game.state.log.some((entry) => entry.type === "dai" && entry.message.includes("Easy DAI")),
    "Easy DAI turn decisions are visible in the public log",
  );
}

{
  const roster = players(2);
  roster.forEach((player) => { player.controlMode = PLAYER_CONTROL_MODES.DAI_EASY_BASE; });
  const game = new HexabbysEngine({
    players: roster,
    scenario: createSchematicScenario(2, { mapSeed: 37 }),
    roller: alwaysSix,
    seed: 37,
    savageControlMode: SAVAGE_CONTROL_MODES.DAI_SAVAGE_BASE,
  });
  const hiddenAtStart = Object.values(game.state.tiles).filter((tile) => tile.faceDown).length;
  for (let turn = 0; turn < 12 && !game.state.winner && !game.state.draw; turn += 1) {
    assert.equal(game.runCurrentDaiTurn(), true, "an active Easy DAI player resolves its complete turn");
  }
  const hiddenAfterPlay = Object.values(game.state.tiles).filter((tile) => tile.faceDown).length;
  assert.ok(
    hiddenAfterPlay < hiddenAtStart,
    "DAI-versus-DAI play advances into Exploration instead of stalling on Starting Tiles",
  );
  assert.ok(
    game.state.log.some((entry) => ["move", "skill"].includes(entry.type)),
    "DAI-versus-DAI play produces real tactical actions",
  );
  assert.ok(
    game.state.log.some((entry) => entry.type === "faction"),
    "DAI-versus-DAI play uses a useful one-step faction ability",
  );
}

{
  const roster = [
    {
      name: "Human DAI",
      faction: "humans",
      squad: FACTIONS.humans.core.slice(0, 4),
      controlMode: PLAYER_CONTROL_MODES.DAI_EASY_BASE,
    },
    {
      name: "Chthonid DAI",
      faction: "chthonids",
      squad: FACTIONS.chthonids.core.slice(0, 4),
      controlMode: PLAYER_CONTROL_MODES.DAI_EASY_BASE,
    },
  ];
  const game = new HexabbysEngine({
    players: roster,
    scenario: createSchematicScenario(2, { mapSeed: 2 }),
    seed: 2,
  });
  assert.doesNotThrow(() => {
    for (let step = 0; step < 100 && !game.state.winner && !game.state.draw; step += 1) {
      if (game.state.pending[0]?.type === "savageChoice") game.resolveDaiSavageChoice();
      else game.runCurrentDaiTurn();
    }
  }, "two DAI players can resolve Savage Hallucinations without entering an illegal phase");
  assert.ok(game.state.winner || game.state.draw, "the reproduced two-DAI game reaches a terminal result");
  assert.ok(!game.state.log.some((entry) =>
    entry.type === "forced" && ["timeLord", "castling"].includes(entry.data?.forcedSkillId)),
  "Hallucinations never treats allied-only or multi-unit utility skills as Combat skills");
}

{
  const roster = players(2);
  roster.forEach((player) => { player.controlMode = PLAYER_CONTROL_MODES.DAI_EASY_BASE; });
  const game = new HexabbysEngine({
    players: roster,
    scenario: createSchematicScenario(2, { mapSeed: 91 }),
    seed: 91,
  });
  game.runCurrentDaiTurn();
  game.runCurrentDaiTurn();
  game.state.phase = "activation";
  game.state.activation = null;
  assert.equal(game.runCurrentDaiTurn(), true, "Easy DAI repairs an empty Activation state instead of no-oping");
  assert.ok(
    game.state.log.some((entry) => entry.message.includes("repaired an empty Activation state")),
    "the activation-state repair is visible in the public log",
  );
}

function relocate(game, unit, cell) {
  if (unit.cellId && game.state.cells[unit.cellId]?.occupantId === unit.id) game.state.cells[unit.cellId].occupantId = null;
  if (cell.occupantId) {
    const displaced = game.state.units[cell.occupantId];
    if (displaced) displaced.cellId = null;
  }
  cell.occupantId = unit.id;
  cell.revealed = true;
  unit.cellId = cell.id;
}

function adjacentEmpty(game, cellId) {
  const origin = game.state.cells[cellId];
  return neighbors(origin)
    .map((point) => game.state.cells[keyOf(point.q, point.r)])
    .find((cell) => cell && !cell.occupantId && !TERRAIN[cell.terrain]?.impassable);
}

function resetForActivation(game) {
  game.state.phase = "chooseUnit";
  game.state.activation = null;
  game.state.activatedThisTurn = [];
}

const supportedResolvers = new Set([
  "unity", "connection", "timeLord", "chainDeath", "castling", "copySkills", "piercingLeap",
  "piercingLine", "carrionEater", "hallucinations", "mold", "controlWounded", "controlSavages",
  "parasitism", "daze", "delegation", "prayer", "teleportTarget", "pull", "charge", "ballista",
  "activateDrone", "explosion", "radiusAttack", "areaSingleRoll",
]);

assert.equal(Object.keys(UNITS).length, 32, "all 32 canonical unit cards are catalogued");
for (const card of Object.values(UNITS)) {
  assert.ok(Number.isInteger(card.movement), `${card.name} has Movement`);
  assert.ok(card.description, `${card.name} has its printed description`);
  for (const skill of card.skills) {
    assert.ok(skill.category, `${card.name}/${skill.name} has category`);
    assert.ok(skill.description || ["movement", "passive"].includes(skill.category), `${card.name}/${skill.name} has readable rules`);
    if (skill.resolver) assert.ok(supportedResolvers.has(skill.resolver), `${skill.resolver} has an engine resolver`);
  }
  for (const trophy of card.trophies) {
    const catalog = trophy.type === "substance" ? TROPHY_SUBSTANCES : CANONICAL_TOTEMS;
    const normal = (value) => String(value).toLowerCase().replace(/[^a-z0-9]+/g, "");
    assert.ok(Object.entries(catalog).some(([id, effect]) =>
      normal(id) === normal(trophy.id) || normal(effect.name) === normal(trophy.id)),
    `${card.name}/${trophy.name} has a canonical effect resolver`);
  }
}

for (const count of [2, 3]) {
  const scenario = createSchematicScenario(count);
  assert.equal(scenario.tiles.filter((tile) => tile.startPlayer !== undefined).length, count);
  assert.equal(scenario.tiles.filter((tile) => tile.startPlayer === undefined).length, count * 3);
  const game = gameFor(players(count));
  assert.equal(game.state.phase, "chooseUnit");
  assert.equal(game.state.players.length, count);
  assert.equal(new Set(scenario.cells.map((cell) => cell.id)).size, scenario.cells.length, "tile cells never overlap");
  for (const tile of scenario.tiles) {
    const rowCounts = new Map();
    for (const id of tile.cellIds) {
      const cell = scenario.cells.find((entry) => entry.id === id);
      rowCounts.set(cell.r, (rowCounts.get(cell.r) ?? 0) + 1);
    }
    const rows = [...rowCounts.entries()].sort(([a], [b]) => a - b).map(([, count]) => count);
    assert.deepEqual(rows, [2, 3, 4, 3], `${tile.id} uses the physical 2/3/4/3 form`);
  }
}

{
  let dwellings = 0;
  let mapTiles = 0;
  for (let seed = 1; seed <= 200; seed += 1) {
    const scenario = createSchematicScenario(2, { mapSeed: seed });
    for (const tile of scenario.tiles.filter((entry) => entry.tileType === "map")) {
      mapTiles += 1;
      if (tile.cellIds.some((id) => scenario.cells.find((cell) => cell.id === id)?.terrain === "cave")) dwellings += 1;
    }
  }
  const dwellingRate = dwellings / mapTiles;
  assert.ok(dwellingRate >= 0.65 && dwellingRate <= 0.75, `digital Dwelling generation remains near 70% (actual ${dwellingRate})`);
}

{
  const roster = players(2, { 0: ["fighter", "sniper"], 1: ["guardian"] });
  const game = new HexabbysEngine({
    players: roster,
    scenario: createSchematicScenario(2),
    roller: alwaysSix,
    autoDeploy: false,
  });
  assert.equal(game.state.phase, "deployment");
  for (const unit of game.legalDeploymentUnits()) {
    const cell = Object.values(game.state.cells).find((entry) =>
      entry.startPlayer === game.state.currentPlayerIndex && !entry.occupantId);
    game.deployUnit(unit.id, cell.id);
  }
  game.confirmDeployment();
  assert.equal(game.state.currentPlayerIndex, 1);
  for (const unit of game.legalDeploymentUnits()) {
    const cell = Object.values(game.state.cells).find((entry) =>
      entry.startPlayer === game.state.currentPlayerIndex && !entry.occupantId);
    game.deployUnit(unit.id, cell.id);
  }
  game.confirmDeployment();
  assert.equal(game.state.phase, "chooseUnit");
}

{
  const roster = [
    { name: "Firefly", faction: "fungoids", squad: ["firefly"] },
    { name: "Target", faction: "humans", squad: ["fighter"] },
  ];
  const game = gameFor(roster);
  const firefly = Object.values(game.state.units).find((unit) => unit.type === "firefly");
  const target = Object.values(game.state.units).find((unit) => unit.type === "fighter");
  const sourceCell = Object.values(game.state.cells).find((cell) => cell.startPlayer === 0 && cell.localLabel === "C7");
  relocate(game, firefly, sourceCell);
  const targetCell = Object.values(game.state.cells).find((cell) => cell.startPlayer === 0 && cell.localLabel === "C8");
  relocate(game, target, targetCell);
  const destination = Object.values(game.state.cells).find((cell) => cell.startPlayer === 0 && cell.localLabel === "C11");
  game.activate(firefly.id);
  game.useSkill(firefly.id, "daze", {
    targetId: target.id,
    destinationId: destination.id,
    route: [target.cellId, destination.id],
  });
  assert.equal(target.cellId, destination.id, "Daze resolves the explicitly declared forced Movement path");
}

{
  const game = gameFor(players(2, { 0: ["fighter"], 1: ["guardian"] }));
  const fighter = Object.values(game.state.units).find((unit) => unit.type === "fighter");
  const sniper = Object.values(game.state.units).find((unit) => unit.type === "sniper");
  fighter.trophies.push({
    name: "Guardian",
    unitType: "guardian",
    effects: structuredClone(UNITS.guardian.trophies),
  });
  game.activate(fighter.id);
  game.useTrophy(fighter.id, 0, "substance");
  assert.equal(fighter.trophies.length, 0, "used trophy is discarded");
  assert.ok(fighter.effects.some((effect) => effect.type === "reroll"), "Second Chance is armed for the activation");
  const rerollStatus = game.unitStatus(fighter.id).statuses.find((effect) => effect.type === "reroll");
  assert.equal(rerollStatus.provenance?.kind, "trophy", "a spent trophy remains the visible provenance of its ongoing effect");
  assert.ok(rerollStatus.provenanceText.includes("Guardian trophy"),
    "unit inspection explains which trophy created an ongoing effect");
}

{
  const game = gameFor(players(2, { 0: ["fighter"], 1: ["guardian"] }));
  const fighter = Object.values(game.state.units).find((unit) => unit.type === "fighter");
  fighter.trophies.push({
    name: "Guardian",
    unitType: "guardian",
    effects: structuredClone(UNITS.guardian.trophies),
  });
  const options = game.trophyOptions(fighter.id);
  assert.equal(options.length, 1, "carried trophy is exposed by the public inspection method");
  assert.deepEqual(options[0].effects.map((effect) => effect.name), ["Second Chance", "Sphere of Chains"]);
  assert.equal(options[0].usableNow, false);
  game.activate(fighter.id);
  assert.equal(game.trophyOptions(fighter.id)[0].usableNow, true, "trophy actions report when they are usable");
}

{
  const game = gameFor(players(2, { 0: ["fighter"], 1: ["guardian"] }));
  const fighter = Object.values(game.state.units).find((unit) => unit.type === "fighter");
  const guardian = Object.values(game.state.units).find((unit) => unit.type === "guardian");
  const anchor = Object.values(game.state.cells).find((cell) =>
    cell.revealed && !TERRAIN[cell.terrain]?.impassable);
  relocate(game, fighter, anchor);
  relocate(game, guardian, adjacentEmpty(game, anchor.id));
  guardian.state = "wounded";
  fighter.trophies.push({
    name: "Web-Weaver",
    unitType: "webWeaver",
    effects: structuredClone(UNITS.webWeaver.trophies),
  });
  game.activate(fighter.id);
  game.useTrophy(fighter.id, 0, "totem", { targetId: guardian.id });
  const controlStatus = game.unitStatus(guardian.id).statuses.find((status) => status.type === "control");
  assert.equal(guardian.controllerId, fighter.controllerId, "Spores trophy transfers control of its Wounded target");
  assert.equal(controlStatus.provenance?.kind, "trophy", "trophy-based control preserves its origin after the card is spent");
  assert.ok(controlStatus.provenanceText.includes("Web-Weaver trophy"),
    "controlled unit card names the trophy responsible for control");
}

{
  const game = gameFor(players(2, { 0: ["fighter"], 1: ["guardian"] }));
  const fighter = Object.values(game.state.units).find((unit) => unit.type === "fighter");
  const guardian = Object.values(game.state.units).find((unit) => unit.type === "guardian");
  const anchor = Object.values(game.state.cells).find((cell) =>
    cell.revealed && !TERRAIN[cell.terrain]?.impassable);
  relocate(game, fighter, anchor);
  relocate(game, guardian, adjacentEmpty(game, anchor.id));
  fighter.trophies.push({
    name: "Legion",
    unitType: "legion",
    effects: structuredClone(UNITS.legion.trophies),
  });
  game.activate(fighter.id);
  game.useTrophy(fighter.id, 0, "totem", { targetId: guardian.id });
  const copied = game.unitStatus(fighter.id).copiedSkills;
  assert.ok(copied.length > 0, "Transformation trophy grants the target's active skills");
  assert.ok(copied.every((entry) =>
    entry.donorId === guardian.id
    && entry.grantedBySkillName === "Transformation"
    && entry.provenance?.trophyName === "Legion"),
  "every trophy-copied skill exposes donor, granting effect, trophy, and expiry");
}

{
  const game = gameFor(players(2, { 0: ["fighter"], 1: ["guardian"] }));
  const fighter = Object.values(game.state.units).find((unit) => unit.type === "fighter");
  const destination = adjacentEmpty(game, fighter.cellId);
  assert.ok(destination, "fighter has a legal neighboring cell");
  game.activate(fighter.id);
  game.move(fighter.id, destination.id);
  assert.equal(fighter.cellId, destination.id);
  assert.equal(game.state.activation.moved, true);
}

{
  const game = gameFor(players(2, { 0: ["fighter"], 1: ["guardian"] }));
  const fighter = Object.values(game.state.units).find((unit) => unit.type === "fighter");
  const guardian = Object.values(game.state.units).find((unit) => unit.type === "guardian");
  const anchor = Object.values(game.state.cells).find((cell) => cell.revealed && !TERRAIN[cell.terrain]?.impassable);
  const enemyCell = adjacentEmpty(game, anchor.id);
  relocate(game, fighter, anchor);
  relocate(game, guardian, enemyCell);
  game.activate(fighter.id);
  game.useSkill(fighter.id, "lunge", { targetId: guardian.id });
  assert.equal(guardian.state, "wounded");
  assert.equal(game.state.lastRoll.skillName, "Lunge", "latest die result is exposed to the client");
  assert.equal(game.state.lastRoll.final, 6);
  resetForActivation(game);
  game.activate(fighter.id);
  game.useSkill(fighter.id, "lunge", { targetId: guardian.id });
  assert.equal(guardian.state, "dead");
  assert.equal(fighter.trophies.length, 1, "eligible nearby Core killer claims a trophy");
  assert.equal(game.trophyOptions(fighter.id)[0].name, "Guardian");
  assert.deepEqual(
    game.trophyOptions(fighter.id)[0].effects.map((effect) => effect.name),
    UNITS.guardian.trophies.map((effect) => effect.name),
    "the claimed Human trophy exposes both of its printed abilities",
  );
  assert.ok(game.state.log.some((entry) =>
    entry.type === "trophy" && entry.data?.awarded === true
    && entry.data.killerId === fighter.id && entry.data.deadId === guardian.id),
  "successful trophy transfer is recorded with killer and defeated-unit IDs");

  const restored = HexabbysEngine.fromSavedGame(game.exportGame());
  const restoredFighter = restored.getUnit(fighter.id);
  assert.equal(restoredFighter.trophies.length, 1, "claimed trophy survives save and reload");
  assert.deepEqual(
    restored.trophyOptions(fighter.id)[0].effects.map((effect) => effect.name),
    UNITS.guardian.trophies.map((effect) => effect.name),
    "reloaded trophy retains its Substance and Totem descriptions",
  );
  resetForActivation(restored);
  restored.activate(fighter.id);
  assert.equal(restored.trophyOptions(fighter.id)[0].usableNow, true,
    "reloaded trophy abilities become usable during the Fighter's later Activation");
}

{
  const game = gameFor(players(2, { 0: ["fighter"], 1: ["dualFaced"] }));
  const fighter = Object.values(game.state.units).find((unit) => unit.type === "fighter");
  const guardian = Object.values(game.state.units).find((unit) => unit.type === "dualFaced");
  const cells = Object.values(game.state.cells).filter((cell) => cell.revealed && !TERRAIN[cell.terrain]?.impassable);
  const anchor = cells.find((cell) => adjacentEmpty(game, cell.id));
  relocate(game, fighter, anchor);
  const bindCell = adjacentEmpty(game, fighter.cellId);
  relocate(game, guardian, bindCell);
  const destination = neighbors(anchor).map((point) => game.state.cells[keyOf(point.q, point.r)])
    .find((cell) => cell?.revealed && !cell.occupantId && cell.id !== bindCell.id && !TERRAIN[cell.terrain]?.impassable);
  assert.ok(destination);
  game.activate(fighter.id);
  game.move(fighter.id, destination.id);
  assert.equal(fighter.state, "wounded", "mandatory Bind resolves before Movement");
  assert.equal(fighter.cellId, anchor.id, "wounded actor does not complete declared Movement");
}

{
  const roster = [
    { name: "Mechanic", faction: "humans", squad: ["mechanic"] },
    { name: "Enemy", faction: "chthonids", squad: ["guardian"] },
  ];
  const game = gameFor(roster);
  const mechanic = Object.values(game.state.units).find((unit) => unit.type === "mechanic");
  const destination = adjacentEmpty(game, mechanic.cellId);
  game.activate(mechanic.id);
  game.useSkill(mechanic.id, "demolitionDrone", { destinationId: destination.id });
  const drone = game.getUnit(game.state.activation.unitId);
  assert.equal(drone.type, "demolitionDrone", "successful summon creates Immediate Activation");
  const droneDestinationId = game.movementOptions(drone.id).legalNext[0];
  assert.ok(droneDestinationId, "summoned drone has a legal Movement step");
  game.move(drone.id, droneDestinationId);
  assert.ok(!game.legalActions(drone.id).some((action) => action.type === "move"), "summoned unit cannot Move twice in its Immediate Activation");
  assert.throws(() => game.move(drone.id, drone.cellId), /already completed its Movement/);
  game.endActivation("test");
  assert.equal(game.state.phase, "chooseUnit", "parent Summoning Activation returns to unit selection");
  assert.ok(game.state.activatedThisTurn.includes(drone.id), "summoned unit cannot receive a second Normal Activation that Player Turn");
  assert.ok(!game.legalActions(drone.id).some((action) => action.type === "activate"), "summoned unit cannot be reactivated after its Immediate Activation");
}

{
  const game = gameFor(players(2, { 0: ["fighter", "sniper"], 1: ["guardian"] }));
  const fighter = Object.values(game.state.units).find((unit) => unit.type === "fighter");
  const sniper = Object.values(game.state.units).find((unit) => unit.type === "sniper");
  game.activate(fighter.id);
  game.endActivation("pass");
  assert.equal(game.state.phase, "chooseUnit", "finishing one unit does not finish the Player Turn");
  assert.ok(!game.legalActions(fighter.id).some((action) => action.type === "activate"), "completed unit cannot activate twice");
  assert.ok(game.legalActions(sniper.id).some((action) => action.type === "activate"), "another unit remains available");
  game.activate(sniper.id);
  assert.equal(game.state.activation.unitId, sniper.id, "second unit activates in the same Player Turn");
}

{
  const roster = [
    { name: "Humans", faction: "humans", squad: ["fighter", "sniper"] },
    { name: "Enemy", faction: "chthonids", squad: ["guardian"] },
  ];
  const game = gameFor(roster);
  const fighter = Object.values(game.state.units).find((unit) => unit.type === "fighter");
  const sniper = Object.values(game.state.units).find((unit) => unit.type === "sniper");
  const nearby = adjacentEmpty(game, fighter.cellId);
  relocate(game, sniper, nearby);
  game.activate(fighter.id);
  game.endActivation("completed earlier");
  assert.ok(game.state.activatedThisTurn.includes(fighter.id));
  game.useFactionAbility("tacticalRelocation", { sourceId: sniper.id, targetId: fighter.id });
  assert.equal(game.state.activation.unitId, fighter.id, "Tactical Relocation delegates to the already-activated Human");
  assert.equal(game.state.activation.immediate, true, "delegated Human receives an extra Immediate Activation");
  assert.ok(game.state.activatedThisTurn.includes(sniper.id), "source spends its Normal Activation");
}

{
  const roster = [
    { name: "Mechanic", faction: "humans", squad: ["mechanic"] },
    { name: "Enemy", faction: "chthonids", squad: ["guardian"] },
  ];
  const game = gameFor(roster);
  const mechanic = Object.values(game.state.units).find((unit) => unit.type === "mechanic");
  const guardian = Object.values(game.state.units).find((unit) => unit.type === "guardian");
  const summonCell = adjacentEmpty(game, mechanic.cellId);
  game.activate(mechanic.id);
  game.useSkill(mechanic.id, "jammingDrone", { destinationId: summonCell.id });
  const drone = game.getUnit(game.state.activation.unitId);
  const affectedCell = adjacentEmpty(game, drone.cellId);
  relocate(game, guardian, affectedCell);
  const status = game.unitStatus(guardian.id);
  assert.ok(status.statuses.some((entry) => entry.type === "jammingField" && entry.modifier === -1),
    "unit inspection exposes hostile Jamming Field penalty");
  assert.ok(game.cellEffects(guardian.cellId, guardian.id).auras.some((entry) => entry.type === "jammingField"),
    "cell inspection exposes active auras");
  const droneInspection = game.unitStatus(drone.id);
  assert.ok(droneInspection.relationships.some((entry) =>
    entry.type === "created" && entry.sourceId === mechanic.id),
  "a summoned token identifies its creator on its card");
  assert.ok(droneInspection.markers.some((marker) => marker.code === "Σ"),
    "a summoned token receives the shared created-unit map marker");
  guardian.skipMarkers = 1;
  assert.ok(game.unitStatus(guardian.id).statuses.some((entry) => entry.type === "paralyzed"),
    "unit inspection exposes paralysis/skip status");
}

{
  const game = gameFor(players(2, { 0: ["fighter"], 1: ["guardian"] }));
  const fighter = Object.values(game.state.units).find((unit) => unit.type === "fighter");
  game.activate(fighter.id);
  game.endActivation("save test");
  const saved = game.exportGame();
  const restored = HexabbysEngine.fromSavedGame(saved, { roller: alwaysSix });
  assert.deepEqual(restored.getView(), game.getView(), "saved engine state restores without losing gameplay state");
  assert.equal(restored.exportGame().diceState, saved.diceState, "seeded dice state persists");
  assert.deepEqual(restored.exportGame().snapshots, saved.snapshots, "Activation history snapshots persist");
  restored.endPlayerTurn();
  assert.notEqual(restored.state.currentPlayerIndex, game.state.currentPlayerIndex, "restored game continues accepting commands");
}

{
  const roster = [
    { name: "Chthonid", faction: "chthonids", squad: ["guardian"] },
    { name: "Human", faction: "humans", squad: ["fighter"] },
  ];
  const game = gameFor(roster);
  const guardian = Object.values(game.state.units).find((unit) => unit.type === "guardian");
  const destination = adjacentEmpty(game, guardian.cellId);
  game.useFactionAbility("teleportation", { unitId: guardian.id, destinationId: destination.id });
  assert.equal(guardian.cellId, destination.id);
  assert.equal(game.currentPlayer.factionUsedThisTurn, true);
}

{
  const game = gameFor(players(2, { 0: ["ballistician"], 1: ["guardian"] }));
  const ballistician = Object.values(game.state.units).find((unit) => unit.type === "ballistician");
  const guardian = Object.values(game.state.units).find((unit) => unit.type === "guardian");
  relocate(game, guardian, adjacentEmpty(game, ballistician.cellId));
  game.activate(ballistician.id);
  game.useSkill(ballistician.id, "tracerRound", { targetId: guardian.id });
  assert.equal(guardian.state, "alive", "Tracer Round is a ranged curse and does not damage its target");
  assert.ok(game.unitStatus(guardian.id).statuses.some((status) => status.type === "marked"),
    "Tracer Round still applies its Marked debuff");
}

{
  const game = gameFor([
    { name: "Fungoids", faction: "fungoids", squad: ["webWeaver", "firefly"] },
    { name: "Humans", faction: "humans", squad: ["fighter"] },
  ], () => 1);
  const webWeaver = Object.values(game.state.units).find((unit) => unit.type === "webWeaver");
  const firefly = Object.values(game.state.units).find((unit) => unit.type === "firefly");
  webWeaver.state = "wounded";
  const playerBefore = game.currentPlayer.id;
  game.useFactionAbility("sporeRebirth", {
    targetId: webWeaver.id,
    replacementType: "mistwalker",
  });
  assert.equal(game.currentPlayer.id, playerBefore,
    "failed Spore Rebirth does not hand the game to the next player");
  assert.equal(game.state.phase, "chooseUnit",
    "failed Spore Rebirth returns to unit selection in the same Player Turn");
  assert.ok(game.legalPrimaryUnits().some((unit) => unit.id === firefly.id),
    "remaining Fungoid units can still activate after failed Rebirth");
  assert.equal(webWeaver.state, "wounded", "failed Rebirth leaves its target unchanged");
  assert.ok(!Object.values(game.state.units).some((unit) =>
    unit.ownerId === playerBefore && unit.type === "mistwalker" && unit.state !== "dead"),
  "failed Rebirth creates no replacement");
  assert.equal(game.currentPlayer.factionUsedThisTurn, true,
    "the failed faction attempt is consumed for this Player Turn");
  assert.equal(game.currentPlayer.sporeRebirthUsedRound, game.state.round,
    "the once-per-round Rebirth attempt is consumed on failure");
}

{
  const game = gameFor(players(2, { 0: ["fighter"], 1: ["guardian"] }));
  const fighter = Object.values(game.state.units).find((unit) => unit.type === "fighter");
  const guardian = Object.values(game.state.units).find((unit) => unit.type === "guardian");
  const boundary = Object.values(game.state.cells).find((cell) =>
    cell.startPlayer === 0 && cell.revealed && neighbors(cell).some((point) => {
      const next = game.state.cells[keyOf(point.q, point.r)];
      return next && !next.revealed;
    }));
  const opponentBoundary = Object.values(game.state.cells).find((cell) =>
    cell.startPlayer === 1 && cell.revealed && neighbors(cell).some((point) => {
      const next = game.state.cells[keyOf(point.q, point.r)];
      return next && !next.revealed;
    }));
  assert.ok(boundary, "schematic board has a revealed/hidden exploration boundary");
  assert.ok(opponentBoundary, "opponent has a separate exploration boundary");
  relocate(game, fighter, boundary);
  relocate(game, guardian, opponentBoundary);
  const ownAdjacentTiles = new Set(neighbors(boundary)
    .map((point) => game.state.cells[keyOf(point.q, point.r)])
    .filter((cell) => cell && !cell.revealed && cell.tileType === "map")
    .map((cell) => cell.tileId));
  const opponentAdjacentTiles = new Set(neighbors(opponentBoundary)
    .map((point) => game.state.cells[keyOf(point.q, point.r)])
    .filter((cell) => cell && !cell.revealed && cell.tileType === "map")
    .map((cell) => cell.tileId));
  assert.deepEqual(new Set(game.explorationPreview().tileIds), ownAdjacentTiles, "Exploration previews only the ending player's controlled units");
  for (const tileId of opponentAdjacentTiles) {
    if (!ownAdjacentTiles.has(tileId)) assert.ok(!game.explorationPreview().tileIds.includes(tileId), "opponent-only adjacent tiles stay hidden");
  }
  const hiddenBefore = Object.values(game.state.tiles).filter((tile) => tile.faceDown).length;
  game.endPlayerTurn();
  const hiddenAfter = Object.values(game.state.tiles).filter((tile) => tile.faceDown).length;
  assert.ok(hiddenAfter < hiddenBefore, "ending a Player Turn reveals tiles adjacent to a stationary non-Savage unit");
  for (const tileId of opponentAdjacentTiles) {
    if (!ownAdjacentTiles.has(tileId)) assert.equal(game.state.tiles[tileId].faceDown, true, "opponent's adjacent tile remains face-down");
  }
}

{
  const roster = players(2, { 0: ["fighter", "sniper"], 1: ["guardian"] });
  const game = new HexabbysEngine({
    players: roster,
    scenario: createSchematicScenario(2, { mapSeed: 1 }),
    roller: alwaysSix,
    seed: 1,
  });
  const fighter = Object.values(game.state.units).find((unit) => unit.type === "fighter");
  const sniper = Object.values(game.state.units).find((unit) => unit.type === "sniper");
  const guardian = Object.values(game.state.units).find((unit) => unit.type === "guardian");
  const explorerCell = Object.values(game.state.cells).find((cell) =>
    cell.startPlayer === 0 && neighbors(cell).some((point) => game.state.cells[keyOf(point.q, point.r)]?.tileId === "map-1"));
  const safeOpponentCell = Object.values(game.state.cells).find((cell) =>
    cell.startPlayer === 1 && neighbors(cell).every((point) => game.state.cells[keyOf(point.q, point.r)]?.revealed !== false));
  const safeFriendlyCell = Object.values(game.state.cells).find((cell) =>
    cell.startPlayer === 0 && cell.id !== explorerCell.id && neighbors(cell).every((point) => game.state.cells[keyOf(point.q, point.r)]?.revealed !== false));
  relocate(game, fighter, explorerCell);
  relocate(game, sniper, safeFriendlyCell);
  relocate(game, guardian, safeOpponentCell);
  const drainSavageChoices = () => {
    while (game.state.pending[0]?.type === "savageChoice") game.resolveSavageChoice(0);
  };
  game.endPlayerTurn();
  drainSavageChoices();
  const shambler = Object.values(game.state.units).find((unit) => unit.type === "shambler" && unit.origin === "savage");
  assert.ok(shambler, "revealed Dwelling spawns the top Savage");
  const firstActivationCount = game.state.log.filter((entry) =>
    entry.type === "savage" && entry.message.includes("controls Shambler's mandatory activation")).length;
  assert.equal(firstActivationCount, 1, "new Savage activates in the revealing player's Savage Step");
  game.endPlayerTurn();
  drainSavageChoices();
  assert.equal(game.state.currentPlayerIndex, 0, "round returns to the revealing player");
  game.endPlayerTurn();
  drainSavageChoices();
  const laterActivationCount = game.state.log.filter((entry) =>
    entry.type === "savage" && entry.message.includes("controls Shambler's mandatory activation")).length;
  assert.equal(laterActivationCount, 2, "natural Savage activates after the same player's turn on later rounds");
  assert.ok(game.state.log.some((entry) =>
    entry.type === "savage" && (entry.message.includes("Shambler moves") || entry.message.includes("Shambler uses"))),
  "Savage follows mandatory attack-or-move behavior");
}

{
  const roster = [
    { name: "Fungoids", faction: "fungoids", squad: ["sporocyte"] },
    { name: "Humans", faction: "humans", squad: ["fighter", "tank"] },
  ];
  const game = gameFor(roster);
  const sporocyte = Object.values(game.state.units).find((unit) => unit.type === "sporocyte");
  const host = Object.values(game.state.units).find((unit) => unit.type === "fighter");
  const sourceCell = Object.values(game.state.cells).find((cell) => cell.revealed && !TERRAIN[cell.terrain]?.impassable);
  const hostCell = neighbors(sourceCell)
    .map((point) => game.state.cells[keyOf(point.q, point.r)])
    .find((cell) => cell?.revealed && !TERRAIN[cell.terrain]?.impassable);
  relocate(game, sporocyte, sourceCell);
  relocate(game, host, hostCell);
  game.activate(sporocyte.id);
  game.useSkill(sporocyte.id, "parasitism", { targetId: host.id });
  assert.equal(host.controllerId, game.state.players[0].id, "Parasitism transfers control to the Sporocyte owner");
  assert.equal(sporocyte.cellId, null, "embedded Sporocyte token is removed from the board");
  assert.equal(sporocyte.embeddedIn, host.id, "Sporocyte records its current host");
  assert.equal(host.hostOf, sporocyte.id, "host records the embedded Sporocyte");
  assert.ok(game.unitStatus(host.id).statuses.some((status) =>
    status.type === "parasitismHost"
    && status.sourceId === sporocyte.id
    && status.description.includes("embedded")),
  "possessed host inspection publicly identifies the embedded Sporocyte");
  const hostInspection = game.unitStatus(host.id);
  assert.ok(hostInspection.markers.some((marker) => marker.code === "P"),
    "possessed host token displays the embedded-parasite marker");
  assert.ok(hostInspection.markers.some((marker) =>
    marker.code === "P1" && marker.playerId === "p1"),
  "possessed host token separately identifies the controlling player");
  assert.ok(hostInspection.copiedSkills.some((entry) =>
    entry.grantedBySkillName === "Parasitism" && entry.donorId === sporocyte.id),
  "possessed host card identifies the hosted skill, its granting effect, and its donor");
  assert.ok(game.state.log.some((entry) =>
    entry.type === "control"
    && entry.data?.mechanism === "parasitism"
    && entry.data?.sourceId === sporocyte.id
    && entry.data?.targetId === host.id
    && entry.data?.active === true),
  "Parasitism records structured control provenance");
  assert.equal(host.cannotActRound, game.state.round, "Parasitism applies Fungoid control sickness");
  assert.ok(!game.legalPrimaryUnits().some((unit) => unit.id === host.id), "new Parasitism host cannot activate in the capture round");
  game.endPlayerTurn();
  game.endPlayerTurn();
  assert.ok(game.legalPrimaryUnits().some((unit) => unit.id === host.id), "Parasitism host becomes available in the following round");
}

{
  const game = gameFor(players(2));
  const fighter = Object.values(game.state.units).find((unit) => unit.ownerId === "p1");
  const saved = game.exportGame();
  saved.state.units[fighter.id].controllerId = "p2";
  saved.state.units[fighter.id].hostOf = null;
  saved.state.effects = saved.state.effects.filter((effect) => effect.targetId !== fighter.id);
  const restored = HexabbysEngine.fromSavedGame(saved);
  assert.equal(restored.state.units[fighter.id].controllerId, "p1",
    "save migration restores an unexplained foreign controller to the unit owner");
  assert.ok(restored.state.log.some((entry) =>
    entry.type === "control"
    && entry.data?.unitId === fighter.id
    && entry.data?.reason === "orphaned-control"),
  "save migration records the controller repair for diagnosis");
}

{
  const game = gameFor(players(2));
  const savage = Object.values(game.state.units).find((unit) => unit.origin === "savage")
    ?? { id: "legacy-savage" };
  const saved = game.exportGame();
  saved.state.phase = "chooseUnit";
  saved.state.pending = [{
    type: "savageChoice",
    savageId: savage.id,
    controllerId: saved.state.players[0].id,
    choices: [{ targetId: "legacy-target", skillId: "legacy-skill" }],
  }];
  saved.state.savageQueue = [savage.id];
  const restored = HexabbysEngine.fromSavedGame(saved);
  assert.equal(restored.state.pending.length, 0,
    "save migration discards a Savage decision left behind after the Player Turn already advanced");
  assert.equal(restored.state.savageQueue.length, 0,
    "save migration clears the obsolete Savage queue with its stale decision");
  assert.ok(restored.state.log.some((entry) => entry.type === "repair"
    && entry.data?.discardedPendingIds?.includes(savage.id)),
  "stale Savage decision repair remains visible in the public log");

  game.state.phase = "chooseUnit";
  game.state.pending = structuredClone(saved.state.pending);
  game.state.savageQueue = [savage.id];
  assert.equal(game.resolveDaiSavageChoice(), false,
    "live DAI recovery discards an impossible Savage decision instead of throwing a phase error");
  assert.equal(game.state.pending.length, 0);
  assert.equal(game.state.savageQueue.length, 0);
}

{
  const roster = [
    { name: "Mistwalker A", faction: "fungoids", squad: ["mistwalker"] },
    { name: "Mistwalker B", faction: "fungoids", squad: ["mistwalker", "webWeaver"] },
  ];
  const game = gameFor(roster);
  const [source, forcedUser] = Object.values(game.state.units).filter((unit) => unit.type === "mistwalker");
  const forcedTarget = Object.values(game.state.units).find((unit) => unit.type === "webWeaver");
  const cells = Object.values(game.state.cells).filter((cell) => cell.revealed && !TERRAIN[cell.terrain]?.impassable);
  const forcedUserCell = cells.find((cell) => neighbors(cell).some((point) => {
    const adjacent = game.state.cells[keyOf(point.q, point.r)];
    return adjacent?.revealed && !TERRAIN[adjacent.terrain]?.impassable;
  }));
  const forcedTargetCell = neighbors(forcedUserCell)
    .map((point) => game.state.cells[keyOf(point.q, point.r)])
    .find((cell) => cell?.revealed && !TERRAIN[cell.terrain]?.impassable);
  const sourceTargetCell = cells.find((cell) =>
    cell.id !== forcedUserCell.id && cell.id !== forcedTargetCell.id
    && axialDistance(cell, forcedUserCell) <= 4);
  relocate(game, source, sourceTargetCell);
  relocate(game, forcedUser, forcedUserCell);
  relocate(game, forcedTarget, forcedTargetCell);
  game.activate(source.id);
  game.useSkill(source.id, "hallucinations", {
    targetId: forcedUser.id,
    forcedSkillId: "mold",
    forcedTargetId: forcedTarget.id,
  });
  assert.ok(game.state.effects.some((effect) =>
    effect.sourceId === forcedUser.id && effect.targetId === forcedTarget.id && effect.type === "rollModifier"),
  "Hallucinations can force a non-damaging skill that can legally target another unit");
  assert.ok(!game.state.activatedThisTurn.includes(forcedUser.id),
    "a Hallucinations-forced skill does not consume the target's Normal Activation");
  assert.ok(game.state.log.some((entry) =>
    entry.type === "forced" && entry.data?.targetId === forcedUser.id
      && entry.data?.consumesNormalActivation === false),
  "Hallucinations records that the forced action does not consume a Normal Activation");
  game.endPlayerTurn();
  assert.ok(game.legalPrimaryUnits().some((unit) => unit.id === forcedUser.id),
    "the Hallucinations target remains activatable on its owner's following Player Turn");
}

{
  const roster = [
    { name: "Mistwalker", faction: "fungoids", squad: ["mistwalker"] },
    { name: "Firefly", faction: "fungoids", squad: ["firefly"] },
    { name: "Human", faction: "humans", squad: ["fighter"] },
  ];
  const game = gameFor(roster);
  const source = Object.values(game.state.units).find((unit) => unit.type === "mistwalker");
  const forcedUser = Object.values(game.state.units).find((unit) => unit.type === "firefly");
  const forcedTarget = Object.values(game.state.units).find((unit) => unit.type === "fighter");
  const cells = Object.values(game.state.cells).filter((cell) =>
    cell.revealed && !TERRAIN[cell.terrain]?.impassable);
  const forcedUserCell = cells.find((cell) => neighbors(cell)
    .map((point) => game.state.cells[keyOf(point.q, point.r)])
    .some((adjacent) => adjacent?.revealed && !TERRAIN[adjacent.terrain]?.impassable
      && neighbors(adjacent).some((point) => {
        const destination = game.state.cells[keyOf(point.q, point.r)];
        return destination?.revealed && !TERRAIN[destination.terrain]?.impassable
          && destination.id !== cell.id;
      })));
  const forcedTargetCell = neighbors(forcedUserCell)
    .map((point) => game.state.cells[keyOf(point.q, point.r)])
    .find((cell) => cell?.revealed && !TERRAIN[cell.terrain]?.impassable
      && neighbors(cell).some((point) => {
        const destination = game.state.cells[keyOf(point.q, point.r)];
        return destination?.revealed && !TERRAIN[destination.terrain]?.impassable
          && destination.id !== forcedUserCell.id;
      }));
  const sourceCell = cells.find((cell) =>
    cell.id !== forcedUserCell.id && cell.id !== forcedTargetCell.id
    && axialDistance(cell, forcedUserCell) > 1
    && axialDistance(cell, forcedUserCell) <= 4);
  relocate(game, source, sourceCell);
  relocate(game, forcedUser, forcedUserCell);
  relocate(game, forcedTarget, forcedTargetCell);
  const initialTargetCell = forcedTarget.cellId;
  game.activate(source.id);
  assert.doesNotThrow(() => game.useSkill(source.id, "hallucinations", {
    targetId: forcedUser.id,
    forcedSkillId: "daze",
    forcedTargetId: forcedTarget.id,
  }), "Hallucinations supplies Daze with a deterministic legal forced-Movement destination");
  assert.notEqual(forcedTarget.cellId, initialTargetCell,
    "a successful Hallucinations-forced Daze moves its forced target");
  assert.ok(!game.state.activatedThisTurn.includes(forcedUser.id),
    "Hallucinations-forced Daze does not consume Firefly's Normal Activation");
}

{
  const roster = [
    { name: "Chthonids A", faction: "chthonids", squad: ["guardian"] },
    { name: "Humans", faction: "humans", squad: ["fighter"] },
  ];
  const game = gameFor(roster);
  const guardian = Object.values(game.state.units).find((unit) => unit.type === "guardian");
  const fighter = Object.values(game.state.units).find((unit) => unit.type === "fighter");
  const sourceCell = Object.values(game.state.cells).find((cell) => cell.revealed && !TERRAIN[cell.terrain]?.impassable);
  const targetCell = Object.values(game.state.cells).find((cell) =>
    cell.id !== sourceCell.id && cell.revealed && !TERRAIN[cell.terrain]?.impassable
    && axialDistance(sourceCell, cell) <= 4);
  relocate(game, guardian, sourceCell);
  relocate(game, fighter, targetCell);
  game.activate(guardian.id);
  assert.throws(
    () => game.useSkill(guardian.id, "timeLord", { targetId: fighter.id }),
    (error) => error instanceof RuleError && error.code === "TIME_TARGET",
    "Time Lord rejects enemy and non-Chthonid targets",
  );
}

{
  const roster = [
    { name: "Dual-Faced", faction: "chthonids", squad: ["dualFaced"] },
    { name: "Arcanum", faction: "chthonids", squad: ["arcanum"] },
  ];
  const game = gameFor(roster);
  const bodies = Object.values(game.state.units).filter((unit) => unit.type === "dualFaced");
  const arcanum = Object.values(game.state.units).find((unit) => unit.type === "arcanum");
  const targetCell = Object.values(game.state.cells).find((cell) => cell.revealed && !TERRAIN[cell.terrain]?.impassable);
  const attackerCell = Object.values(game.state.cells).find((cell) =>
    cell.id !== targetCell.id && cell.revealed && !TERRAIN[cell.terrain]?.impassable
    && axialDistance(targetCell, cell) <= 2);
  relocate(game, bodies[0], targetCell);
  relocate(game, arcanum, attackerCell);
  game.state.currentPlayerIndex = 1;
  resetForActivation(game);
  game.activate(arcanum.id);
  game.useSkill(arcanum.id, "paralyzingStrike", { targetId: bodies[0].id });
  assert.deepEqual(bodies.map((body) => body.skipMarkers), [1, 1], "Connection mirrors negative status effects");
  assert.ok(bodies.every((body) =>
    game.unitStatus(body.id).statuses.find((status) => status.type === "paralyzed")
      ?.sources.some((source) => source.name === "Paralyzing Strike")),
  "mirrored skip markers retain their named skill source on both linked cards");
  assert.ok(bodies.every((body) =>
    game.unitStatus(body.id).markers.some((marker) => marker.code === `L${body.body}`)),
  "both Dual-Faced tokens display their linked body identity");
}

{
  const roster = [
    { name: "Dual-Faced", faction: "chthonids", squad: ["dualFaced"] },
    { name: "Human", faction: "humans", squad: ["fighter"] },
  ];
  const game = gameFor(roster);
  const bodies = Object.values(game.state.units).filter((unit) => unit.type === "dualFaced");
  const victim = Object.values(game.state.units).find((unit) => unit.type === "fighter");
  const attackerCell = Object.values(game.state.cells).find((cell) => cell.revealed && !TERRAIN[cell.terrain]?.impassable);
  const victimCell = neighbors(attackerCell)
    .map((point) => game.state.cells[keyOf(point.q, point.r)])
    .find((cell) => cell?.revealed && !TERRAIN[cell.terrain]?.impassable);
  relocate(game, bodies[0], attackerCell);
  relocate(game, victim, victimCell);
  victim.state = "wounded";
  game.activate(bodies[0].id);
  game.finishAdjacent(bodies[0].id, victim.id);
  assert.equal(bodies[0].trophies.length, 1);
  assert.equal(bodies[1].trophies.length, 1, "both linked bodies can access a trophy collected by either body");
  assert.equal(bodies[0].trophies[0].sharedTrophyId, bodies[1].trophies[0].sharedTrophyId);
  game.activate(bodies[1].id);
  game.useTrophy(bodies[1].id, 0, "substance");
  assert.deepEqual(bodies.map((body) => body.trophies.length), [0, 0], "using a linked trophy consumes the single shared trophy");
}

{
  const roster = [
    { name: "Pyrotechnicians", faction: "humans", squad: ["pyrotechnician", "cleric"] },
    { name: "Targets", faction: "humans", squad: ["fighter", "tank"] },
  ];
  const game = gameFor(roster);
  const pyrotechnician = Object.values(game.state.units).find((unit) => unit.type === "pyrotechnician");
  const cleric = Object.values(game.state.units).find((unit) => unit.type === "cleric");
  const fighter = Object.values(game.state.units).find((unit) => unit.type === "fighter");
  const tank = Object.values(game.state.units).find((unit) => unit.type === "tank");
  const startCells = Object.values(game.state.cells).filter((cell) =>
    cell.startPlayer === 0 && cell.revealed && !TERRAIN[cell.terrain]?.impassable);
  const pair = startCells.flatMap((source) => startCells.map((center) => ({ source, center })))
    .find(({ source, center }) => {
      if (axialDistance(source, center) !== 3) return false;
      const lineIds = new Set(hexLine(source, center).slice(1, -1).map((cell) => keyOf(cell.q, cell.r)));
      return neighbors(center)
        .map((point) => game.state.cells[keyOf(point.q, point.r)])
        .filter((cell) => cell?.revealed && !TERRAIN[cell.terrain]?.impassable && !lineIds.has(cell.id))
        .length >= 2;
    });
  const sourceCell = pair.source;
  const center = pair.center;
  const lineIds = new Set(hexLine(sourceCell, center).slice(1, -1).map((cell) => keyOf(cell.q, cell.r)));
  const splashCells = neighbors(center)
    .map((point) => game.state.cells[keyOf(point.q, point.r)])
    .filter((cell) => cell?.revealed && !TERRAIN[cell.terrain]?.impassable
      && cell.id !== sourceCell.id && !lineIds.has(cell.id));
  relocate(game, pyrotechnician, sourceCell);
  relocate(game, fighter, center);
  relocate(game, tank, splashCells[0]);
  relocate(game, cleric, splashCells[1]);
  game.activate(pyrotechnician.id);
  game.useSkill(pyrotechnician.id, "fireBlast", { targetCellId: center.id });
  assert.equal(pyrotechnician.state, "alive", "Fire Blast can be centered away from its caster");
  assert.equal(fighter.state, "wounded", "unit on the chosen Fire Blast hex is affected");
  assert.equal(tank.state, "wounded", "enemy inside Radius 1 is affected");
  assert.equal(cleric.state, "wounded", "Fire Blast Radius 1 applies friendly fire");
}

{
  const game = gameFor(players(2, { 0: ["tank"], 1: ["guardian"] }));
  const tank = Object.values(game.state.units).find((unit) => unit.type === "tank");
  const guardian = Object.values(game.state.units).find((unit) => unit.type === "guardian");
  const targetCell = adjacentEmpty(game, tank.cellId);
  relocate(game, guardian, targetCell);
  game.activate(tank.id);
  game.useSkill(tank.id, "meatGrinder");
  assert.equal(tank.state, "alive", "Meat Grinder excludes its Tank origin");
  assert.equal(guardian.state, "wounded", "Meat Grinder resolves against an adjacent unit");
  assert.equal(game.state.phase, "chooseUnit", "Meat Grinder completes without a target or destination declaration");
}

{
  const game = gameFor([
    { name: "Chthonids", faction: "chthonids", squad: ["gravekeeper"] },
    { name: "Humans", faction: "humans", squad: ["fighter", "tank"] },
  ]);
  const gravekeeper = Object.values(game.state.units).find((unit) => unit.type === "gravekeeper");
  const fighter = Object.values(game.state.units).find((unit) => unit.type === "fighter");
  const tank = Object.values(game.state.units).find((unit) => unit.type === "tank");
  const revealed = Object.values(game.state.cells).filter((cell) =>
    cell.revealed && !TERRAIN[cell.terrain]?.impassable);
  const line = revealed.flatMap((source) => revealed.map((target) => ({ source, target })))
    .map(({ source, target }) => ({ source, target, points: hexLine(source, target) }))
    .find(({ target, points }) => {
      if (points.length !== 3) return false;
      const preceding = points.at(-2);
      const beyond = game.state.cells[keyOf(
        target.q + target.q - preceding.q,
        target.r + target.r - preceding.r,
      )];
      return beyond?.revealed && !TERRAIN[beyond.terrain]?.impassable;
    });
  const preceding = line.points.at(-2);
  const beyond = game.state.cells[keyOf(
    line.target.q + line.target.q - preceding.q,
    line.target.r + line.target.r - preceding.r,
  )];
  relocate(game, gravekeeper, line.source);
  relocate(game, fighter, line.target);
  relocate(game, tank, beyond);
  fighter.state = "wounded";
  game.activate(gravekeeper.id);
  assert.doesNotThrow(
    () => game.useSkill(gravekeeper.id, "corpseVenom", { targetId: fighter.id }),
    "Corpse Venom captures its piercing line before a Wounded primary is removed",
  );
  assert.equal(fighter.state, "dead", "Corpse Venom defeats its Wounded primary target");
  assert.equal(tank.state, "wounded", "Corpse Venom continues into the next hex after defeating its primary target");
}

{
  const game = gameFor([
    { name: "Fungoids", faction: "fungoids", squad: ["rottingOne"] },
    { name: "Humans", faction: "humans", squad: ["fighter"] },
    { name: "Chthonids", faction: "chthonids", squad: ["guardian"] },
  ]);
  const rottingOne = Object.values(game.state.units).find((unit) => unit.type === "rottingOne");
  const fighter = Object.values(game.state.units).find((unit) => unit.type === "fighter");
  const adjacent = adjacentEmpty(game, rottingOne.cellId);
  relocate(game, fighter, adjacent);

  game.activate(rottingOne.id);
  game.useSkill(rottingOne.id, "bonds");
  const bondsEffect = game.state.effects.find((effect) =>
    effect.sourceId === rottingOne.id && effect.type === "noMelee");
  assert.equal(bondsEffect?.aura, true, "Bonds creates a field effect instead of snapshotting current units");
  assert.equal(bondsEffect?.radius, 2);
  assert.ok(game.cellEffects(adjacent.id, fighter.id).auras.some((effect) => effect.type === "noMelee"),
    "Bonds aura is visible on every affected cell");
  game.activate(rottingOne.id, { immediate: true, reason: "duration regression" });
  assert.ok(game.state.effects.some((effect) => effect.id === bondsEffect.id),
    "another source-unit Activation in the same Player Turn does not expire Bonds");
  game.endActivation("duration regression complete");

  game.endPlayerTurn();
  game.activate(fighter.id);
  assert.throws(
    () => game.useSkill(fighter.id, "lunge", { targetId: rottingOne.id }),
    (error) => error instanceof RuleError && error.code === "NO_MELEE",
    "a unit currently inside Bonds cannot use Melee",
  );
  game.endActivation("blocked by Bonds");
  game.endPlayerTurn();
  assert.ok(game.cellEffects(adjacent.id, fighter.id).auras.some((effect) => effect.type === "noMelee"),
    "Bonds persists into a third player's turn and through preceding Savage Steps");
  game.endPlayerTurn();
  assert.ok(!game.state.effects.some((effect) => effect.id === bondsEffect.id),
    "Bonds expires at the start of its creating player's next Player Turn");
  assert.ok(!game.cellEffects(adjacent.id, fighter.id).auras.some((effect) => effect.type === "noMelee"),
    "Bonds is gone before any unit acts in that next Player Turn");
}

{
  const game = gameFor([
    { name: "Chthonids", faction: "chthonids", squad: ["legion", "deathleaper", "dualFaced"] },
    { name: "Humans", faction: "humans", squad: ["fighter"] },
  ]);
  const legion = Object.values(game.state.units).find((unit) => unit.type === "legion");
  const deathleaper = Object.values(game.state.units).find((unit) => unit.type === "deathleaper");
  const dualFaced = Object.values(game.state.units).find((unit) => unit.type === "dualFaced");
  relocate(game, deathleaper, adjacentEmpty(game, legion.cellId));
  relocate(game, dualFaced, adjacentEmpty(game, legion.cellId));
  const deathleaperCell = deathleaper.cellId;
  const dualFacedCell = dualFaced.cellId;
  game.activate(legion.id);
  assert.equal(game.skillRangeInfo(legion.id, "castling").effective, 3,
    "Castling exposes its printed target radius to generic target validation");
  game.useSkill(legion.id, "castling", { targetIds: [deathleaper.id, dualFaced.id] });
  assert.equal(deathleaper.cellId, dualFacedCell, "Castling swaps the first declared unit directly");
  assert.equal(dualFaced.cellId, deathleaperCell, "Castling swaps the second declared unit directly");
}

{
  const game = gameFor(players(2, { 0: ["pyrotechnician"], 1: ["guardian"] }));
  const pyrotechnician = Object.values(game.state.units).find((unit) => unit.type === "pyrotechnician");
  const farCell = Object.values(game.state.cells).find((cell) =>
    cell.revealed && axialDistance(game.state.cells[pyrotechnician.cellId], cell) > 3);
  game.activate(pyrotechnician.id);
  const inspection = game.inspectSkillTargetCell(pyrotechnician.id, "fireBlast", farCell.id);
  assert.equal(game.skillRangeInfo(pyrotechnician.id, "fireBlast").effective, 3,
    "Fire Blast has effective Range 3 without an explicit bonus");
  assert.equal(inspection.legal, false, "Fire Blast cannot even select a target hex beyond Range 3");
  assert.equal(inspection.code, "RANGE");
  assert.throws(
    () => game.useSkill(pyrotechnician.id, "fireBlast", { targetCellId: farCell.id }),
    (error) => error instanceof RuleError && error.code === "RANGE",
    "Radius does not bypass Fire Blast's printed Range 3",
  );
}

{
  const game = gameFor(players(2, { 0: ["sniper"], 1: ["guardian"] }));
  const sniper = Object.values(game.state.units).find((unit) => unit.type === "sniper");
  const sourceCell = game.state.cells[sniper.cellId];
  const emptyTarget = Object.values(game.state.cells).find((cell) =>
    cell.revealed && !cell.occupantId && axialDistance(sourceCell, cell) >= 3
    && axialDistance(sourceCell, cell) <= 4);
  game.activate(sniper.id);
  game.useSkill(sniper.id, "rifle", { targetCellId: emptyTarget.id });
  assert.equal(game.state.lastRoll.skillName, UNITS.sniper.skills.find((skill) => skill.id === "rifle").name);
  assert.equal(game.state.phase, "chooseUnit", "ordinary Ranged skill may legally resolve against an empty hex");
}

{
  const game = gameFor(players(2, { 0: ["sniper"], 1: ["guardian"] }));
  const sniper = Object.values(game.state.units).find((unit) => unit.type === "sniper");
  const guardian = Object.values(game.state.units).find((unit) => unit.type === "guardian");
  const source = game.state.cells[sniper.cellId];
  const target = Object.values(game.state.cells).find((cell) => {
    if (!cell.revealed || axialDistance(source, cell) !== 3) return false;
    return hexLine(source, cell).slice(1, -1)
      .every((point) => game.state.cells[keyOf(point.q, point.r)]?.revealed);
  });
  const blockingPoint = hexLine(source, target)[1];
  const blockingCell = game.state.cells[keyOf(blockingPoint.q, blockingPoint.r)];
  relocate(game, guardian, blockingCell);
  game.activate(sniper.id);
  assert.equal(
    game.inspectSkillTargetCell(sniper.id, "rifle", target.id).legal,
    true,
    "Units between source and target do not block Line of Sight",
  );
  blockingCell.terrain = "mountain";
  const mountainInspection = game.inspectSkillTargetCell(sniper.id, "rifle", target.id);
  assert.equal(mountainInspection.legal, false, "Mountain still blocks Line of Sight");
  assert.equal(mountainInspection.code, "LINE_OF_SIGHT");
}

{
  const game = gameFor(players(2, { 0: ["ballistician"], 1: ["guardian"] }));
  const ballistician = Object.values(game.state.units).find((unit) => unit.type === "ballistician");
  const emptyTarget = Object.values(game.state.cells).find((cell) =>
    cell.revealed && !cell.occupantId && axialDistance(game.state.cells[ballistician.cellId], cell) <= 2);
  game.activate(ballistician.id);
  assert.throws(
    () => game.useSkill(ballistician.id, "ballista", { targetCellId: emptyTarget.id }),
    (error) => error instanceof RuleError && error.code === "TARGET_REQUIRED",
    "Ballista retains its explicit primary-unit requirement",
  );
}

{
  const scenario = createTestScenario(2, { mapSeed: 7 });
  const game = new HexabbysEngine({
    players: [
      { name: "Fungoids", faction: "fungoids", squad: ["webWeaver"] },
      { name: "Humans", faction: "humans", squad: ["fighter"] },
    ],
    scenario,
    roller: alwaysSix,
    seed: 7,
  });
  const placement = Object.values(game.state.cells).map((from) => {
    if (TERRAIN[from.terrain]?.impassable) return null;
    const adjacent = neighbors(from)
      .map((point) => game.state.cells[keyOf(point.q, point.r)])
      .filter((cell) => cell && !TERRAIN[cell.terrain]?.impassable);
    const acrossTile = adjacent.find((cell) => cell.tileId !== from.tileId);
    const controllerCell = adjacent.find((cell) => cell.id !== acrossTile?.id);
    return acrossTile && controllerCell ? { from, acrossTile, controllerCell } : null;
  }).find(Boolean);
  const webWeaver = game.testAddUnit({
    type: "webWeaver", ownerId: "p1", cellId: placement.controllerCell.id,
  });
  const shadow = game.testAddUnit({
    type: "shadow", ownerId: "p1", cellId: placement.from.id,
  });
  const controlledShadow = game.state.units[shadow.id];
  controlledShadow.controllerId = null;
  controlledShadow.revealingPlayerId = "p1";
  controlledShadow.spawnTileId = placement.from.tileId;

  game.activate(webWeaver.id);
  game.useSkill(webWeaver.id, "parasites", { targetIds: [shadow.id] });
  assert.equal(controlledShadow.controllerId, "p1", "Parasites gives persistent player control of a Savage");
  assert.equal(controlledShadow.cannotActRound, game.state.round, "newly controlled Savage waits for a later round");
  const tether = game.controlRangeInfo(shadow.id)[0];
  assert.equal(tether.range, 4);
  assert.equal(tether.wouldBreak, false);
  assert.ok(game.unitStatus(shadow.id).statuses.some((status) =>
    status.type === "control" && status.description.includes("current distance")),
  "controlled Savage card exposes the live persistent-control tether");
  const controlledInspection = game.unitStatus(shadow.id);
  assert.ok(controlledInspection.relationships.some((relationship) =>
    relationship.type === "controller" && relationship.controllerId === "p1"),
  "controlled Savage card separately states current Activation authority");
  assert.ok(controlledInspection.markers.some((marker) =>
    marker.code === "P1" && marker.playerId === "p1"),
  "controlled Savage token identifies the controlling player");
  const controlledCell = controlledShadow.cellId;
  game.endPlayerTurn();
  assert.equal(controlledShadow.cellId, controlledCell,
    "persistently controlled Savage does not move or act in the Savage Step");

  game.endPlayerTurn();
  assert.equal(game.state.round, 2);
  game.activate(shadow.id);
  assert.ok(game.movementOptions(shadow.id).legalNext.includes(placement.acrossTile.id),
    "persistently controlled Savage may leave its original Map Tile");
  game.move(shadow.id, placement.acrossTile.id, {
    route: [placement.from.id, placement.acrossTile.id],
  });
  game.endActivation("test complete");

  game.testAddTrophy(shadow.id, "guardian");
  game.activate(webWeaver.id);
  const controlEffect = game.state.effects.find((effect) =>
    effect.type === "control" && effect.targetId === shadow.id);
  game.cancelCreatedEffect(webWeaver.id, controlEffect.id);
  assert.equal(controlledShadow.controllerId, null, "Savage becomes uncontrolled when Parasites ends");
  assert.equal(controlledShadow.spawnTileId, placement.acrossTile.tileId,
    "released Savage is retethered to the Map Tile where control ended");
  assert.equal(controlledShadow.trophies.length, 0, "released Savage discards trophies carried while controlled");
  assert.ok(game.state.releasedSavages.includes(shadow.id),
    "released Savage is scheduled for its end-of-round uncontrolled activation");
}

{
  const scenario = createTestScenario(2, { mapSeed: 9 });
  assert.equal(scenario.mode, "testSandbox");
  assert.ok(scenario.cells.every((cell) => cell.revealed), "Test Lab starts with every hex revealed");
  assert.ok(scenario.tiles.every((tile) => !tile.faceDown), "Test Lab starts with every tile face-up");
  const game = new HexabbysEngine({
    players: players(2),
    scenario,
    seed: 9,
  });
  assert.equal(game.state.phase, "chooseUnit", "Test Lab skips deployment");
  assert.equal(Object.keys(game.state.units).length, 0, "Test Lab starts as an empty scenario");

  const firstCell = Object.values(game.state.cells).find((cell) => !TERRAIN[cell.terrain]?.impassable);
  const secondCell = neighbors(firstCell)
    .map((point) => game.state.cells[keyOf(point.q, point.r)])
    .find((cell) => cell && !TERRAIN[cell.terrain]?.impassable);
  const fighter = game.testAddUnit({ type: "fighter", ownerId: "p1", cellId: firstCell.id });
  const guardian = game.testAddUnit({ type: "guardian", ownerId: "p2", cellId: secondCell.id });
  assert.equal(game.state.units[fighter.id].ownerId, "p1", "any canonical unit can be added to a side");
  assert.equal(game.state.units[guardian.id].ownerId, "p2");

  const trophyType = Object.values(UNITS).find((card) => card.trophies.length)?.id;
  game.testAddTrophy(fighter.id, trophyType);
  assert.equal(game.trophyOptions(fighter.id).length, 1, "printed trophies can be attached");
  game.testRemoveTrophy(fighter.id, 0);
  assert.equal(game.trophyOptions(fighter.id).length, 0, "attached trophies can be removed");

  game.testSetUnitState(fighter.id, "wounded");
  game.testSetSkipMarkers(fighter.id, 3);
  assert.equal(game.state.units[fighter.id].state, "wounded");
  assert.equal(game.state.units[fighter.id].skipMarkers, 3);
  game.testSetUnitState(fighter.id, "alive");
  game.testSetSkipMarkers(fighter.id, 0);

  const emptyTile = Object.values(game.state.tiles).find((tile) =>
    tile.cellIds.every((id) => !game.state.cells[id].occupantId));
  game.testSetTileRevealed(emptyTile.id, false);
  assert.ok(emptyTile.cellIds.every((id) => !game.state.cells[id].revealed), "an empty tile can be hidden");
  game.testSetTileRevealed(emptyTile.id, true);
  assert.ok(emptyTile.cellIds.every((id) => game.state.cells[id].revealed), "a hidden tile can be shown");

  game.testSetPlayerFaction("p1", "chthonids");
  assert.equal(game.state.players[0].faction, "chthonids", "a side's faction ability can be changed");
  game.testAssignUnit(fighter.id, "p2");
  assert.equal(game.state.units[fighter.id].controllerId, "p2", "unit ownership and control can be reassigned");
  game.testAssignUnit(fighter.id, "p1");
  game.testSetPlayerFaction("p1", "humans");
  game.testResetTurn("p1");
  game.testSetNextRoll(1);
  game.activate(fighter.id);
  game.useSkill(fighter.id, "lunge", { targetId: guardian.id });
  assert.equal(game.state.lastRoll.natural, 1, "queued Test Lab d6 is consumed by the next roll");
  assert.equal(game.state.testNextRoll, null);

  const restored = HexabbysEngine.fromSavedGame(game.exportGame());
  assert.equal(restored.state.scenario.mode, "testSandbox", "Test Lab state survives save and restore");
}

{
  const standard = gameFor(players(2));
  assert.throws(
    () => standard.testSetNextRoll(6),
    (error) => error instanceof RuleError && error.code === "TEST_MODE",
    "sandbox commands cannot mutate a Standard game",
  );
}

{
  const game = gameFor(players(2));
  const fighter = game.legalPrimaryUnits()[0];
  const gameId = game.state.game.id;
  game.recordAudit("ui.unit.select", { unitId: fighter.id }, "Regression selection.");
  game.activate(fighter.id);
  const audit = game.getAuditLog();
  assert.ok(audit.some((entry) =>
    entry.event === "ui.unit.select" && entry.data.unitId === fighter.id),
  "explicit UI selections are retained in the game audit");
  assert.ok(audit.some((entry) =>
    entry.event === "resolution.activation" && entry.message.includes("begins")),
  "resolved activations are mirrored into the game audit");
  assert.ok(audit.every((entry) =>
    entry.gameId === gameId && !Number.isNaN(Date.parse(entry.timestamp))),
  "every audit record carries the game identity and an ISO timestamp");
  const restored = HexabbysEngine.fromSavedGame(game.exportGame());
  assert.equal(restored.state.game.id, gameId, "save and reload preserves the separate game identity");
  assert.deepEqual(restored.getAuditLog(), audit, "save and reload preserves the full chronological audit");
}

console.log("Hexabbys engine tests passed.");

import {
  CANONICAL_TOTEMS, CATEGORY, EVENTS, FACTIONS, SAVAGE_DECK, TERRAIN, TROPHY_SUBSTANCES, UNITS, activeSkills, getSkill,
} from "./catalog.js";
import {
  axialDistance, cellsInRadius, hexLine, keyOf, neighbors, shortestPath, validateRoute,
} from "./geometry.js";
import { RuleError } from "./core/rule-error.js";
import { normalisePlayers } from "./core/players.js";
import { resolveDiceRoll } from "./dice/dice-resolver.js";
import { RandomDice } from "./dice/dice-random-resolver.js";
import { SeededDice, clampDie } from "./dice/seeded-dice.js";
import { translate } from "./i18n/index.js";
import { resolveConfiguredSkill } from "./resolvers/index.js";
import { inspectCell, inspectMovementStep, inspectUnit } from "./systems/inspection.js";
import { drawSavageType, resolveExploration, revealTile } from "./systems/exploration.js";
import { continueSavageQueue, resolveSavageStep, runSavageActivation } from "./systems/savage-turn.js";
import { runEasyDaiPlayerTurn } from "./systems/dai-player-turn.js";
import { runNormalDaiPlayerTurn } from "./systems/dai-player-normal-turn.js";
import {
  applyStatus, control, createEffect, damage, endEffectsFromSource, expireEffects,
  hasPassive, hasStatus, kill, mirrorLinkedState, removeEffect,
  removeUnit, resolveRadius, revive, statusSourceController,
} from "./systems/combat-effects.js";
import {
  SAVAGE_CONTROL_CONFIG,
  normalizeSavageControlMode,
} from "../dai/savage-control.js";
import { chooseDeterministicSavageAction } from "../dai/dai-savage-base.js";
import {
  PLAYER_CONTROL_MODES,
  isDaiPlayerControlMode,
  normalizePlayerControlMode,
} from "../dai/player-control.js";

export { RuleError } from "./core/rule-error.js";

const clone = (value) => structuredClone(value);
const nowIso = () => new Date().toISOString();
const newGameId = () => globalThis.crypto?.randomUUID?.()
  ?? `game-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
const effectKey = (value) => String(value ?? "").toLowerCase().replace(/[^a-z0-9]+/g, "");
const keyedEffect = (catalog, id) => Object.entries(catalog)
  .find(([key, value]) => effectKey(key) === effectKey(id) || effectKey(value.name) === effectKey(id))?.[1] ?? null;
const UNIT_TARGET_RESOLVERS = new Set([
  "ballista", "castling", "copySkills", "daze", "controlWounded", "mold", "parasitism",
  "prayer", "activateDrone", "controlSavages", "delegation", "hallucinations", "carrionEater",
  "pull", "charge", "piercingLine", "timeLord", "chainDeath",
]);
const SAVAGE_PENDING_STATE = Object.freeze({
  phase: "savage",
  type: "savageChoice",
});

export class HexabbysEngine {
  constructor({
    players,
    scenario,
    seed = 1,
    diceMode = "seeded",
    roller = null,
    eventResolvers = {},
    autoDeploy = true,
    savageControlMode = SAVAGE_CONTROL_CONFIG.defaultMode,
  } = {}) {
    if (!scenario?.cells || !scenario?.tiles) throw new RuleError("SCENARIO", translate("engine.error.scenario"));
    const normalPlayers = normalisePlayers(players);
    if (scenario.tiles.filter((tile) => tile.startPlayer !== undefined).length !== normalPlayers.length) {
      throw new RuleError("START_TILES", translate("engine.error.startTiles"));
    }
    if (scenario.tiles.filter((tile) => tile.startPlayer === undefined).length !== normalPlayers.length * 3) {
      throw new RuleError("MAP_TILES", translate("engine.error.mapTiles"));
    }

    this.listeners = new Set();
    this.dice = diceMode === "random" ? new RandomDice() : new SeededDice(seed);
    this.externalRoller = roller;
    this.eventResolvers = { ...eventResolvers };
    this.snapshots = new Map();
    this.state = {
      version: 1,
      game: {
        id: newGameId(),
        createdAt: nowIso(),
      },
      options: {
        savageControlMode: normalizeSavageControlMode(savageControlMode),
        diceMode,
      },
      scenario: {
        id: scenario.id,
        name: scenario.name,
        disclaimer: scenario.disclaimer,
        mode: scenario.mode,
        verifiedPhysicalLayout: Boolean(scenario.verifiedPhysicalLayout),
      },
      players: normalPlayers,
      playerOrder: normalPlayers.map((player) => player.id),
      firstPlayerId: normalPlayers[0].id,
      currentPlayerIndex: 0,
      round: 1,
      phase: "setup",
      winner: null,
      draw: false,
      cells: Object.fromEntries(scenario.cells.map((cell) => [cell.id, { ...cell, occupantId: null, effects: [] }])),
      tiles: Object.fromEntries(scenario.tiles.map((tile) => [tile.id, { ...tile }])),
      centralCells: scenario.centralCells ?? [],
      units: {},
      effects: [],
      eventDeck: clone(scenario.events ?? EVENTS),
      eventDiscard: [],
      activeEvent: null,
      lastRoll: null,
      rollHistory: [],
      savageDeck: clone(scenario.savageDeck ?? SAVAGE_DECK),
      savageDiscard: [],
      activation: null,
      activationStack: [],
      activatedThisTurn: [],
      movedThisTurn: [],
      revealedThisTurn: [],
      lastExploration: [],
      spawnedSavagesThisTurn: [],
      releasedSavages: [],
      completedActivations: [],
      pending: [],
      savageQueue: [],
      log: [],
      auditLog: [],
      houseRulings: [],
      testNextRoll: null,
      sequence: 0,
      auditSequence: 0,
    };
    const testSandbox = scenario.mode === "testSandbox";
    if (!testSandbox) this.#createSquads();
    this.#validateFieldFairness();
    if (testSandbox) {
      this.state.phase = "turnStart";
      this.#log("test", translate("engine.log.testLabBegin"));
      this.beginTurn();
    } else if (autoDeploy) {
      this.#autoDeploy();
      this.state.phase = "turnStart";
      this.#log("game", translate("engine.log.roundBegin", { player: this.currentPlayer.name }), { scenario: scenario.id });
      this.beginTurn();
    } else {
      this.state.phase = "deployment";
      this.#log("setup", translate("engine.log.deployPrompt", { player: this.currentPlayer.name }));
    }
  }

  static fromSavedGame(saved, { roller = null, eventResolvers = {} } = {}) {
    if (!saved || saved.formatVersion !== 1 || !saved.state?.players || !saved.state?.cells || !saved.state?.tiles) {
      throw new RuleError("SAVE_FORMAT", translate("engine.error.saveFormat"));
    }
    const restoredState = clone(saved.state);
    const game = new HexabbysEngine({
      players: restoredState.players.map((player) => ({
        id: player.id,
        name: player.name,
        faction: player.faction,
        squad: player.squad,
        controlMode: player.controlMode,
      })),
      scenario: {
        id: restoredState.scenario.id,
        name: restoredState.scenario.name,
        disclaimer: restoredState.scenario.disclaimer,
        mode: restoredState.scenario.mode,
        verifiedPhysicalLayout: restoredState.scenario.verifiedPhysicalLayout,
        cells: Object.values(restoredState.cells),
        tiles: Object.values(restoredState.tiles),
        centralCells: restoredState.centralCells,
        events: restoredState.eventDeck,
        savageDeck: restoredState.savageDeck,
      },
      seed: Number(saved.diceState) || 1,
      diceMode: restoredState.options?.diceMode ?? "seeded",
      roller,
      eventResolvers,
      autoDeploy: true,
      savageControlMode: restoredState.options?.savageControlMode,
    });
    if (game.dice instanceof SeededDice) {
      game.dice.state = (Number(saved.diceState) || 1) >>> 0;
    }
    game.snapshots = new Map((saved.snapshots ?? []).map(([id, snapshot]) => [id, clone(snapshot)]));
    const legacyBondSources = new Set(restoredState.effects
      .filter((effect) => effect.type === "noMelee" && effect.duration === "oneTime"
        && !effect.aura && effect.sourceId)
      .map((effect) => effect.sourceId));
    for (const sourceId of legacyBondSources) {
      const legacy = restoredState.effects.filter((effect) =>
        effect.sourceId === sourceId && effect.type === "noMelee"
        && effect.duration === "oneTime" && !effect.aura);
      if (!legacy.length) continue;
      restoredState.effects = restoredState.effects.filter((effect) => !legacy.includes(effect));
      const aura = { ...legacy[0], aura: true, radius: 2, name: translate("skill.rottingOne.bonds.name") };
      delete aura.targetId;
      restoredState.effects.push(aura);
    }
    restoredState.options = {
      ...(restoredState.options ?? {}),
      savageControlMode: normalizeSavageControlMode(restoredState.options?.savageControlMode),
      diceMode: restoredState.options?.diceMode ?? "seeded",
    };
    restoredState.players = restoredState.players.map((player) => ({
      ...player,
      controlMode: normalizePlayerControlMode(player.controlMode),
    }));
    restoredState.game ??= {
      id: newGameId(),
      createdAt: saved.savedAt ?? nowIso(),
    };
    restoredState.auditLog ??= [];
    restoredState.auditSequence = Math.max(
      Number(restoredState.auditSequence) || 0,
      ...restoredState.auditLog.map((entry) => Number(entry.id) || 0),
    );
    restoredState.log = (restoredState.log ?? []).map((entry) => ({
      ...entry,
      timestamp: entry.timestamp ?? saved.savedAt ?? restoredState.game.createdAt,
    }));
    const staleSavageChoices = restoredState.phase !== SAVAGE_PENDING_STATE.phase
      ? restoredState.pending.filter((entry) => entry.type === SAVAGE_PENDING_STATE.type)
      : [];
    if (staleSavageChoices.length) {
      restoredState.pending = restoredState.pending.filter((entry) =>
        entry.type !== SAVAGE_PENDING_STATE.type);
      restoredState.savageQueue = [];
    }

    const controllerRepairs = [];
    for (const unit of Object.values(restoredState.units)) {
      unit.skipSources ??= [];
      unit.copiedSkills ??= [];
      const parasite = unit.hostOf ? restoredState.units[unit.hostOf] : null;
      const validParasitism = Boolean(
        parasite
        && parasite.state !== "dead"
        && parasite.embeddedIn === unit.id,
      );
      if (unit.hostOf && !validParasitism) unit.hostOf = null;
      const hasControlEffect = restoredState.effects.some((effect) =>
        effect.type === "control" && effect.targetId === unit.id);
      const foreignController = unit.controllerId !== unit.ownerId
        && !(unit.origin === "savage" && unit.controllerId === null);
      if (validParasitism && unit.controllerId !== parasite.ownerId) {
        controllerRepairs.push({
          unitId: unit.id,
          fromControllerId: unit.controllerId,
          toControllerId: parasite.ownerId,
          reason: "parasitism-provenance",
        });
        unit.controllerId = parasite.ownerId;
      } else if (foreignController && !validParasitism && !hasControlEffect) {
        const fallbackController = unit.origin === "savage" ? null : unit.ownerId;
        controllerRepairs.push({
          unitId: unit.id,
          fromControllerId: unit.controllerId,
          toControllerId: fallbackController,
          reason: "orphaned-control",
        });
        unit.controllerId = fallbackController;
      }
    }
    if (restoredState.activation) restoredState.activation.grants ??= [];
    game.state = restoredState;
    controllerRepairs.forEach((repair) => game.#log(
      "control",
      translate("engine.log.controlRepair", {
        unit: game.getCard(repair.unitId)?.name ?? repair.unitId,
        reason: repair.reason,
      }),
      { ...repair, active: repair.reason === "parasitism-provenance" },
    ));
    if (staleSavageChoices.length) {
      game.#log("repair", translate("engine.log.savagePendingRepair", {
        count: staleSavageChoices.length,
        phase: restoredState.phase,
      }), {
        discardedPendingIds: staleSavageChoices.map((entry) => entry.savageId),
        phase: restoredState.phase,
      });
    }
    return game;
  }

  exportGame() {
    return {
      formatVersion: 1,
      savedAt: new Date().toISOString(),
      diceState: this.dice instanceof SeededDice ? this.dice.state : null,
      snapshots: [...this.snapshots.entries()].map(([id, snapshot]) => [id, clone(snapshot)]),
      state: this.getView(),
    };
  }

  get currentPlayer() {
    return this.state.players[this.state.currentPlayerIndex];
  }

  subscribe(listener) {
    this.listeners.add(listener);
    listener(this.getView());
    return () => this.listeners.delete(listener);
  }

  getView() {
    return clone(this.state);
  }

  recordAudit(event, data = {}, message = "") {
    this.#audit(event, message, data);
    return clone(this.state.auditLog.at(-1));
  }

  getAuditLog() {
    return clone(this.state.auditLog);
  }

  getUnit(id) {
    return this.state.units[id] ?? null;
  }

  getCard(unitOrId) {
    const unit = typeof unitOrId === "string" ? this.getUnit(unitOrId) : unitOrId;
    return unit ? UNITS[unit.type] : null;
  }

  getCell(id) {
    return this.state.cells[id] ?? null;
  }

  distance(aCellId, bCellId) {
    const a = this.getCell(aCellId);
    const b = this.getCell(bCellId);
    if (!a || !b) return Infinity;
    return axialDistance(a, b);
  }

  skillRangeInfo(unitOrId, skillOrId) {
    const unit = typeof unitOrId === "string" ? this.getUnit(unitOrId) : unitOrId;
    if (!unit) return null;
    const skill = typeof skillOrId === "string" ? this.#effectiveSkill(unit, skillOrId) : skillOrId;
    if (!skill) return null;
    const printed = skill.range ?? CATEGORY[skill.category]?.range ?? 0;
    const activationBonus = skill.category === "ranged"
      ? this.state.activation?.rangedRangeBonus ?? 0
      : 0;
    const terrainBonus = skill.category === "ranged"
      ? TERRAIN[this.getCell(unit.cellId)?.terrain]?.rangedRange ?? 0
      : 0;
    return {
      printed,
      activationBonus,
      terrainBonus,
      effective: printed + activationBonus + terrainBonus,
    };
  }

  controlRangeInfo(unitId, cellId = null) {
    const unit = this.getUnit(unitId);
    if (!unit) return [];
    const destinationId = cellId ?? unit.cellId;
    return this.state.effects
      .filter((effect) => effect.type === "control" && effect.targetId === unit.id)
      .map((effect) => {
        const source = this.getUnit(effect.sourceId);
        const distance = source?.cellId && destinationId
          ? this.distance(source.cellId, destinationId)
          : Infinity;
        return {
          effectId: effect.id,
          effectName: effect.name ?? effect.type,
          sourceId: effect.sourceId,
          sourceName: source ? this.getCard(source).name : null,
          range: effect.range,
          distance,
          wouldBreak: !source?.cellId || !destinationId || distance > effect.range,
        };
      });
  }

  inspectSkillTargetCell(unitOrId, skillOrId, cellId) {
    const unit = typeof unitOrId === "string" ? this.getUnit(unitOrId) : unitOrId;
    if (!unit) return { legal: false, code: "UNIT", reason: translate("engine.error.unit") };
    const skill = typeof skillOrId === "string" ? this.#effectiveSkill(unit, skillOrId) : skillOrId;
    if (!skill) return { legal: false, code: "SKILL", reason: translate("engine.error.skill") };
    const range = this.skillRangeInfo(unit, skill);
    const distance = this.distance(unit.cellId, cellId);
    try {
      this.#validateTargets(unit, skill, [], { targetCellId: cellId });
      return { legal: true, code: null, reason: "", distance, range };
    } catch (error) {
      if (!(error instanceof RuleError)) throw error;
      return { legal: false, code: error.code, reason: error.message, distance, range };
    }
  }

  explorationPreview() {
    const tileIds = new Set();
    const adjacentUnitIds = [];
    for (const unit of Object.values(this.state.units)) {
      if (!unit?.cellId || unit.origin === "savage" || unit.controllerId !== this.currentPlayer.id) continue;
      let touchesHiddenTile = false;
      for (const coordinate of neighbors(this.getCell(unit.cellId))) {
        const cell = this.getCell(keyOf(coordinate.q, coordinate.r));
        if (cell && !cell.revealed && cell.tileType === "map") {
          tileIds.add(cell.tileId);
          touchesHiddenTile = true;
        }
      }
      if (touchesHiddenTile) adjacentUnitIds.push(unit.id);
    }
    return {
      adjacentUnitIds,
      tileIds: [...tileIds],
    };
  }

  trophyOptions(unitId) {
    const unit = this.getUnit(unitId);
    if (!unit) return [];
    return unit.trophies.map((trophy, trophyIndex) => ({
      trophyIndex,
      name: trophy.name,
      unitType: trophy.unitType,
      effects: clone(trophy.effects ?? this.getCard(trophy.unitType)?.trophies ?? []),
      usableNow: this.state.activation?.unitId === unit.id && !this.state.activation.usedTrophy,
    }));
  }

  #inspectionContext() {
    return {
      state: this.state,
      clone,
      getUnit: (id) => this.getUnit(id),
      getCard: (unitOrId) => this.getCard(unitOrId),
      getCell: (id) => this.getCell(id),
      hasStatus: (unit, status) => this.#hasStatus(unit, status),
      distance: (a, b) => this.distance(a, b),
      tileHasSwamper: (tileId) => this.#tileHasSwamper(tileId),
      trophyOptions: (unitId) => this.trophyOptions(unitId),
      movementOptions: (unitId, route) => this.movementOptions(unitId, route),
      controlRangeInfo: (unitId, cellId) => this.controlRangeInfo(unitId, cellId),
    };
  }

  cellEffects(cellId, perspectiveUnitId = null) {
    return inspectCell(this.#inspectionContext(), cellId, perspectiveUnitId);
  }

  unitStatus(unitId) {
    return inspectUnit(this.#inspectionContext(), unitId);
  }

  movementStepInspection(unitId, cellId, route = null) {
    return inspectMovementStep(this.#inspectionContext(), unitId, cellId, route);
  }

  beginTurn() {
    if (this.state.winner || this.state.draw) return;
    this.state.phase = "chooseUnit";
    this.state.activation = null;
    this.state.activatedThisTurn = [];
    this.state.movedThisTurn = [];
    this.state.revealedThisTurn = [];
    this.state.spawnedSavagesThisTurn = [];
    this.currentPlayer.factionUsedThisTurn = false;
    this.#expireEffects("playerTurnStart", this.currentPlayer.id);
    this.#log("turn", translate("engine.log.turnBegin", { player: this.currentPlayer.name }));
    this.#emit();
  }

  legalPrimaryUnits() {
    return Object.values(this.state.units).filter((unit) =>
      unit.controllerId === this.currentPlayer.id && unit.state === "alive" && unit.cellId &&
      unit.cannotActRound !== this.state.round && !this.state.activatedThisTurn.includes(unit.id));
  }

  legalDeploymentUnits() {
    if (this.state.phase !== "deployment") return [];
    return Object.values(this.state.units).filter((unit) =>
      unit.ownerId === this.currentPlayer.id && unit.origin === "core" && unit.state === "alive");
  }

  deployUnit(unitId, cellId) {
    this.#requirePhase(["deployment"]);
    const unit = this.#requireUnit(unitId);
    const cell = this.#requireCell(cellId);
    if (unit.ownerId !== this.currentPlayer.id || unit.origin !== "core") {
      throw new RuleError("DEPLOY_CONTROL", translate("engine.error.deployControl"));
    }
    if (cell.startPlayer !== this.state.currentPlayerIndex) {
      throw new RuleError("DEPLOY_TILE", translate("engine.error.deployTile"));
    }
    if (cell.occupantId && cell.occupantId !== unit.id) {
      throw new RuleError("OCCUPIED", translate("engine.error.deployOccupied"));
    }
    if (unit.cellId && this.getCell(unit.cellId)?.occupantId === unit.id) this.getCell(unit.cellId).occupantId = null;
    this.#occupy(unit, cellId);
    this.#log("setup", translate("engine.log.deployUnit", {
      player: this.currentPlayer.name, unit: this.getCard(unit).name, cell: cell.localLabel,
    }));
    this.#emit();
  }

  confirmDeployment() {
    this.#requirePhase(["deployment"]);
    const missing = this.legalDeploymentUnits().filter((unit) => !unit.cellId);
    if (missing.length) {
      throw new RuleError("DEPLOY_INCOMPLETE", translate("engine.error.deployIncomplete", { units: missing.map((unit) => this.getCard(unit).name).join(", ") }));
    }
    this.#log("setup", translate("engine.log.deployConfirm", { player: this.currentPlayer.name }));
    if (this.state.currentPlayerIndex < this.state.players.length - 1) {
      this.state.currentPlayerIndex += 1;
      this.#log("setup", translate("engine.log.deployNext", { player: this.currentPlayer.name }));
      this.#emit();
      return;
    }
    this.state.currentPlayerIndex = 0;
    this.state.phase = "turnStart";
    this.#log("game", translate("engine.log.roundBegin", { player: this.currentPlayer.name }), { scenario: this.state.scenario.id });
    this.beginTurn();
  }

  autoDeployCurrentPlayer() {
    this.#requirePhase(["deployment"]);
    const playerIndex = this.state.currentPlayerIndex;
    const cells = Object.values(this.state.cells)
      .filter((cell) => cell.startPlayer === playerIndex && !cell.occupantId)
      .sort((a, b) => (a.localLabel ?? "").localeCompare(b.localLabel ?? "", undefined, { numeric: true }));
    const missing = this.legalDeploymentUnits().filter((unit) => !unit.cellId);
    if (cells.length < missing.length) {
      throw new RuleError("DEPLOYMENT", translate("engine.error.deploymentCells", { player: this.currentPlayer.name }));
    }
    missing.forEach((unit, index) => this.deployUnit(unit.id, cells[index].id));
    this.confirmDeployment();
  }

  runCurrentDaiTurn() {
    const context = this.#daiPlayerContext();
    return runEasyDaiPlayerTurn(context) || runNormalDaiPlayerTurn(context);
  }

  activate(unitId, { immediate = false, reason = "primary" } = {}) {
    this.#requirePhase(["chooseUnit", "activation"]);
    const unit = this.#requireUnit(unitId);
    if (unit.controllerId !== this.currentPlayer.id && !immediate) throw new RuleError("CONTROL", translate("engine.error.control"));
    if (unit.state === "wounded" && this.#hasPassive(unit, "regenerateOnActivation")) {
      unit.state = "alive";
      this.#log("revive", translate("engine.log.regenerates", { unit: this.getCard(unit).name }));
    }
    if (unit.state !== "alive") throw new RuleError("STATE", translate("engine.error.aliveActivation"));
    if (!immediate && unit.cannotActRound === this.state.round) throw new RuleError("CONTROL_DELAY", translate("engine.error.controlDelay"));
    if (!immediate && this.state.activatedThisTurn.includes(unit.id)) {
      throw new RuleError("ACTIVATED", translate("engine.error.activated"));
    }
    if (this.state.activation && !immediate) throw new RuleError("ACTIVATION_ACTIVE", translate("engine.error.activationActive"));

    if (this.state.activation) this.state.activationStack.push(this.state.activation);
    const snapshot = {
      units: clone(this.state.units),
      effects: clone(this.state.effects),
    };
    const activation = {
      id: `a${++this.state.sequence}`,
      unitId,
      playerId: unit.controllerId,
      reason,
      immediate,
      moved: false,
      usedBuff: false,
      usedNonBuff: false,
      usedTrophy: false,
      movementSpent: 0,
      movementBonus: 0,
      rangedRangeBonus: 0,
      ignoreBind: false,
      extraSkill: false,
      grants: [],
      ended: false,
      snapshotId: null,
    };
    const snapshotId = activation.id;
    activation.snapshotId = snapshotId;
    this.snapshots.set(snapshotId, snapshot);
    this.state.activation = activation;
    this.state.phase = "activation";
    unit.activationsGranted = (unit.activationsGranted ?? 0) + 1;

    if (unit.skipMarkers > 0) {
      unit.skipMarkers -= 1;
      unit.skipSources ??= [];
      unit.skipSources.shift();
      this.#log("skip", translate("engine.log.skip", { unit: this.getCard(unit).name }));
      this.endActivation("skip marker");
      return;
    }
    this.#log("activation", translate("engine.log.activationBegin", {
      unit: this.getCard(unit).name,
      activation: translate(immediate ? "engine.log.immediateActivation" : "engine.log.normalActivation"),
    }));
    this.#emit();
  }

  move(unitId, destinationId, { jump = false, route = null } = {}) {
    const activation = this.#requireActivation(unitId);
    const unit = this.#requireUnit(unitId);
    const card = this.getCard(unit);
    if (activation.usedNonBuff) throw new RuleError("ACTION_USED", translate("engine.error.actionUsed"));
    if (activation.moved) throw new RuleError("MOVEMENT_USED", translate("engine.error.movementUsed"));
    const destination = this.#requireCell(destinationId);
    if (!destination.revealed) throw new RuleError("HIDDEN_DESTINATION", translate("engine.error.hiddenDestination"));
    this.#requireEmptyLegalDestination(destination);

    const isJumpOnly = card.id === "maliciousOne";
    const effectiveJump = jump || isJumpOnly;
    const allowance = this.#movementAllowance(unit);
    let usedRoute;
    let cost;
    if (effectiveJump) {
      cost = this.distance(unit.cellId, destinationId);
      if (cost > allowance) throw new RuleError("MOVEMENT_RANGE", translate("engine.error.jumpRange", { allowance }));
      usedRoute = [unit.cellId, destinationId];
    } else if (route) {
      if (route[0] !== unit.cellId || route.at(-1) !== destinationId || !validateRoute(route, (id) => this.getCell(id))) {
        throw new RuleError("ROUTE", translate("engine.error.routeContiguous"));
      }
      cost = this.#routeCost(route, unit);
      usedRoute = route;
    } else {
      const result = shortestPath({
        start: this.getCell(unit.cellId),
        goal: destination,
        cellAt: (id) => this.getCell(id),
        canEnter: (cell, isGoal) => this.#canTraverse(unit, cell, isGoal),
        movementCost: (cell) => TERRAIN[cell.terrain]?.moveCost ?? 1,
        maximum: allowance,
      });
      if (!result) throw new RuleError("NO_ROUTE", translate("engine.error.noRoute"));
      ({ path: usedRoute, cost } = result);
    }
    if (cost > allowance) throw new RuleError("MOVEMENT_COST", translate("engine.error.movementCost", { cost, allowance }));
    if (!effectiveJump) this.#resolveBind(unit, "movement");
    if (unit.state !== "alive") {
      this.endActivation("wounded by Bind");
      return;
    }
    this.#setUnitCell(unit, destinationId);
    activation.moved = true;
    activation.movementSpent = cost;
    activation.jump = effectiveJump;
    this.#trackMoved(unit);
    this.#log("move", translate("engine.log.move", {
      unit: card.name,
      verb: translate(effectiveJump ? "engine.log.jumps" : "engine.log.moves"),
      destination: destinationId,
      cost,
    }), { route: usedRoute });
    this.#emit();
  }

  useSkill(unitId, skillId, declaration = {}) {
    const activation = this.#requireActivation(unitId);
    const unit = this.#requireUnit(unitId);
    const skill = this.#effectiveSkill(unit, skillId);
    if (!skill || skill.category === "passive") throw new RuleError("SKILL", translate("engine.error.skill"));
    if (skill.category === "buff" && activation.usedBuff) throw new RuleError("BUFF_LIMIT", translate("engine.error.buffLimit"));
    if (skill.category !== "buff" && activation.usedNonBuff && !activation.extraSkill) {
      throw new RuleError("ACTION_USED", translate("engine.error.actionUsed"));
    }
    const consumesExtraSkill = skill.category !== "buff" && activation.usedNonBuff && activation.extraSkill;
    if (activation.moved && !skill.afterMovement && !["melee", "buff"].includes(skill.category)) {
      throw new RuleError("AFTER_MOVEMENT", translate("engine.error.afterMovement", { skill: skill.name }));
    }
    if (skill.id === "concussion" && !activation.jump) throw new RuleError("JUMP_REQUIRED", translate("engine.error.jumpRequired"));
    if (this.#hasStatus(unit, "noMelee") && skill.category === "melee") throw new RuleError("NO_MELEE", translate("engine.error.noMelee"));

    const targets = this.#declarationTargets(declaration);
    this.#validateTargets(unit, skill, targets, declaration);
    if (["ranged", "summoning"].includes(skill.category)) this.#resolveBind(unit, skill.category);
    if (unit.state !== "alive") {
      this.endActivation("wounded by Bind");
      return;
    }

    const resolvesWithPerTargetRolls = ["chainDeath", "radiusAttack", "explosion"].includes(skill.resolver);
    const requiresRoll = skill.success !== null && skill.category !== "passive" && !resolvesWithPerTargetRolls;
    this.state.activeRollGroupId = `action:${this.state.sequence + 1}:${unit.id}:${skill.id}`;
    let roll = null;
    if (requiresRoll) roll = this.#rollFor(unit, skill, targets[0], declaration.roll);
    const success = !requiresRoll || roll.final >= (skill.success ?? CATEGORY[skill.category]?.success ?? 4);
    const resultText = requiresRoll
      ? `${roll.natural}${roll.modifier ? ` ${roll.modifier > 0 ? "+" : ""}${roll.modifier}` : ""} = ${roll.final}, ${translate(success ? "engine.log.success" : "engine.log.failure")}`
      : translate("engine.log.automatic");
    this.#log("skill", translate("engine.log.skill", {
      unit: this.getCard(unit).name, skill: skill.name, result: resultText,
    }));

    if (success) {
      try {
        this.#resolveSkill(unit, skill, declaration, roll);
      } finally {
        this.state.activeRollGroupId = null;
      }
    } else this.state.activeRollGroupId = null;
    const nestedActivationStarted = this.state.activation !== activation;
    if (skill.category === "buff") {
      activation.usedBuff = true;
      if (success) {
        if (skill.movementBonus) activation.movementBonus += skill.movementBonus;
        if (skill.rangedRangeBonus) activation.rangedRangeBonus += skill.rangedRangeBonus;
        if (skill.movementBonus || skill.rangedRangeBonus) {
          activation.grants.push({
            name: skill.name,
            kind: "skill",
            movementBonus: skill.movementBonus ?? 0,
            rangedRangeBonus: skill.rangedRangeBonus ?? 0,
          });
        }
      } else {
        this.endActivation("failed Buff");
        return;
      }
    } else {
      activation.usedNonBuff = true;
      if (consumesExtraSkill) activation.extraSkill = false;
    }
    if (skill.suicide && unit.state !== "dead") this.#kill(unit, null, `${skill.name} Suicide`);
    if (nestedActivationStarted) {
      if (skill.category !== "buff" && !activation.extraSkill) activation.endsAfterNested = skill.name;
      this.#emit();
      return;
    }
    if (unit.state !== "alive" || (skill.category !== "buff" && !activation.extraSkill)) {
      this.endActivation(skill.name);
    } else {
      this.#emit();
    }
  }

  finishAdjacent(actorId, targetId) {
    this.#requireActivation(actorId);
    const actor = this.#requireUnit(actorId);
    const target = this.#requireUnit(targetId);
    if (this.distance(actor.cellId, target.cellId) !== 1) throw new RuleError("ADJACENCY", translate("engine.error.adjacent"));
    if (actor.controllerId === target.controllerId) throw new RuleError("ENEMY", translate("engine.error.enemy"));
    const vulnerable = target.state === "wounded" || this.#hasPassive(target, "fastDeath") ||
      (target.state === "alive" && target.faction === "fungoids" && target.origin === "core");
    if (!vulnerable) throw new RuleError("FINISH_TARGET", translate("engine.error.finishTarget"));
    if (target.state === "alive" && target.faction === "fungoids" && target.origin === "core" && !this.#hasPassive(target, "fastDeath")) {
      this.#damage(target, actor, "Organic Vulnerability");
    } else {
      this.#kill(target, actor, "adjacent finish");
    }
    this.state.activation.usedNonBuff = true;
    this.endActivation("adjacent action");
  }

  useFactionAbility(ability, declaration = {}) {
    this.#requirePhase(["chooseUnit"]);
    const player = this.currentPlayer;
    if (player.factionUsedThisTurn) throw new RuleError("FACTION_LIMIT", translate("engine.error.factionLimit"));
    if (FACTIONS[player.faction].ability !== ability) throw new RuleError("FACTION_ABILITY", translate("engine.error.factionAbility"));
    if (ability === "teleportation") {
      const unit = this.#requireUnit(declaration.unitId);
      if (unit.controllerId !== player.id || unit.faction !== "chthonids" || unit.origin !== "core") throw new RuleError("TARGET", translate("engine.error.chthonidTarget"));
      const destination = this.#requireCell(declaration.destinationId);
      if (this.distance(unit.cellId, destination.id) > 3) throw new RuleError("RANGE", translate("engine.error.teleportRange"));
      this.#requireEmptyLegalDestination(destination);
      const roll = this.#rollFor(unit, { name: "Teleportation", category: "distortion", success: 3 }, null, declaration.roll);
      player.factionUsedThisTurn = true;
      if (roll.final >= 3) {
        this.#setUnitCell(unit, destination.id);
        this.#trackMoved(unit);
        this.#log("faction", translate("engine.log.teleportSuccess", {
          player: player.name, unit: this.getCard(unit).name, destination: destination.id,
        }));
      } else this.#log("faction", translate("engine.log.teleportFailure", { player: player.name }));
    } else if (ability === "tacticalRelocation") {
      const source = this.#requireUnit(declaration.sourceId);
      const target = this.#requireUnit(declaration.targetId);
      if (source.id === target.id || source.controllerId !== player.id || target.controllerId !== player.id ||
          source.faction !== "humans" || target.faction !== "humans" || source.state !== "alive" || target.state !== "alive") {
        throw new RuleError("TARGET", translate("engine.error.humanTargets"));
      }
      if (this.state.activatedThisTurn.includes(source.id)) {
        throw new RuleError("SOURCE_ACTIVATED", translate("engine.error.relocationSource"));
      }
      if (!this.state.activatedThisTurn.includes(target.id)) {
        throw new RuleError("TARGET_NOT_ACTIVATED", translate("engine.error.relocationTarget"));
      }
      if (this.distance(source.cellId, target.cellId) > 3) throw new RuleError("RANGE", translate("engine.error.relocationRange"));
      const roll = this.#rollFor(source, { name: "Tactical Relocation", category: "distortion", success: 3 }, target, declaration.roll);
      player.factionUsedThisTurn = true;
      if (!this.state.activatedThisTurn.includes(source.id)) this.state.activatedThisTurn.push(source.id);
      if (roll.final >= 3) this.activate(target.id, { immediate: true, reason: "Tactical Relocation" });
      else {
        this.#log("faction", translate("engine.log.relocationFailure"));
        this.state.phase = "chooseUnit";
        this.#emit();
      }
      return;
    } else if (ability === "sporeRebirth") {
      if (player.sporeRebirthUsedRound === this.state.round) throw new RuleError("ROUND_LIMIT", translate("engine.error.rebirthRound"));
      const target = this.#requireUnit(declaration.targetId);
      const replacementType = declaration.replacementType;
      if (target.ownerId !== player.id || target.faction !== "fungoids" || target.origin !== "core" || target.state !== "wounded") {
        throw new RuleError("TARGET", translate("engine.error.rebirthTarget"));
      }
      if (!FACTIONS.fungoids.core.includes(replacementType) || Object.values(this.state.units).some((unit) =>
        unit.ownerId === player.id && unit.type === replacementType && unit.state !== "dead" && unit.id !== target.id)) {
        throw new RuleError("REPLACEMENT", translate("engine.error.rebirthReplacement"));
      }
      player.sporeRebirthUsedRound = this.state.round;
      player.factionUsedThisTurn = true;
      const roll = this.#rollFor(target, { name: "Spore Rebirth", category: "distortion", success: 3 }, null, declaration.roll);
      if (roll.final < 3) {
        this.#log("faction", translate("engine.log.rebirthFailure"));
        this.state.phase = "chooseUnit";
        this.#emit();
        return;
      }
      const cellId = target.cellId;
      this.#removeUnit(target, false);
      const replacement = this.#createUnit(replacementType, player.id, cellId);
      this.state.activatedThisTurn.push(replacement.id);
      this.#log("faction", translate("engine.log.rebirthSuccess", {
        oldUnit: this.getCard(target).name, newUnit: this.getCard(replacement).name,
      }));
      this.activate(replacement.id, { immediate: true, reason: "Spore Rebirth" });
      return;
    }
    this.#emit();
  }

  useTrophy(unitId, trophyIndex, mode = "substance", declaration = {}) {
    const activation = this.#requireActivation(unitId);
    const unit = this.#requireUnit(unitId);
    if (activation.usedTrophy) throw new RuleError("TROPHY_LIMIT", translate("engine.error.trophyLimit"));
    const trophy = unit.trophies[trophyIndex];
    if (!trophy) throw new RuleError("TROPHY", translate("engine.error.trophy"));
    const printedCard = UNITS[trophy.unitType];
    const printedEffect = printedCard?.trophies?.find((entry) => entry.type === mode);
    if (!printedEffect) throw new RuleError("TROPHY_PRINT", translate("engine.error.trophyPrint", { trophy: trophy.name, mode }));
    const substance = mode === "substance" ? keyedEffect(TROPHY_SUBSTANCES, printedEffect.id) : null;
    const totem = mode === "totem" ? keyedEffect(CANONICAL_TOTEMS, printedEffect.id) : null;
    if (mode === "substance" && !substance) throw new RuleError("SUBSTANCE", translate("engine.error.substance"));
    if (mode === "totem" && !totem) throw new RuleError("TOTEM_DATA", translate("engine.error.totemData"));
    if (!["substance", "totem"].includes(mode)) throw new RuleError("TROPHY_MODE", translate("engine.error.trophyMode"));
    if (totem) {
      const targets = this.#declarationTargets(declaration);
      this.#validateTargets(unit, totem, targets, declaration);
    }
    if (substance?.resolver === "reviveAdjacent") {
      const target = this.#requireUnit(declaration.targetId);
      if (target.state !== "wounded" || this.distance(unit.cellId, target.cellId) !== 1) {
        throw new RuleError("TARGET", translate("engine.error.liqueurTarget"));
      }
    }
    this.#removeSharedTrophy(unit, trophyIndex);
    activation.usedTrophy = true;
    const trophyProvenance = {
      kind: "trophy",
      trophyName: trophy.name,
      trophyUnitType: trophy.unitType,
      effectName: substance?.name ?? totem?.name ?? printedEffect.name,
      holderId: unit.id,
    };
    if (substance) {
      if (substance.nextRoll) unit.effects.push(this.#effect(unit.id, "nextRoll", {
        modifier: substance.nextRoll,
        duration: "nextRoll",
        name: substance.name,
        provenance: trophyProvenance,
      }));
      if (substance.movementBonus) activation.movementBonus += substance.movementBonus;
      if (substance.ignoreBind) activation.ignoreBind = true;
      if (substance.fireflyExtraSkill && unit.type === "firefly") activation.extraSkill = true;
      if (substance.reroll) unit.effects.push(this.#effect(unit.id, "reroll", {
        duration: "activation",
        name: substance.name,
        provenance: trophyProvenance,
      }));
      activation.grants.push({
        name: substance.name,
        kind: "trophy",
        trophyName: trophy.name,
        movementBonus: substance.movementBonus ?? 0,
        ignoreBind: Boolean(substance.ignoreBind),
        extraSkill: Boolean(substance.fireflyExtraSkill && unit.type === "firefly"),
        nextRoll: substance.nextRoll ?? 0,
        reroll: Boolean(substance.reroll),
      });
      if (substance.resolver === "reviveAdjacent") {
        const target = this.#requireUnit(declaration.targetId);
        this.#revive(target, true, {
          sourceId: unit.id,
          name: substance.name,
          provenance: trophyProvenance,
        });
      }
    } else {
      const targets = this.#declarationTargets(declaration);
      const resolvedTotem = { ...totem, provenance: trophyProvenance };
      const roll = resolvedTotem.success
        ? this.#rollFor(unit, resolvedTotem, targets[0], declaration.roll)
        : null;
      if (!roll || roll.final >= resolvedTotem.success) {
        this.#resolveSkill(unit, resolvedTotem, declaration, roll);
      }
    }
    this.#log("trophy", translate("engine.log.trophyUse", {
      unit: this.getCard(unit).name, effect: substance?.name ?? totem.name, trophy: trophy.name,
    }));
    this.#emit();
  }

  transferTrophy(fromId, toId, trophyIndex) {
    const from = this.#requireUnit(fromId);
    const to = this.#requireUnit(toId);
    this.#requireActivation(fromId);
    const eligibleRecipient = to.origin === "core"
      || (to.origin === "savage" && to.controllerId !== null);
    if (this.distance(from.cellId, to.cellId) !== 1 || from.controllerId !== to.controllerId || to.state !== "alive" ||
        !eligibleRecipient) throw new RuleError("TRANSFER", translate("engine.error.transfer"));
    const trophy = this.#removeSharedTrophy(from, trophyIndex);
    if (!trophy) throw new RuleError("TROPHY", translate("engine.error.trophy"));
    this.#giveSharedTrophy(to, trophy);
    this.#log("trophy", translate("engine.log.trophyTransfer", {
      from: this.getCard(from).name, trophy: trophy.name, to: this.getCard(to).name,
    }));
    this.#emit();
  }

  cancelCreatedEffect(unitId, effectId) {
    this.#requireActivation(unitId);
    const effect = this.state.effects.find((entry) => entry.id === effectId && entry.sourceId === unitId);
    if (!effect) throw new RuleError("EFFECT", translate("engine.error.effect"));
    this.#removeEffect(effect.id);
    this.state.activation.usedNonBuff = true;
    this.endActivation("cancel Persistent effect");
  }

  cancelCreatedUnit(unitId, createdUnitId) {
    this.#requireActivation(unitId);
    const created = this.#requireUnit(createdUnitId);
    if (created.createdBy !== unitId || created.state === "dead") {
      throw new RuleError("SUMMON", translate("engine.error.summon"));
    }
    this.#removeUnit(created, false);
    this.state.activation.usedNonBuff = true;
    this.#log("cancel", translate("engine.log.cancel", {
      unit: this.getCard(this.getUnit(unitId)).name, created: this.getCard(created).name,
    }));
    this.endActivation("cancel summon");
  }

  endActivation(reason = "pass") {
    const activation = this.state.activation;
    if (!activation) return;
    const unit = this.getUnit(activation.unitId);
    activation.ended = true;
    const before = this.snapshots.get(activation.snapshotId);
    const unitIds = new Set([...Object.keys(before?.units ?? {}), ...Object.keys(this.state.units)]);
    const affectedUnitIds = [...unitIds].filter((id) =>
      JSON.stringify(before?.units?.[id] ?? null) !== JSON.stringify(this.state.units[id] ?? null));
    const beforeEffects = new Map((before?.effects ?? []).map((effect) => [effect.id, effect]));
    const afterEffects = new Map(this.state.effects.map((effect) => [effect.id, effect]));
    const affectedEffectIds = [...new Set([...beforeEffects.keys(), ...afterEffects.keys()])].filter((id) =>
      JSON.stringify(beforeEffects.get(id) ?? null) !== JSON.stringify(afterEffects.get(id) ?? null));
    this.state.completedActivations.push({
      ...clone(activation),
      round: this.state.round,
      completedAt: this.state.sequence,
      affectedUnitIds,
      affectedEffectIds,
    });
    if (unit && this.getCard(unit)?.skills.some((entry) => entry.diesAfterImmediate) && activation.immediate && unit.state !== "dead") {
      this.#kill(unit, null, "Fast Death after Immediate Activation");
    }
    if (unit) unit.effects = unit.effects.filter((effect) => !["activation", "nextRoll"].includes(effect.duration));
    this.#log("activation", translate("engine.log.activationEnd", {
      unit: unit ? this.getCard(unit).name : translate("engine.log.unitFallback"), reason,
    }));
    if (this.state.activationStack.length) {
      this.state.activation = this.state.activationStack.pop();
      this.state.phase = "activation";
      if (this.state.activation.endsAfterNested) {
        const deferredReason = this.state.activation.endsAfterNested;
        this.state.activation.endsAfterNested = null;
        this.endActivation(deferredReason);
        return;
      }
    } else {
      if (!activation.immediate && unit && !this.state.activatedThisTurn.includes(unit.id)) {
        this.state.activatedThisTurn.push(unit.id);
      }
      this.state.activation = null;
      this.state.phase = "chooseUnit";
    }
    this.#emit();
  }

  endPlayerTurn() {
    if (this.state.activation) this.endActivation("declared complete");
    this.state.phase = "exploration";
    this.#resolveExploration();
    this.state.phase = "savage";
    this.#resolveSavageStep();
    if (this.state.pending.length) {
      this.#emit();
      return;
    }
    this.#finishPlayerTurn();
  }

  resolveSavageChoice(choiceIndex) {
    this.#requirePhase(["savage"]);
    const pending = this.state.pending[0];
    if (pending?.type !== "savageChoice") throw new RuleError("PENDING", translate("engine.error.pendingSavage"));
    const choice = pending.choices[choiceIndex];
    if (!choice) throw new RuleError("CHOICE", translate("engine.error.savageChoice"));
    this.#audit("savage.action.select", "", {
      savageId: pending.savageId,
      temporaryControllerId: pending.controllerId,
      choiceIndex,
      skillId: choice.skillId ?? null,
      targetId: choice.targetId ?? null,
      destinationId: choice.destinationId ?? null,
    });
    this.state.pending.shift();
    this.#runSavageActivation(this.#requireUnit(pending.savageId), choice);
    this.#continueSavageQueue();
    if (!this.state.pending.length) this.#finishPlayerTurn();
  }

  resolveDaiSavageChoice() {
    const pending = this.state.pending[0];
    if (pending?.type !== "savageChoice") {
      throw new RuleError("PENDING", translate("engine.error.pendingSavage"));
    }
    if (this.state.phase !== SAVAGE_PENDING_STATE.phase) {
      const staleChoices = this.state.pending.filter((entry) =>
        entry.type === SAVAGE_PENDING_STATE.type);
      this.state.pending = this.state.pending.filter((entry) =>
        entry.type !== SAVAGE_PENDING_STATE.type);
      this.state.savageQueue = [];
      this.#log("repair", translate("engine.log.savagePendingRepair", {
        count: staleChoices.length,
        phase: this.state.phase,
      }), {
        discardedPendingIds: staleChoices.map((entry) => entry.savageId),
        phase: this.state.phase,
      });
      this.#emit();
      return false;
    }
    const controller = this.state.players.find((player) => player.id === pending.controllerId);
    if (!isDaiPlayerControlMode(controller?.controlMode)) {
      throw new RuleError("CONTROL", translate("engine.error.control"));
    }
    const choice = chooseDeterministicSavageAction(pending.choices);
    const choiceIndex = pending.choices.findIndex((entry) => (
      entry.targetId === choice?.targetId && entry.skillId === choice?.skillId
    ));
    this.resolveSavageChoice(Math.max(0, choiceIndex));
    return true;
  }

  #finishPlayerTurn() {
    this.state.phase = "end";
    this.#expireEffects("playerTurnEnd", this.currentPlayer.id);
    this.#checkDefeat();
    if (this.state.winner || this.state.draw) {
      this.#emit();
      return;
    }
    if (this.#nextPlayerWrapsRound() && this.state.releasedSavages.length) {
      this.state.phase = "savage";
      this.state.savageQueue.push(...this.state.releasedSavages.splice(0));
      this.#continueSavageQueue();
      if (this.state.pending.length) {
        this.#emit();
        return;
      }
      this.#checkDefeat();
      if (this.state.winner || this.state.draw) {
        this.#emit();
        return;
      }
    }
    this.#advancePlayer();
  }

  #nextPlayerWrapsRound() {
    let next = this.state.currentPlayerIndex;
    do {
      next = (next + 1) % this.state.players.length;
      if (next === 0) return true;
    } while (this.state.players[next].defeated);
    return false;
  }

  addHouseRuling(text) {
    const ruling = String(text ?? "").trim();
    if (!ruling) return;
    this.state.houseRulings.push({ round: this.state.round, text: ruling });
    this.#log("ruling", ruling);
    this.#emit();
  }

  testAddUnit({ type, ownerId, cellId }) {
    this.#requireTestMode();
    const cell = this.#requireTestPlacementCell(cellId);
    const owner = this.state.players.find((player) => player.id === ownerId);
    if (!owner) throw new RuleError("TEST_OWNER", translate("engine.error.testOwner"));
    const unit = this.#createUnit(type, owner.id, cell.id, {
      spawnTileId: UNITS[type]?.origin === "savage" ? cell.tileId : null,
    });
    this.#log("test", translate("engine.log.testUnitAdded", {
      unit: this.getCard(unit).name, player: owner.name, cell: cell.localLabel ?? cell.id,
    }));
    this.#emit();
    return clone(unit);
  }

  testMoveUnit(unitId, cellId) {
    this.#requireTestMode();
    const unit = this.#requireUnit(unitId);
    const cell = this.#requireTestPlacementCell(cellId, unit.id);
    if (unit.cellId && this.getCell(unit.cellId)?.occupantId === unit.id) {
      this.getCell(unit.cellId).occupantId = null;
    }
    unit.state = unit.state === "dead" ? "alive" : unit.state;
    this.#occupy(unit, cell.id);
    if (unit.origin === "savage") unit.spawnTileId = cell.tileId;
    this.#log("test", translate("engine.log.testUnitMoved", {
      unit: this.getCard(unit).name, cell: cell.localLabel ?? cell.id,
    }));
    this.#emit();
  }

  testRemoveUnit(unitId) {
    this.#requireTestMode();
    const unit = this.#requireUnit(unitId);
    const name = this.getCard(unit).name;
    if (unit.cellId && this.getCell(unit.cellId)?.occupantId === unit.id) {
      this.getCell(unit.cellId).occupantId = null;
    }
    for (const player of this.state.players) {
      player.unitIds = (player.unitIds ?? []).filter((id) => id !== unit.id);
    }
    this.state.effects = this.state.effects.filter((effect) => effect.sourceId !== unit.id && effect.targetId !== unit.id);
    delete this.state.units[unit.id];
    this.state.activatedThisTurn = this.state.activatedThisTurn.filter((id) => id !== unit.id);
    if (this.state.activation?.unitId === unit.id) {
      this.state.activation = null;
      this.state.activationStack = [];
      this.state.phase = "chooseUnit";
    }
    this.#log("test", translate("engine.log.testUnitRemoved", { unit: name }));
    this.#emit();
  }

  testSetUnitState(unitId, state) {
    this.#requireTestMode();
    const unit = this.#requireUnit(unitId);
    if (!["alive", "wounded"].includes(state)) {
      throw new RuleError("TEST_STATE", translate("engine.error.testState"));
    }
    unit.state = state;
    this.#log("test", translate("engine.log.testUnitState", {
      unit: this.getCard(unit).name, state,
    }));
    this.#emit();
  }

  testSetSkipMarkers(unitId, count) {
    this.#requireTestMode();
    const unit = this.#requireUnit(unitId);
    unit.skipMarkers = Math.max(0, Math.min(99, Math.trunc(Number(count) || 0)));
    unit.skipSources = [];
    this.#log("test", translate("engine.log.testSkipMarkers", {
      unit: this.getCard(unit).name, count: unit.skipMarkers,
    }));
    this.#emit();
  }

  testAssignUnit(unitId, ownerId) {
    this.#requireTestMode();
    const unit = this.#requireUnit(unitId);
    const owner = this.state.players.find((player) => player.id === ownerId);
    if (!owner) throw new RuleError("TEST_OWNER", translate("engine.error.testOwner"));
    for (const player of this.state.players) {
      player.unitIds = (player.unitIds ?? []).filter((id) => id !== unit.id);
    }
    owner.unitIds = [...(owner.unitIds ?? []), unit.id];
    unit.ownerId = owner.id;
    unit.controllerId = owner.id;
    this.#log("test", translate("engine.log.testUnitAssigned", {
      unit: this.getCard(unit).name, player: owner.name,
    }));
    this.#emit();
  }

  testAddTrophy(unitId, trophyUnitType) {
    this.#requireTestMode();
    const unit = this.#requireUnit(unitId);
    const trophyCard = UNITS[trophyUnitType];
    if (!trophyCard?.trophies?.length) {
      throw new RuleError("TEST_TROPHY", translate("engine.error.testTrophy"));
    }
    this.#giveSharedTrophy(unit, {
      sharedTrophyId: `tr${++this.state.sequence}`,
      name: trophyCard.name,
      unitType: trophyUnitType,
      linkId: null,
      effects: clone(trophyCard.trophies),
    });
    this.#log("test", translate("engine.log.testTrophyAdded", {
      trophy: trophyCard.name, unit: this.getCard(unit).name,
    }));
    this.#emit();
  }

  testRemoveTrophy(unitId, trophyIndex) {
    this.#requireTestMode();
    const unit = this.#requireUnit(unitId);
    if (!unit.trophies[trophyIndex]) throw new RuleError("TEST_TROPHY", translate("engine.error.testTrophy"));
    const trophy = this.#removeSharedTrophy(unit, trophyIndex);
    this.#log("test", translate("engine.log.testTrophyRemoved", {
      trophy: trophy.name, unit: this.getCard(unit).name,
    }));
    this.#emit();
  }

  testSetTileRevealed(tileId, revealed) {
    this.#requireTestMode();
    const tile = this.state.tiles[tileId];
    if (!tile) throw new RuleError("TEST_TILE", translate("engine.error.testTile"));
    const visible = Boolean(revealed);
    if (!visible && tile.cellIds.some((id) => this.getCell(id)?.occupantId)) {
      throw new RuleError("TEST_TILE_OCCUPIED", translate("engine.error.testTileOccupied"));
    }
    tile.faceDown = !visible;
    tile.cellIds.forEach((id) => { this.getCell(id).revealed = visible; });
    this.#log("test", translate(visible ? "engine.log.testTileShown" : "engine.log.testTileHidden", { tile: tile.id }));
    this.#emit();
  }

  testSetPlayerFaction(playerId, faction) {
    this.#requireTestMode();
    const player = this.state.players.find((entry) => entry.id === playerId);
    if (!player || !FACTIONS[faction]) throw new RuleError("TEST_FACTION", translate("engine.error.testFaction"));
    player.faction = faction;
    player.factionUsedThisTurn = false;
    this.#log("test", translate("engine.log.testFactionSet", {
      player: player.name, faction: FACTIONS[faction].name,
    }));
    this.#emit();
  }

  testResetTurn(playerId = this.currentPlayer.id) {
    this.#requireTestMode();
    const index = this.state.players.findIndex((player) => player.id === playerId);
    if (index < 0) throw new RuleError("TEST_OWNER", translate("engine.error.testOwner"));
    this.state.currentPlayerIndex = index;
    this.state.activation = null;
    this.state.activationStack = [];
    this.state.pending = [];
    this.state.savageQueue = [];
    this.state.activatedThisTurn = [];
    this.state.movedThisTurn = [];
    this.state.revealedThisTurn = [];
    this.state.spawnedSavagesThisTurn = [];
    this.state.players.forEach((player) => {
      player.defeated = false;
      player.factionUsedThisTurn = false;
    });
    this.state.winner = null;
    this.state.draw = false;
    this.state.phase = "chooseUnit";
    this.#log("test", translate("engine.log.testTurnReset", { player: this.currentPlayer.name }));
    this.#emit();
  }

  testSetNextRoll(value) {
    this.#requireTestMode();
    const natural = Number(value);
    if (!Number.isInteger(natural) || natural < 1 || natural > 6) {
      throw new RuleError("DIE", translate("engine.error.die"));
    }
    this.state.testNextRoll = natural;
    this.#log("test", translate("engine.log.testRollQueued", { roll: natural }));
    this.#emit();
  }

  legalActions(unitId) {
    const unit = this.getUnit(unitId);
    if (!unit || unit.state !== "alive") return [];
    const actions = [];
    if (!this.state.activation && this.state.phase === "chooseUnit" && unit.controllerId === this.currentPlayer.id &&
        unit.cellId && unit.cannotActRound !== this.state.round && !this.state.activatedThisTurn.includes(unit.id)) {
      actions.push({ type: "activate" });
    }
    if (this.state.activation?.unitId === unitId) {
      if (!this.state.activation.usedNonBuff && !this.state.activation.moved) actions.push({ type: "move" });
      for (const skillEntry of this.#effectiveSkills(unit)) {
        if (skillEntry.category === "passive" || skillEntry.category === "movement") continue;
        if (skillEntry.category === "buff" && this.state.activation.usedBuff) continue;
        if (skillEntry.category !== "buff" && this.state.activation.usedNonBuff && !this.state.activation.extraSkill) continue;
        if (this.state.activation.moved && !skillEntry.afterMovement && !["melee", "buff"].includes(skillEntry.category)) continue;
        actions.push({ type: "skill", skill: skillEntry });
      }
      actions.push({ type: "finish" }, { type: "pass" });
    }
    return actions;
  }

  activationEligibility(unitId) {
    const unit = this.getUnit(unitId);
    if (!unit) return { legal: false, reasons: [translate("engine.activation.unknownUnit")] };
    const reasons = [];
    if (unit.state !== "alive") {
      reasons.push(translate("engine.activation.state", { state: unit.state }));
    }
    if (!unit.cellId) reasons.push(translate("engine.activation.offBoard"));
    if (unit.controllerId !== this.currentPlayer.id) {
      const controller = this.state.players.find((player) => player.id === unit.controllerId);
      reasons.push(translate("engine.activation.controller", {
        controller: controller?.name ?? translate("engine.log.savageProcedure"),
        player: this.currentPlayer.name,
      }));
    }
    if (unit.cannotActRound === this.state.round) {
      reasons.push(translate("engine.activation.controlDelay", { round: this.state.round }));
    }
    if (this.state.activatedThisTurn.includes(unit.id)) {
      reasons.push(translate("engine.activation.completedThisTurn"));
    }
    if (!["chooseUnit", "activation"].includes(this.state.phase)) {
      reasons.push(translate("engine.activation.phase", { phase: this.state.phase }));
    }
    if (this.state.activation && this.state.activation.unitId !== unit.id) {
      const active = this.getUnit(this.state.activation.unitId);
      reasons.push(translate("engine.activation.otherActive", {
        unit: active ? this.getCard(active).name : this.state.activation.unitId,
      }));
    }
    const lastActivation = [...this.state.completedActivations]
      .reverse()
      .find((entry) => entry.unitId === unit.id) ?? null;
    const lastForcedAction = [...this.state.log]
      .reverse()
      .find((entry) => entry.type === "forced" && entry.data?.targetId === unit.id) ?? null;
    const lastControlChange = [...this.state.log]
      .reverse()
      .find((entry) => entry.type === "control" && entry.data?.targetId === unit.id) ?? null;
    const isActive = this.state.activation?.unitId === unit.id;
    return {
      legal: isActive || reasons.length === 0,
      isActive,
      reasons,
      lastActivation: lastActivation ? clone(lastActivation) : null,
      lastForcedAction: lastForcedAction ? clone(lastForcedAction) : null,
      lastControlChange: lastControlChange ? clone(lastControlChange) : null,
    };
  }

  movementOptions(unitId, route = null) {
    const activation = this.#requireActivation(unitId);
    const unit = this.#requireUnit(unitId);
    const allowance = this.#movementAllowance(unit);
    const path = route?.length ? [...route] : [unit.cellId];
    if (path[0] !== unit.cellId) throw new RuleError("ROUTE_START", translate("engine.error.routeStart"));

    let spent = 0;
    for (let index = 1; index < path.length; index += 1) {
      const previous = this.#requireCell(path[index - 1]);
      const cell = this.#requireCell(path[index]);
      if (axialDistance(previous, cell) !== 1) throw new RuleError("ROUTE", translate("engine.error.routeStep"));
      if (!cell.revealed) throw new RuleError("HIDDEN_DESTINATION", translate("engine.error.hiddenPath"));
      if (TERRAIN[cell.terrain]?.impassable) throw new RuleError("IMPASSABLE", translate("engine.error.terrainEnter", { terrain: TERRAIN[cell.terrain].name }));
      const occupant = cell.occupantId ? this.getUnit(cell.occupantId) : null;
      if (occupant && occupant.id !== unit.id && occupant.state !== "wounded") {
        throw new RuleError("BLOCKED", translate("engine.error.unitBlock"));
      }
      if (unit.origin === "savage" && unit.controllerId === null
          && unit.spawnTileId && cell.tileId !== unit.spawnTileId) {
        throw new RuleError("SAVAGE_TETHER", translate("engine.error.savageTether"));
      }
      spent += TERRAIN[cell.terrain]?.moveCost ?? 1;
      if (spent > allowance) throw new RuleError("MOVEMENT_COST", translate("engine.error.declaredCost", { cost: spent, allowance }));
      if (index < path.length - 1 && this.#tileHasSwamper(cell.tileId) && cell.tileId !== this.#requireCell(path[0]).tileId) {
        throw new RuleError("QUAGMIRE", translate("engine.error.quagmire"));
      }
    }

    const last = this.#requireCell(path.at(-1));
    const stoppedByQuagmire = path.length > 1 && this.#tileHasSwamper(last.tileId) &&
      last.tileId !== this.#requireCell(path[0]).tileId;
    const legalNext = (stoppedByQuagmire ? [] : neighbors(last))
      .map((coordinate) => this.getCell(keyOf(coordinate.q, coordinate.r)))
      .filter(Boolean)
      .filter((cell) => cell.revealed && !TERRAIN[cell.terrain]?.impassable)
      .filter((cell) => {
        const occupant = cell.occupantId ? this.getUnit(cell.occupantId) : null;
        return !occupant || occupant.state === "wounded";
      })
      .filter((cell) => !(unit.origin === "savage" && unit.controllerId === null
        && unit.spawnTileId && cell.tileId !== unit.spawnTileId))
      .filter((cell) => spent + (TERRAIN[cell.terrain]?.moveCost ?? 1) <= allowance)
      .map((cell) => cell.id);
    const occupant = last.occupantId ? this.getUnit(last.occupantId) : null;
    const canFinish = path.length > 1 && (!occupant || occupant.id === unit.id);

    return {
      path,
      allowance,
      spent,
      remaining: allowance - spent,
      legalNext,
      canFinish,
      destinationId: canFinish ? last.id : null,
      jump: this.getCard(unit).id === "maliciousOne",
    };
  }

  forcedMovementOptions(unitId, route = null) {
    const unit = this.#requireUnit(unitId);
    const allowance = this.getCard(unit).movement;
    const path = route?.length ? [...route] : [unit.cellId];
    if (path[0] !== unit.cellId) throw new RuleError("ROUTE_START", translate("engine.error.forcedStart"));
    let spent = 0;
    for (let index = 1; index < path.length; index += 1) {
      const previous = this.#requireCell(path[index - 1]);
      const cell = this.#requireCell(path[index]);
      if (axialDistance(previous, cell) !== 1) throw new RuleError("ROUTE", translate("engine.error.forcedStep"));
      if (!cell.revealed || TERRAIN[cell.terrain]?.impassable) throw new RuleError("IMPASSABLE", translate("engine.error.forcedTerrain"));
      if (cell.occupantId && cell.occupantId !== unit.id) throw new RuleError("BLOCKED", translate("engine.error.forcedBlock"));
      if (unit.origin === "savage" && unit.controllerId === null
          && unit.spawnTileId && cell.tileId !== unit.spawnTileId) {
        throw new RuleError("SAVAGE_TETHER", translate("engine.error.savageTether"));
      }
      spent += TERRAIN[cell.terrain]?.moveCost ?? 1;
      if (spent > allowance) throw new RuleError("MOVEMENT_COST", translate("engine.error.declaredCost", { cost: spent, allowance }));
    }
    const last = this.#requireCell(path.at(-1));
    const legalNext = neighbors(last)
      .map((coordinate) => this.getCell(keyOf(coordinate.q, coordinate.r)))
      .filter((cell) => cell?.revealed && !cell.occupantId && !TERRAIN[cell.terrain]?.impassable)
      .filter((cell) => !(unit.origin === "savage" && unit.controllerId === null
        && unit.spawnTileId && cell.tileId !== unit.spawnTileId))
      .filter((cell) => spent + (TERRAIN[cell.terrain]?.moveCost ?? 1) <= allowance)
      .map((cell) => cell.id);
    return {
      path,
      allowance,
      spent,
      remaining: allowance - spent,
      legalNext,
      canFinish: path.length > 1,
      destinationId: path.length > 1 ? last.id : null,
    };
  }

  #createSquads() {
    this.state.players.forEach((player, playerIndex) => {
      player.squad.forEach((type) => {
        const card = UNITS[type];
        const bodies = card.bodies ?? 1;
        const linkId = bodies > 1 ? `link-${player.id}-${type}` : null;
        for (let body = 0; body < bodies; body += 1) {
          this.#createUnit(type, player.id, null, { body: body + 1, linkId, startPlayer: playerIndex });
        }
      });
    });
  }

  #createUnit(type, ownerId, cellId = null, extra = {}) {
    const card = UNITS[type];
    if (!card) throw new RuleError("UNIT_TYPE", translate("engine.error.unitType", { type }));
    const id = `${type}-${++this.state.sequence}`;
    const owner = this.state.players.find((player) => player.id === ownerId);
    const unit = {
      id, type, ownerId, controllerId: ownerId, faction: card.faction, origin: card.origin,
      state: "alive", cellId, trophies: [], skipMarkers: 0, skipSources: [], effects: [], copiedSkills: [],
      createdBy: extra.createdBy ?? null, spawnTileId: extra.spawnTileId ?? null,
      createdBySkillId: extra.createdBySkillId ?? null,
      createdBySkillName: extra.createdBySkillName ?? null,
      creationProvenance: extra.creationProvenance ?? null,
      revealingPlayerId: extra.revealingPlayerId ?? null, linkId: extra.linkId ?? null,
      body: extra.body ?? null, embeddedIn: null, hostOf: null, cannotActRound: 0,
    };
    this.state.units[id] = unit;
    if (cellId) this.#occupy(unit, cellId);
    if (owner) owner.unitIds = [...(owner.unitIds ?? []), id];
    return unit;
  }

  #autoDeploy() {
    this.state.players.forEach((player, playerIndex) => {
      const cells = Object.values(this.state.cells)
        .filter((cell) => cell.startPlayer === playerIndex)
        .sort((a, b) => (a.localLabel ?? "").localeCompare(b.localLabel ?? "", undefined, { numeric: true }));
      const units = Object.values(this.state.units).filter((unit) => unit.ownerId === player.id && unit.origin === "core");
      if (cells.length < units.length) throw new RuleError("DEPLOYMENT", translate("engine.error.deploymentCells", { player: player.name }));
      units.forEach((unit, index) => this.#occupy(unit, cells[index].id));
      this.#log("setup", translate("engine.log.autoDeploy", {
        player: player.name,
        count: units.length,
        token: translate(units.length === 1 ? "engine.log.tokenSingular" : "engine.log.tokenPlural"),
      }));
    });
  }

  #validateFieldFairness() {
    if (this.state.scenario.verifiedPhysicalLayout) return;
    const starts = this.state.players.map((_, index) => Object.values(this.state.cells).filter((cell) => cell.startPlayer === index));
    const centerCells = this.state.centralCells.map((id) => this.getCell(id)).filter(Boolean);
    if (!centerCells.length) return;
    const distances = starts.map((cells) => Math.min(...cells.flatMap((start) => centerCells.map((center) => axialDistance(start, center)))));
    if (Math.max(...distances) - Math.min(...distances) > 1) {
      throw new RuleError("EQUIDISTANCE", translate("engine.error.equidistance", { distances: distances.join(", ") }));
    }
  }

  #requirePhase(phases) {
    if (!phases.includes(this.state.phase)) throw new RuleError("PHASE", translate("engine.error.phase", { phase: this.state.phase }));
  }

  #requireTestMode() {
    if (this.state.scenario.mode !== "testSandbox") {
      throw new RuleError("TEST_MODE", translate("engine.error.testMode"));
    }
  }

  #requireTestPlacementCell(cellId, movingUnitId = null) {
    const cell = this.#requireCell(cellId);
    if (!cell.revealed) throw new RuleError("TEST_HIDDEN", translate("engine.error.testHidden"));
    if (TERRAIN[cell.terrain]?.impassable) throw new RuleError("TEST_IMPASSABLE", translate("engine.error.testImpassable"));
    if (cell.occupantId && cell.occupantId !== movingUnitId) {
      throw new RuleError("OCCUPIED", translate("engine.error.deployOccupied"));
    }
    return cell;
  }

  #requireActivation(unitId) {
    if (!this.state.activation || this.state.activation.unitId !== unitId) throw new RuleError("ACTIVATION", translate("engine.error.activation"));
    return this.state.activation;
  }

  #requireUnit(id) {
    const unit = this.getUnit(id);
    if (!unit) throw new RuleError("UNIT", translate("engine.error.unit", { id }));
    return unit;
  }

  #requireCell(id) {
    const cell = this.getCell(id);
    if (!cell) throw new RuleError("CELL", translate("engine.error.cell", { id }));
    return cell;
  }

  #requireEmptyLegalDestination(cell) {
    if (cell.occupantId) throw new RuleError("OCCUPIED", translate("engine.error.destinationEmpty"));
    if (TERRAIN[cell.terrain]?.impassable) throw new RuleError("IMPASSABLE", translate("engine.error.destinationTerrain", { terrain: TERRAIN[cell.terrain].name }));
  }

  #canTraverse(unit, cell, isGoal = false) {
    if (!cell.revealed || TERRAIN[cell.terrain]?.impassable) return false;
    if (unit.origin === "savage" && unit.controllerId === null
        && unit.spawnTileId && cell.tileId !== unit.spawnTileId) return false;
    if (!cell.occupantId) return true;
    const occupant = this.getUnit(cell.occupantId);
    if (!occupant) return true;
    if (isGoal) return false;
    return occupant.state === "wounded";
  }

  #routeCost(route, unit) {
    let cost = 0;
    for (let index = 1; index < route.length; index += 1) {
      const cell = this.#requireCell(route[index]);
      if (!this.#canTraverse(unit, cell, index === route.length - 1)) throw new RuleError("ROUTE_CELL", translate("engine.error.routeCell", { cell: cell.id }));
      cost += TERRAIN[cell.terrain]?.moveCost ?? 1;
      if (index < route.length - 1 && this.#tileHasSwamper(cell.tileId) && cell.tileId !== this.#requireCell(route[0]).tileId) {
        throw new RuleError("QUAGMIRE", translate("engine.error.quagmire"));
      }
    }
    return cost;
  }

  #movementAllowance(unit) {
    let allowance = this.getCard(unit).movement + (this.state.activation?.movementBonus ?? 0);
    for (const swamper of Object.values(this.state.units)) {
      if (swamper.state === "alive" && swamper.type === "swamper" && this.getCell(swamper.cellId)?.tileId === this.getCell(unit.cellId)?.tileId) allowance = Math.min(allowance, 1);
    }
    return allowance;
  }

  #tileHasSwamper(tileId) {
    return Object.values(this.state.units).some((unit) =>
      unit.state === "alive" && unit.type === "swamper" && this.getCell(unit.cellId)?.tileId === tileId);
  }

  #occupy(unit, cellId) {
    const cell = this.#requireCell(cellId);
    if (cell.occupantId && cell.occupantId !== unit.id) throw new RuleError("OCCUPIED", translate("engine.error.cellOccupied", { cell: cellId }));
    cell.occupantId = unit.id;
    unit.cellId = cellId;
  }

  #setUnitCell(unit, cellId) {
    if (unit.cellId && this.getCell(unit.cellId)?.occupantId === unit.id) this.getCell(unit.cellId).occupantId = null;
    this.#occupy(unit, cellId);
    this.#enforcePersistentRanges();
  }

  #trackMoved(unit) {
    if (unit.origin !== "savage" && !this.state.movedThisTurn.includes(unit.id)) this.state.movedThisTurn.push(unit.id);
  }

  #declarationTargets(declaration) {
    const ids = declaration.targetIds ?? (declaration.targetId ? [declaration.targetId] : []);
    return ids.map((id) => this.#requireUnit(id));
  }

  #linkedUnits(unit) {
    if (!unit?.linkId) return [unit];
    return Object.values(this.state.units).filter((entry) =>
      entry.linkId === unit.linkId && entry.state !== "dead");
  }

  #giveSharedTrophy(unit, trophy) {
    const shared = {
      ...clone(trophy),
      sharedTrophyId: trophy.sharedTrophyId ?? `tr${++this.state.sequence}`,
    };
    this.#linkedUnits(unit).forEach((recipient) => recipient.trophies.push(clone(shared)));
  }

  #removeSharedTrophy(unit, trophyIndex) {
    const trophy = unit.trophies[trophyIndex];
    if (!trophy) return null;
    if (trophy.sharedTrophyId) {
      this.#linkedUnits(unit).forEach((linked) => {
        linked.trophies = linked.trophies.filter((entry) => entry.sharedTrophyId !== trophy.sharedTrophyId);
      });
    } else {
      unit.trophies.splice(trophyIndex, 1);
    }
    return trophy;
  }

  #effectiveSkills(unit) {
    return [...UNITS[unit.type].skills, ...(unit.copiedSkills ?? []).map((entry) => entry.skill)];
  }

  #effectiveSkill(unit, skillId) {
    return this.#effectiveSkills(unit).find((entry) => entry.id === skillId) ?? null;
  }

  #validateTargets(unit, skill, targets, declaration) {
    const category = CATEGORY[skill.category] ?? {};
    const needsTarget = (skill.category === "melee" && skill.targeting !== "self")
      || UNIT_TARGET_RESOLVERS.has(skill.resolver);
    if (needsTarget && !targets.length) {
      throw new RuleError("TARGET_REQUIRED", translate("engine.error.targetRequired", { skill: skill.name }));
    }
    const needsTargetPoint = ["ranged", "distortion"].includes(skill.category) && (skill.range ?? 0) > 0;
    if (!needsTarget && needsTargetPoint && !targets.length && !declaration.targetCellId
        && !declaration.destinationId
        && !["menagerie", "microphage", "sporophageSpit", "demolitionDrone", "jammingDrone"].includes(skill.id)) {
      throw new RuleError("TARGET_REQUIRED", translate("engine.error.targetRequired", { skill: skill.name }));
    }
    const range = this.skillRangeInfo(unit, skill).effective;
    for (const target of targets) {
      const distance = this.distance(unit.cellId, target.cellId);
      if (skill.resolver === "timeLord" && (
        target.controllerId !== unit.controllerId || target.faction !== "chthonids"
        || target.state !== "alive" || !target.cellId
      )) {
        throw new RuleError("TIME_TARGET", translate("resolver.timeLordTarget"));
      }
      if (distance > range) throw new RuleError("RANGE", translate("engine.error.targetRange", { target: target.id, distance, skill: skill.name, range }));
      if (skill.minimumRange && distance < skill.minimumRange) throw new RuleError("MINIMUM_RANGE", translate("engine.error.minimumRange", { skill: skill.name, distance: skill.minimumRange - 1 }));
      if (this.#hasStatus(target, "vacuum")) throw new RuleError("IMMUNE", translate("engine.error.vacuum"));
      if (target.type === "assassin" && skill.category !== "passive" && distance >= 4) throw new RuleError("STEALTH", translate("engine.error.stealth"));
      if ((skill.lineOfSight ?? category.lineOfSight) && !this.#hasLineOfSight(unit, target)) throw new RuleError("LINE_OF_SIGHT", translate("engine.error.lineOfSight"));
      if (skill.mountainSight && hexLine(this.getCell(unit.cellId), this.getCell(target.cellId)).slice(1, -1)
        .some((coordinate) => TERRAIN[this.getCell(keyOf(coordinate.q, coordinate.r))?.terrain]?.blocksSight)) {
        throw new RuleError("MOUNTAIN_SIGHT", translate("engine.error.mountainSight", { skill: skill.name }));
      }
    }
    if (declaration.targetCellId) {
      const targetCell = this.#requireCell(declaration.targetCellId);
      if (!targetCell.revealed) throw new RuleError("HIDDEN_TARGET", translate("engine.error.hiddenTargetCell"));
      const distance = this.distance(unit.cellId, targetCell.id);
      if (distance > range) {
        throw new RuleError("RANGE", translate("engine.error.targetCellRange", {
          cell: targetCell.id, distance, skill: skill.name, range,
        }));
      }
      if (skill.minimumRange && distance < skill.minimumRange) {
        throw new RuleError("MINIMUM_RANGE", translate("engine.error.minimumRange", {
          skill: skill.name, distance: skill.minimumRange - 1,
        }));
      }
      if ((skill.lineOfSight ?? category.lineOfSight) && !this.#hasLineOfSightToCell(unit, targetCell)) {
        throw new RuleError("LINE_OF_SIGHT", translate("engine.error.lineOfSight"));
      }
    }
    if (declaration.destinationId) {
      const destination = this.#requireCell(declaration.destinationId);
      if (!["unity", "daze", "teleportTarget"].includes(skill.resolver) && this.distance(unit.cellId, destination.id) > range) {
        throw new RuleError("RANGE", translate("engine.error.destinationRange", { range }));
      }
      this.#requireEmptyLegalDestination(destination);
    }
  }

  #hasLineOfSight(source, target) {
    return this.#hasLineOfSightToCell(source, this.getCell(target.cellId));
  }

  #hasLineOfSightToCell(source, targetCell) {
    const line = hexLine(this.getCell(source.cellId), targetCell).slice(1, -1);
    return line.every((coordinate) => {
      const cell = this.getCell(keyOf(coordinate.q, coordinate.r));
      if (!cell) return false;
      if (TERRAIN[cell.terrain]?.blocksSight) return false;
      return !(cell.effects ?? []).some((effect) => effect.blocksSight === true);
    });
  }

  #resolveBind(actor, declaredCategory) {
    if (!["movement", "summoning", "ranged"].includes(declaredCategory)) return;
    if (this.state.activation?.ignoreBind || this.#hasPassive(actor, "ignoreBind") || this.#hasStatus(actor, "intangible")) return;
    const binders = Object.values(this.state.units).filter((unit) => {
      if (unit.id === actor.id || unit.state !== "alive" || unit.controllerId === actor.controllerId) return false;
      if (this.#hasStatus(unit, "noMelee")) return false;
      return this.#effectiveSkills(unit).some((entry) => entry.category === "melee" && entry.bind !== false &&
        this.distance(unit.cellId, actor.cellId) <= (entry.range ?? 1));
    });
    for (const binder of binders) {
      const bindSkill = this.#effectiveSkills(binder).find((entry) => entry.category === "melee" && entry.bind !== false &&
        this.distance(binder.cellId, actor.cellId) <= (entry.range ?? 1));
      const roll = this.#rollFor(binder, bindSkill, actor);
      this.#log("bind", translate("engine.log.bind", {
        unit: this.getCard(binder).name, skill: bindSkill.name, roll: roll.final,
      }));
      if (roll.final >= (bindSkill.success ?? 4)) this.#damage(actor, binder, "Bind");
      if (actor.state !== "alive") break;
    }
  }

  #rollFor(source, skill, target = null, supplied = null) {
    return resolveDiceRoll(this.#diceContext(), source, skill, target, supplied);
  }

  #diceContext() {
    return {
      state: this.state,
      dice: this.dice,
      externalRoller: this.externalRoller,
      getView: () => this.getView(),
      getCard: (unitOrId) => this.getCard(unitOrId),
      getCell: (id) => this.getCell(id),
      distance: (a, b) => this.distance(a, b),
      hasStatus: (unit, status) => this.#hasStatus(unit, status),
      statusSourceController: (unit, status) => this.#statusSourceController(unit, status),
      log: (type, message, data) => this.#log(type, message, data),
    };
  }

  #resolveSkill(source, skill, declaration, roll) {
    if (skill.resolver && resolveConfiguredSkill(
      skill.resolver,
      this.#resolverContext(),
      source,
      skill,
      declaration,
      roll,
    )) {
      this.#enforcePersistentRanges();
      return;
    }
    const targets = this.#declarationTargets(declaration);
    if (skill.aura && skill.radius !== undefined && skill.status) {
      this.state.effects.push(this.#effect(source.id, skill.status, {
        aura: true,
        radius: skill.radius,
        duration: skill.duration ?? "oneTime",
        name: skill.name,
      }));
      this.#enforcePersistentRanges();
      return;
    }
    if (skill.summon) {
      this.#summon(source, skill, declaration.destinationId);
      return;
    }
    if (skill.radius !== undefined) {
      this.#resolveRadius(source, skill, declaration);
      return;
    }
    for (const target of targets) {
      if (skill.damage !== false && (skill.damage || CATEGORY[skill.category]?.damage)) this.#damage(target, source, skill.name, skill.damageType);
      if (skill.status) this.#applyStatus(target, skill.status, source, skill.duration ?? "instant", {
        name: skill.name,
        provenance: skill.provenance ?? null,
      });
      if (skill.alsoSkip) this.#applyStatus(target, "skip", source, "instant", {
        name: skill.name,
        provenance: skill.provenance ?? null,
      });
    }
    if (!targets.length && skill.status) this.#applyStatus(source, skill.status, source, skill.duration ?? "instant", {
      name: skill.name,
      provenance: skill.provenance ?? null,
    });
    this.#enforcePersistentRanges();
  }

  #resolverContext() {
    return {
      state: this.state,
      snapshots: this.snapshots,
      clone,
      clampDie,
      text: (key, variables) => translate(key, variables),
      fail: (code, key, variables = {}, corrections = []) => {
        throw new RuleError(code, translate(key, variables), corrections);
      },
      getUnit: (id) => this.getUnit(id),
      getCard: (unitOrId) => this.getCard(unitOrId),
      getCell: (id) => this.getCell(id),
      distance: (a, b) => this.distance(a, b),
      requireUnit: (id) => this.#requireUnit(id),
      requireCell: (id) => this.#requireCell(id),
      requireEmptyLegalDestination: (cell) => this.#requireEmptyLegalDestination(cell),
      canTraverse: (unit, cell, isGoal) => this.#canTraverse(unit, cell, isGoal),
      occupy: (unit, cellId) => this.#occupy(unit, cellId),
      setUnitCell: (unit, cellId) => this.#setUnitCell(unit, cellId),
      trackMoved: (unit) => this.#trackMoved(unit),
      declarationTargets: (declaration) => this.#declarationTargets(declaration),
      effectiveSkills: (unit) => this.#effectiveSkills(unit),
      linkedUnits: (unit) => this.#linkedUnits(unit),
      hasLineOfSight: (source, target) => this.#hasLineOfSight(source, target),
      hasStatus: (unit, status) => this.#hasStatus(unit, status),
      rollFor: (source, skill, target, supplied) => this.#rollFor(source, skill, target, supplied),
      resolveRadius: (source, skill, declaration, excludeSelf) => this.#resolveRadius(source, skill, declaration, excludeSelf),
      damage: (target, killer, reason, damageType) => this.#damage(target, killer, reason, damageType),
      effect: (sourceId, type, extra) => this.#effect(sourceId, type, extra),
      revive: (target, withSkip, details) => this.#revive(target, withSkip, details),
      control: (source, target, skill) => this.#control(source, target, skill),
      removeEffect: (effectId) => this.#removeEffect(effectId),
      log: (type, message, data) => this.#log(type, message, data),
      activate: (unitId, options) => this.activate(unitId, options),
      resolveForcedSkill: (source, skill, declaration, roll) => this.#resolveSkill(source, skill, declaration, roll),
      forcedMovementOptions: (unitId, route) => this.forcedMovementOptions(unitId, route),
    };
  }

  #resolveRadius(source, skill, declaration, excludeSelf = false) {
    resolveRadius(this.#combatContext(), source, skill, declaration, excludeSelf);
  }

  #summon(source, skill, destinationId) {
    const destination = this.#requireCell(destinationId);
    this.#requireEmptyLegalDestination(destination);
    const count = Object.values(this.state.units).filter((unit) => unit.createdBy === source.id && unit.state !== "dead" &&
      (!skill.limitGroup || this.#summonGroup(unit.type) === skill.limitGroup)).length;
    if (count >= skill.limit) throw new RuleError("SUMMON_LIMIT", translate("engine.error.summonLimit", { skill: skill.name, limit: skill.limit }));
    let type = skill.summon;
    if (type === "randomSavage") type = this.#drawSavageType();
    const summoned = this.#createUnit(type, source.controllerId, destination.id, {
      createdBy: source.id,
      createdBySkillId: skill.id,
      createdBySkillName: skill.name,
      creationProvenance: skill.provenance ?? null,
      spawnTileId: destination.tileId,
      revealingPlayerId: this.currentPlayer.id,
    });
    if (!this.state.activatedThisTurn.includes(summoned.id)) this.state.activatedThisTurn.push(summoned.id);
    this.#trackMoved(summoned);
    this.#log("summon", translate("engine.log.summon", {
      unit: this.getCard(source).name, summoned: this.getCard(summoned).name,
    }));
    this.activate(summoned.id, { immediate: true, reason: skill.name });
  }

  #summonGroup(type) {
    if (["microphage", "sporophage"].includes(type)) return "queenSpawn";
    if (["demolitionDrone", "jammingDrone"].includes(type)) return "mechanicDrone";
    return type;
  }

  #combatContext() {
    return {
      state: this.state,
      clone,
      getUnit: (id) => this.getUnit(id),
      getCard: (unitOrId) => this.getCard(unitOrId),
      getCell: (id) => this.getCell(id),
      distance: (a, b) => this.distance(a, b),
      requireCell: (id) => this.#requireCell(id),
      rollFor: (source, skill, target, supplied) => this.#rollFor(source, skill, target, supplied),
      log: (type, message, data) => this.#log(type, message, data),
      fail: (code, key, variables = {}) => { throw new RuleError(code, translate(key, variables)); },
    };
  }

  #effect(sourceId, type, extra = {}) { return createEffect(this.#combatContext(), sourceId, type, extra); }
  #applyStatus(target, status, source, duration = "instant", details = {}) {
    applyStatus(this.#combatContext(), target, status, source, duration, details);
  }
  #hasStatus(unit, status) { return hasStatus(this.#combatContext(), unit, status); }
  #statusSourceController(unit, status) { return statusSourceController(this.#combatContext(), unit, status); }
  #hasPassive(unit, property) { return hasPassive(this.#combatContext(), unit, property); }
  #damage(target, killer, reason, damageType = null) { damage(this.#combatContext(), target, killer, reason, damageType); }
  #kill(target, killer, reason) { kill(this.#combatContext(), target, killer, reason); }
  #mirrorLinkedState(unit, state) { mirrorLinkedState(this.#combatContext(), unit, state); }
  #revive(target, withSkip, details) { revive(this.#combatContext(), target, withSkip, details); }
  #control(source, target, skill) { control(this.#combatContext(), source, target, skill); }
  #removeUnit(unit, award = false) { removeUnit(this.#combatContext(), unit, award); }
  #endEffectsFromSource(sourceId) { endEffectsFromSource(this.#combatContext(), sourceId); }
  #removeEffect(effectId) { removeEffect(this.#combatContext(), effectId); }
  #expireEffects(timing, playerId) { expireEffects(this.#combatContext(), timing, playerId); }

  #explorationContext() {
    return {
      state: this.state,
      currentPlayer: () => this.currentPlayer,
      explorationPreview: () => this.explorationPreview(),
      createUnit: (type, ownerId, cellId, extra) => this.#createUnit(type, ownerId, cellId, extra),
      log: (type, message, data) => this.#log(type, message, data),
      fail: (code, key, variables = {}) => { throw new RuleError(code, translate(key, variables)); },
    };
  }

  #resolveExploration() {
    resolveExploration(this.#explorationContext());
  }

  #revealTile(tileId, spawn = true) {
    revealTile(this.#explorationContext(), tileId, spawn);
  }

  #drawSavageType() {
    return drawSavageType(this.#explorationContext());
  }

  #savageContext() {
    return {
      state: this.state,
      currentPlayer: () => this.currentPlayer,
      getUnit: (id) => this.getUnit(id),
      getCard: (unitOrId) => this.getCard(unitOrId),
      getCell: (id) => this.getCell(id),
      distance: (a, b) => this.distance(a, b),
      requireUnit: (id) => this.#requireUnit(id),
      effectiveSkill: (unit, skillId) => this.#effectiveSkill(unit, skillId),
      hasPassive: (unit, property) => this.#hasPassive(unit, property),
      hasStatus: (unit, status) => this.#hasStatus(unit, status),
      rollD6: () => this.dice.d6(),
      forcedMovementOptions: (unitId, route) => this.forcedMovementOptions(unitId, route),
      rollFor: (source, skill, target, supplied) => this.#rollFor(source, skill, target, supplied),
      resolveSkill: (source, skill, declaration, roll) => this.#resolveSkill(source, skill, declaration, roll),
      setUnitCell: (unit, cellId) => this.#setUnitCell(unit, cellId),
      log: (type, message, data) => this.#log(type, message, data),
    };
  }

  #daiPlayerContext() {
    return {
      state: this.state,
      terrain: TERRAIN,
      factions: FACTIONS,
      canonicalTotems: CANONICAL_TOTEMS,
      currentPlayer: () => this.currentPlayer,
      getUnit: (id) => this.getUnit(id),
      getCard: (unitOrId) => this.getCard(unitOrId),
      getCell: (id) => this.getCell(id),
      hasStatus: (unit, status) => this.#hasStatus(unit, status),
      distance: (a, b) => this.distance(a, b),
      neighbors,
      keyOf,
      hexLine,
      skillRangeInfo: (unitId, skillId) => this.skillRangeInfo(unitId, skillId),
      legalActions: (unitId) => this.legalActions(unitId),
      legalPrimaryUnits: () => this.legalPrimaryUnits(),
      trophyOptions: (unitId) => this.trophyOptions(unitId),
      movementOptions: (unitId, route) => this.movementOptions(unitId, route),
      forcedMovementOptions: (unitId, route) => this.forcedMovementOptions(unitId, route),
      autoDeployCurrentPlayer: () => this.autoDeployCurrentPlayer(),
      activate: (unitId, options) => this.activate(unitId, options),
      move: (unitId, destinationId, options) => this.move(unitId, destinationId, options),
      useSkill: (unitId, skillId, declaration) => this.useSkill(unitId, skillId, declaration),
      useTrophy: (unitId, trophyIndex, mode, declaration) =>
        this.useTrophy(unitId, trophyIndex, mode, declaration),
      useFactionAbility: (ability, declaration) => this.useFactionAbility(ability, declaration),
      finishAdjacent: (actorId, targetId) => this.finishAdjacent(actorId, targetId),
      simulateDaiCandidate: (unitId, candidate, evaluator) =>
        this.#simulateDaiCandidate(unitId, candidate, evaluator),
      simulateDaiFactionCandidate: (candidate, evaluator) =>
        this.#simulateDaiFactionCandidate(candidate, evaluator),
      endActivation: (reason) => this.endActivation(reason),
      endPlayerTurn: () => this.endPlayerTurn(),
      log: (type, message, data) => this.#log(type, message, data),
      audit: (event, data, message) => this.#audit(event, message, data),
      text: (key, variables) => translate(key, variables),
      isRuleError: (error) => error instanceof RuleError,
    };
  }

  #simulateDaiCandidate(unitId, candidate, evaluator) {
    const probe = HexabbysEngine.fromSavedGame(this.exportGame(), { roller: () => 6 });
    try {
      if (candidate.type === "finish") probe.finishAdjacent(unitId, candidate.targetId);
      else if (candidate.type === "move") probe.move(unitId, candidate.destinationId, { route: candidate.route });
      else if (candidate.type === "skill") probe.useSkill(unitId, candidate.skill.id, candidate.declaration);
      else if (candidate.type === "trophy") {
        probe.useTrophy(unitId, candidate.trophyIndex, candidate.mode, candidate.declaration);
      } else return null;
      return evaluator(probe.#daiPlayerContext());
    } catch (error) {
      if (error instanceof RuleError) return null;
      throw error;
    }
  }

  #simulateDaiFactionCandidate(candidate, evaluator) {
    const probe = HexabbysEngine.fromSavedGame(this.exportGame(), { roller: () => 6 });
    try {
      probe.useFactionAbility(candidate.ability, candidate.declaration);
      return evaluator(probe.#daiPlayerContext());
    } catch (error) {
      if (error instanceof RuleError) return null;
      throw error;
    }
  }

  #resolveSavageStep() {
    resolveSavageStep(this.#savageContext());
  }

  #continueSavageQueue() {
    continueSavageQueue(this.#savageContext());
  }

  #runSavageActivation(savage, declaredChoice = null) {
    runSavageActivation(this.#savageContext(), savage, declaredChoice);
  }

  #checkDefeat() {
    if (this.state.scenario.mode === "testSandbox") return;
    for (const player of this.state.players) {
      if (player.defeated) continue;
      const core = Object.values(this.state.units).filter((unit) => unit.ownerId === player.id && unit.origin === "core");
      const alive = core.some((unit) => {
        if (unit.state !== "alive" || unit.controllerId !== player.id) return false;
        if (unit.cellId) return true;
        const host = unit.embeddedIn ? this.getUnit(unit.embeddedIn) : null;
        return host?.state === "alive" && host.controllerId === player.id && Boolean(host.cellId);
      });
      const wounded = core.filter((unit) => unit.state === "wounded" && unit.cellId);
      const recoveryUnits = core.filter((unit) => unit.state === "alive" && unit.controllerId === player.id && unit.cellId);
      const recoverable = wounded.length > 0 && (
        player.faction === "fungoids" && player.sporeRebirthUsedRound !== this.state.round ||
        recoveryUnits.some((unit) => unit.type === "cleric" && wounded.some((target) => this.distance(unit.cellId, target.cellId) <= 2)) ||
        recoveryUnits.some((unit) => unit.trophies.some((trophy) =>
          UNITS[trophy.unitType]?.trophies?.some((effect) => effect.type === "substance" && effect.id === "liqueur")) &&
          wounded.some((target) => this.distance(unit.cellId, target.cellId) === 1))
      );
      if (!alive && !recoverable) {
        player.defeated = true;
        this.#log("defeat", translate("engine.log.defeat", { player: player.name }));
        for (const effect of [...this.state.effects].filter((entry) => this.getUnit(entry.sourceId)?.controllerId === player.id)) this.#removeEffect(effect.id);
        for (const unit of Object.values(this.state.units)) {
          if (unit.createdBy && this.getUnit(unit.createdBy)?.ownerId === player.id && unit.state !== "dead") this.#removeUnit(unit, false);
          if (unit.controllerId === player.id && unit.ownerId !== player.id) {
            unit.controllerId = unit.origin === "savage" ? null : unit.ownerId;
          }
          if (unit.ownerId === player.id && unit.trophies.length) {
            unit.trophies = [];
            this.#log("trophy", translate("engine.log.unspentTrophies", { unit: this.getCard(unit).name }));
          }
        }
      }
    }
    const remaining = this.state.players.filter((player) => !player.defeated);
    if (remaining.length === 1) {
      this.state.winner = remaining[0].id;
      this.state.phase = "gameOver";
      this.#log("victory", translate("engine.log.victory", { player: remaining[0].name }));
    } else if (remaining.length === 0) {
      this.state.draw = true;
      this.state.phase = "gameOver";
      this.#log("victory", translate("engine.log.draw"));
    }
  }

  #advancePlayer() {
    let next = this.state.currentPlayerIndex;
    let wrapped = false;
    do {
      next = (next + 1) % this.state.players.length;
      if (next === 0) wrapped = true;
    } while (this.state.players[next].defeated);
    if (wrapped) this.#endRound();
    this.state.currentPlayerIndex = next;
    this.beginTurn();
  }

  #endRound() {
    for (const effect of [...this.state.effects].filter((entry) => entry.duration === "round")) this.#removeEffect(effect.id);
    if (this.state.activeEvent?.duration === "ongoing") {
      this.state.eventDiscard.push(this.state.activeEvent);
      this.state.activeEvent = null;
    }
    const event = this.state.eventDeck.shift();
    if (event) {
      if (event.duration === "ongoing") this.state.activeEvent = event;
      else this.state.eventDiscard.push(event);
      const resolver = this.eventResolvers[event.effect?.type];
      if (resolver) resolver(this, clone(event));
      else if (event.effect?.type) this.#log("event", translate("engine.log.eventMissingResolver", {
        event: event.name, effect: event.effect.type,
      }));
      this.#log("event", translate("engine.log.eventResolve", { event: event.name }));
    } else this.#log("event", translate("engine.log.noEvent"));
    this.state.round += 1;
    this.state.completedActivations = this.state.completedActivations.filter((entry) => entry.round >= this.state.round - 1);
  }

  #log(type, message, data = {}) {
    const timestamp = nowIso();
    const entry = {
      id: ++this.state.sequence,
      timestamp,
      round: this.state.round,
      playerId: this.currentPlayer?.id ?? null,
      phase: this.state.phase,
      type,
      message,
      data,
    };
    this.state.log.push(entry);
    this.#audit(`resolution.${type}`, message, { logId: entry.id, ...data }, timestamp);
  }

  #audit(event, message = "", data = {}, timestamp = nowIso()) {
    this.state.auditLog.push({
      id: ++this.state.auditSequence,
      gameId: this.state.game.id,
      timestamp,
      round: this.state.round,
      playerId: this.currentPlayer?.id ?? null,
      phase: this.state.phase,
      event,
      message,
      data: clone(data ?? {}),
    });
  }

  #emit() {
    const view = this.getView();
    this.listeners.forEach((listener) => listener(view));
  }

  #enforcePersistentRanges() {
    const broken = this.state.effects.filter((effect) => {
      if (effect.duration !== "persistent" || effect.range === undefined || !effect.targetId) return false;
      const source = this.getUnit(effect.sourceId);
      const target = this.getUnit(effect.rangeAnchorId ?? effect.targetId);
      return !source?.cellId || !target?.cellId || this.distance(source.cellId, target.cellId) > effect.range;
    });
    broken.forEach((effect) => {
      const source = this.getUnit(effect.sourceId);
      const target = this.getUnit(effect.rangeAnchorId ?? effect.targetId);
      const distance = source?.cellId && target?.cellId
        ? this.distance(source.cellId, target.cellId)
        : translate("engine.log.offBoard");
      this.#log("effect", translate("engine.log.effectRange", {
        effect: effect.name ?? effect.type,
        source: source ? this.getCard(source).name : effect.sourceId,
        target: target ? this.getCard(target).name : effect.targetId,
        distance,
        range: effect.range,
      }));
      this.#removeEffect(effect.id);
    });
  }

}

export { CANONICAL_TOTEMS, CATEGORY, FACTIONS, RandomDice, TERRAIN, TROPHY_SUBSTANCES, UNITS };

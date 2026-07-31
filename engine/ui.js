import {
  CANONICAL_TOTEMS, HexabbysEngine, FACTIONS, TERRAIN, TROPHY_SUBSTANCES, UNITS, RuleError,
} from "./engine.js";
import { createSchematicScenario, createTestScenario } from "./scenario.js";
import { DIRECTIONS, keyOf } from "./geometry.js";
import {
  SAVAGE_CONTROL_CONFIG,
  savageControlDefinition,
} from "../dai/savage-control.js";
import {
  PLAYER_CONTROL_CONFIG,
  PLAYER_CONTROL_MODES,
  isDaiPlayerControlMode,
} from "../dai/player-control.js";
import { translate } from "./i18n/index.js";

const $ = (selector) => document.querySelector(selector);
const canvas = $("#board");
const context = canvas.getContext("2d");
const SAVE_KEY = "hexabbys.hotseat.save.v1";
const LAST_SETUP_KEY = "hexabbys.hotseat.last-setup.v1";
const AUDIT_ARCHIVE_KEY = "hexabbys.audit.games.v1";
const AUDIT_ARCHIVE_GAMES = 12;
const DAI_UI_CONFIG = Object.freeze({
  delayMs: 700,
  errorMessageMs: 12000,
});
const factionOrder = ["humans", "chthonids", "fungoids"];
const factionColor = { humans: "#63dbe5", chthonids: "#a88cff", fungoids: "#d8ff59", savages: "#ff6b45" };
const playerColor = ["#63dbe5", "#d8ff59", "#a88cff", "#ff9f43", "#f36baf", "#7be0a3"];
const terrainColor = {
  plain: "#d8d5c5", forest: "#49724f", mountain: "#7b7d79", water: "#39758c",
  hill: "#b39050", fortification: "#767a6c", powerSite: "#9c68b6", cave: "#3d3a3a", cradle: "#d18166",
};
const factionAbilityInfo = {
  teleportation: {
    nameKey: "factionAbility.teleportation.name",
    descriptionKey: "factionAbility.teleportation.description",
  },
  tacticalRelocation: {
    nameKey: "factionAbility.tacticalRelocation.name",
    descriptionKey: "factionAbility.tacticalRelocation.description",
  },
  sporeRebirth: {
    nameKey: "factionAbility.sporeRebirth.name",
    descriptionKey: "factionAbility.sporeRebirth.description",
  },
};

let engine = null;
let view = null;
// The exact creation configuration belongs to the game, rather than being a
// best-effort snapshot of whichever controls happen to be visible later.
let gameSetup = null;
let selectedUnitId = null;
let selectedCellId = null;
let declaration = null;
let polygons = [];
let fit = { scale: 1, offsetX: 0, offsetY: 0 };
let toastTimer = null;
let unsubscribeEngine = null;
let daiTimer = null;
let daiRunning = false;
let daiPaused = false;
let daiStepRequested = false;
let daiFailure = null;
let activeInspectorTab = "inspect";
let cameraInitialized = false;
let fitBoardLocked = true;
let cameraGesture = null;
let suppressBoardClick = false;
let lastAutoFocusKey = null;
const boardPointers = new Map();
let pinchDistance = null;
const CAMERA_CONFIG = Object.freeze({ minScale: .28, maxScale: 3.2, zoomFactor: 1.22 });
const effectKey = (value) => String(value ?? "").toLowerCase().replace(/[^a-z0-9]+/g, "");
const keyedEffect = (catalog, id) => Object.entries(catalog)
  .find(([key, value]) => effectKey(key) === effectKey(id) || effectKey(value.name) === effectKey(id))?.[1] ?? null;

function prepareSavageControlOptions() {
  $("#savage-control-mode").innerHTML = Object.values(SAVAGE_CONTROL_CONFIG.modes)
    .map((mode) => `<option value="${mode.id}">${translate(mode.labelKey)}</option>`)
    .join("");
  renderSavageControlDescription();
}

function renderSavageControlDescription() {
  const definition = savageControlDefinition($("#savage-control-mode").value);
  $("#savage-control-description").textContent = `${translate(definition.descriptionKey)} ${translate("dai.savage.scope")}`;
}

function playerSetupRows() {
  const count = Number($("#player-count").value);
  $("#player-setup").innerHTML = Array.from({ length: count }, (_, index) => `
    <div class="player-row">
      <span class="player-number">${index + 1}</span>
      <label>Name<input name="player-name-${index}" value="Player ${index + 1}" maxlength="28"></label>
      <label>Controller
        <select name="player-control-${index}">
          ${Object.values(PLAYER_CONTROL_CONFIG.modes).map((mode) =>
            `<option value="${mode.id}">${translate(mode.labelKey)}</option>`).join("")}
        </select>
      </label>
      <label>Faction
        <select name="player-faction-${index}" data-player-faction="${index}">
          ${factionOrder.map((id, factionIndex) => `<option value="${id}" ${factionIndex === index % 3 ? "selected" : ""}>${FACTIONS[id].name}</option>`).join("")}
        </select>
      </label>
      <div class="squad-builder" data-squad-builder="${index}">
        <div class="squad-builder-head">
          <div><strong>Choose squad</strong><span data-squad-count="${index}">4 selected</span></div>
          <div class="rail-controls">
            <button type="button" data-rail-back="${index}" aria-label="Previous units" title="Previous units"><svg><use href="#icon-chevron-left"></use></svg></button>
            <button type="button" data-rail-forward="${index}" aria-label="Next units" title="Next units"><svg><use href="#icon-chevron-right"></use></svg></button>
          </div>
        </div>
        <div class="unit-card-rail" data-squad-rail="${index}">
          ${setupUnitCards(factionOrder[index % 3], index)}
        </div>
        <select name="player-squad-${index}" data-player-squad="${index}" multiple hidden aria-label="Selected squad">
          ${squadOptions(factionOrder[index % 3])}
        </select>
      </div>
    </div>`).join("");
  Array.from({ length: count }, (_, index) => bindSetupSquadControls(index));
  $("#player-setup").querySelectorAll("[data-player-faction]").forEach((select) => {
    select.addEventListener("change", () => {
      const index = select.dataset.playerFaction;
      const squad = $(`[data-player-squad="${index}"]`);
      squad.innerHTML = squadOptions(select.value);
      $(`[data-squad-rail="${index}"]`).innerHTML = setupUnitCards(select.value, index);
      bindSetupSquadControls(index);
    });
  });
}

function setupUnitCards(faction, playerIndex) {
  return FACTIONS[faction].core.map((id, index) => {
    const card = UNITS[id];
    const skills = card.skills.map((skill) => {
      const facts = [
        skill.category,
        skill.range != null ? `Range ${skill.range}` : "",
        skill.radius != null ? `Radius ${skill.radius}` : "",
        skill.success ? `${skill.success}+` : "automatic",
      ].filter(Boolean).join(" В· ");
      return `<li><strong>${skill.name}</strong><span>${facts}</span><p>${skill.description || "See category rules."}</p></li>`;
    }).join("");
    return `<article class="setup-unit-card ${index < 4 ? "selected" : ""}" data-setup-unit="${id}" data-player-index="${playerIndex}">
      <button type="button" class="unit-card-select" aria-pressed="${index < 4}" title="${index < 4 ? "Remove from squad" : "Add to squad"}">
        <span class="unit-portrait" data-faction="${faction}">${card.name.split(/\s+/).map((part) => part[0]).join("").slice(0, 2)}</span>
        <span class="unit-card-title"><strong>${card.name}</strong><small>Move ${card.movementText} В· ${card.origin}</small></span>
        <span class="selection-check" aria-hidden="true">вњ“</span>
      </button>
      <p class="unit-card-summary">${card.description || "No printed introduction available."}</p>
      <ul class="setup-skill-list">${skills}</ul>
    </article>`;
  }).join("");
}

function syncSetupSquadCards(playerIndex) {
  const squad = $(`[data-player-squad="${playerIndex}"]`);
  if (!squad) return;
  const selected = new Set([...squad.selectedOptions].map((option) => option.value));
  document.querySelectorAll(`[data-player-index="${playerIndex}"][data-setup-unit]`).forEach((card) => {
    const active = selected.has(card.dataset.setupUnit);
    card.classList.toggle("selected", active);
    const button = card.querySelector(".unit-card-select");
    button.setAttribute("aria-pressed", String(active));
    button.title = active ? "Remove from squad" : "Add to squad";
  });
  const count = $(`[data-squad-count="${playerIndex}"]`);
  if (count) count.textContent = `${selected.size} selected В· four recommended`;
}

function bindSetupSquadControls(playerIndex) {
  const rail = $(`[data-squad-rail="${playerIndex}"]`);
  const squad = $(`[data-player-squad="${playerIndex}"]`);
  if (!rail || !squad) return;
  rail.querySelectorAll("[data-setup-unit] .unit-card-select").forEach((button) => {
    button.addEventListener("click", () => {
      const id = button.closest("[data-setup-unit]").dataset.setupUnit;
      const option = [...squad.options].find((entry) => entry.value === id);
      option.selected = !option.selected;
      syncSetupSquadCards(playerIndex);
    });
  });
  $(`[data-rail-back="${playerIndex}"]`)?.addEventListener("click", () =>
    rail.scrollBy({ left: -Math.max(280, rail.clientWidth * .72), behavior: "smooth" }));
  $(`[data-rail-forward="${playerIndex}"]`)?.addEventListener("click", () =>
    rail.scrollBy({ left: Math.max(280, rail.clientWidth * .72), behavior: "smooth" }));
  syncSetupSquadCards(playerIndex);
}

function defaultSetupConfiguration() {
  const playerCount = 2;
  return {
    formatVersion: 1,
    gameMode: "standard",
    savageControlMode: SAVAGE_CONTROL_CONFIG.defaultMode,
    diceMode: "random",
    diceSeed: 104729,
    playerCount,
    players: Array.from({ length: playerCount }, (_, index) => {
      const faction = factionOrder[index % factionOrder.length];
      return {
        name: `Player ${index + 1}`,
        controlMode: PLAYER_CONTROL_CONFIG.defaultMode,
        faction,
        squad: FACTIONS[faction].core.slice(0, 4),
      };
    }),
  };
}

function captureSetupConfiguration() {
  const playerCount = Number($("#player-count").value);
  return {
    formatVersion: 1,
    gameMode: $("#game-mode").value,
    savageControlMode: $("#savage-control-mode").value,
    diceMode: $("#dice-mode").value,
    diceSeed: Number($("#dice-seed").value),
    playerCount,
    players: Array.from({ length: playerCount }, (_, index) => ({
      name: $(`[name="player-name-${index}"]`).value,
      controlMode: $(`[name="player-control-${index}"]`).value,
      faction: $(`[name="player-faction-${index}"]`).value,
      squad: [...$(`[name="player-squad-${index}"]`).selectedOptions]
        .map((option) => option.value),
    })),
  };
}

function readLastSetupConfiguration() {
  try {
    const setup = JSON.parse(localStorage.getItem(LAST_SETUP_KEY) ?? "null");
    if (isCompleteSetupConfiguration(setup)) return setup;
    const saved = readSavedGameEnvelope();
    return isCompleteSetupConfiguration(saved?.setup)
      ? saved.setup
      : setupFromSavedEngine(saved?.engine);
  } catch {
    return null;
  }
}

function isCompleteSetupConfiguration(setup) {
  return setup?.formatVersion === 1
    && [2, 3].includes(Number(setup.playerCount))
    && Array.isArray(setup.players)
    && setup.players.length === Number(setup.playerCount)
    && setup.players.every((player) => (
      typeof player.name === "string"
      && PLAYER_CONTROL_CONFIG.modes[player.controlMode]
      && FACTIONS[player.faction]
      && Array.isArray(player.squad)
    ));
}

function setupFromSavedEngine(exported) {
  const state = exported?.state;
  if (!state?.players?.length) return null;
  return {
    formatVersion: 1,
    gameMode: state.scenario?.mode === "testSandbox" ? "testSandbox" : "standard",
    savageControlMode: state.options?.savageControlMode ?? SAVAGE_CONTROL_CONFIG.defaultMode,
    diceMode: state.options?.diceMode ?? "random",
    // A random game cannot recreate its prior random sequence; this is only
    // the creation control's next seed. Seeded saves retain their dice state.
    diceSeed: Number(exported?.diceState) || 104729,
    playerCount: state.players.length,
    players: state.players.map((player) => ({
      name: player.name,
      controlMode: player.controlMode,
      faction: player.faction,
      squad: [...(player.squad ?? [])],
    })),
  };
}

function updateLastSetupControl() {
  const available = Boolean(readLastSetupConfiguration());
  $("#last-setup").disabled = !available;
  $("#last-setup").title = available
    ? "Restore the options, players, factions, and squads used to create the previous game."
    : "No previous game setup has been saved yet.";
}

function renderGameModeDescription() {
  const testLab = $("#game-mode").value === "testSandbox";
  $("#mode-description").textContent = testLab
    ? "Start immediately with every tile revealed and no units. Build any situation, force dice, then use the normal rules and skills."
    : "Deploy canonical squads and play the normal exploration and elimination game.";
  $("#setup-submit").textContent = testLab ? "Open Test Lab" : "Start hotseat game";
}

function applySetupConfiguration(configuration, message) {
  const fallback = defaultSetupConfiguration();
  const setup = configuration ?? fallback;
  const chooseOption = (selector, requested, defaultValue) => {
    const select = $(selector);
    select.value = [...select.options].some((option) => option.value === requested)
      ? requested
      : defaultValue;
  };
  chooseOption("#game-mode", setup.gameMode, fallback.gameMode);
  chooseOption("#savage-control-mode", setup.savageControlMode, fallback.savageControlMode);
  chooseOption("#dice-mode", setup.diceMode, fallback.diceMode);
  $("#dice-seed").value = Number.isFinite(Number(setup.diceSeed))
    ? Number(setup.diceSeed)
    : fallback.diceSeed;
  const playerCount = [2, 3].includes(Number(setup.playerCount))
    ? Number(setup.playerCount)
    : fallback.playerCount;
  $("#player-count").value = String(playerCount);
  playerSetupRows();
  for (let index = 0; index < playerCount; index += 1) {
    const playerFallback = defaultSetupConfiguration().players[index]
      ?? {
        name: `Player ${index + 1}`,
        controlMode: PLAYER_CONTROL_CONFIG.defaultMode,
        faction: factionOrder[index % factionOrder.length],
        squad: FACTIONS[factionOrder[index % factionOrder.length]].core.slice(0, 4),
      };
    const player = setup.players?.[index] ?? playerFallback;
    $(`[name="player-name-${index}"]`).value = player.name || playerFallback.name;
    chooseOption(
      `[name="player-control-${index}"]`,
      player.controlMode,
      playerFallback.controlMode,
    );
    chooseOption(
      `[name="player-faction-${index}"]`,
      player.faction,
      playerFallback.faction,
    );
    const faction = $(`[name="player-faction-${index}"]`).value;
    const squad = $(`[name="player-squad-${index}"]`);
    squad.innerHTML = squadOptions(faction);
    const requestedSquad = new Set(Array.isArray(player.squad) ? player.squad : []);
    let selected = 0;
    [...squad.options].forEach((option) => {
      option.selected = requestedSquad.has(option.value);
      if (option.selected) selected += 1;
    });
    if (!selected) {
      [...squad.options].forEach((option, optionIndex) => {
        option.selected = optionIndex < 4;
      });
    }
    $(`[data-squad-rail="${index}"]`).innerHTML = setupUnitCards(faction, index);
    bindSetupSquadControls(index);
  }
  renderGameModeDescription();
  renderSavageControlDescription();
  if (message) showMessage(message, "notice", 3500);
}

function saveLastSetupConfiguration(configuration) {
  try {
    localStorage.setItem(LAST_SETUP_KEY, JSON.stringify(configuration));
    updateLastSetupControl();
  } catch (error) {
    console.warn("Unable to save the previous Hexabbys setup.", error);
  }
}

function squadOptions(faction) {
  return FACTIONS[faction].core.map((id, index) =>
    `<option value="${id}" ${index < 4 ? "selected" : ""}>${UNITS[id].name} вЂ” Move ${UNITS[id].movement}</option>`).join("");
}

function factionGuide(faction) {
  return FACTIONS[faction].core.map((id) => {
    const card = UNITS[id];
    return `<article class="setup-unit">
      <h4>${card.name} <span>Move ${card.movementText}</span></h4>
      <p>${card.description || "No printed introduction available."}</p>
      ${card.skills.map((skill) => `<p><strong>${skill.name}:</strong> ${skill.description || "See its category rules."}</p>`).join("")}
      ${card.printedRules.map((rule) => `<p><strong>${rule.name}:</strong> ${rule.description}</p>`).join("")}
    </article>`;
  }).join("");
}

function beginGame() {
  const count = Number($("#player-count").value);
  const mode = $("#game-mode").value;
  const data = new FormData($("#setup-form"));
  const players = Array.from({ length: count }, (_, index) => {
    const faction = data.get(`player-faction-${index}`);
    const squadSelect = $(`[data-player-squad="${index}"]`);
    const squad = [...squadSelect.selectedOptions].map((option) => option.value);
    return {
      name: data.get(`player-name-${index}`),
      faction,
      squad,
      controlMode: data.get(`player-control-${index}`),
    };
  });
  const setup = captureSetupConfiguration();
  const game = new HexabbysEngine({
    players,
    scenario: mode === "testSandbox"
      ? createTestScenario(count, { mapSeed: Number($("#dice-seed").value) })
      : createSchematicScenario(count, { mapSeed: Number($("#dice-seed").value) }),
    seed: Number($("#dice-seed").value),
    diceMode: $("#dice-mode").value,
    autoDeploy: mode === "testSandbox",
    savageControlMode: $("#savage-control-mode").value,
  });
  gameSetup = setup;
  saveLastSetupConfiguration(setup);
  daiPaused = false;
  daiStepRequested = false;
  daiFailure = null;
  bindEngine(game);
  $("#setup-dialog").close();
  selectedUnitId = legalOwnedUnits()[0]?.id ?? null;
  selectedCellId = selectedUnit()?.cellId ?? null;
  fitBoard();
  render();
  persistGame();
  updateResumeControls();
}

function bindEngine(game) {
  unsubscribeEngine?.();
  engine = game;
  unsubscribeEngine = engine.subscribe((state) => {
    view = state;
    render();
    persistGame();
    scheduleDaiControl();
  });
}

function pendingDaiController() {
  const pending = view?.pending?.[0];
  if (pending?.type !== "savageChoice") return null;
  return view.players.find((player) => (
    player.id === pending.controllerId
    && isDaiPlayerControlMode(player.controlMode)
  )) ?? null;
}

function currentDaiPlayer() {
  const player = currentPlayer();
  return isDaiPlayerControlMode(player?.controlMode) ? player : null;
}

function daiProgressSignature(state) {
  return JSON.stringify({
    round: state.round,
    player: state.currentPlayerIndex,
    phase: state.phase,
    sequence: state.sequence,
    logCount: state.log.length,
    pending: state.pending,
    activation: state.activation?.id ?? null,
    winner: state.winner,
    draw: state.draw,
  });
}

function recoverDaiNoProgress(wasSavageDecision) {
  const state = engine.getView();
  const player = state.players[state.currentPlayerIndex];
  if (wasSavageDecision || !isDaiPlayerControlMode(player?.controlMode)) return false;
  if (state.phase === "activation" && state.activation) {
    engine.endActivation("Easy DAI recovery");
    return true;
  }
  if (state.phase === "chooseUnit") {
    engine.endPlayerTurn();
    return true;
  }
  if (state.phase === "deployment") {
    engine.autoDeployCurrentPlayer();
    return true;
  }
  return false;
}

function scheduleDaiControl() {
  if (!engine || !view || daiRunning || daiTimer || view.winner || view.draw) return;
  const pendingDai = pendingDaiController();
  const daiPlayer = currentDaiPlayer();
  const actionable = pendingDai
    || (daiPlayer && ["deployment", "chooseUnit", "activation"].includes(view.phase));
  if (!actionable) return;
  if (daiPaused && !daiStepRequested) return;
  if (view.scenario.mode === "testSandbox" && view.phase === "chooseUnit"
      && !engine.legalPrimaryUnits().length) return;
  daiTimer = window.setTimeout(() => {
    daiTimer = null;
    daiRunning = true;
    const wasSavageDecision = Boolean(pendingDaiController());
    const before = daiProgressSignature(engine.getView());
    try {
      const result = wasSavageDecision
        ? engine.resolveDaiSavageChoice()
        : engine.runCurrentDaiTurn();
      let after = daiProgressSignature(engine.getView());
      const recovered = before === after && recoverDaiNoProgress(wasSavageDecision);
      if (recovered) {
        after = daiProgressSignature(engine.getView());
      }
      if (((!wasSavageDecision && result === false && !recovered) || before === after)) {
        throw new Error(translate("dai.player.ui.noProgress"));
      }
      daiFailure = null;
      if (daiStepRequested) daiPaused = true;
    } catch (error) {
      const reason = error instanceof RuleError
        ? error.message
        : translate("dai.player.easy.stopped", { reason: error.message });
      daiPaused = true;
      daiFailure = {
        reason,
        timestamp: new Date().toISOString(),
        round: view.round,
        playerId: currentPlayer()?.id ?? null,
        phase: view.phase,
      };
      engine.recordAudit("dai.autoplay.error", daiFailure, translate("dai.player.ui.failure", { reason }));
      showMessage(translate("dai.player.ui.failure", { reason }), "error", DAI_UI_CONFIG.errorMessageMs);
      console.error("[Hexabbys DAI paused]", error);
    } finally {
      daiStepRequested = false;
      daiRunning = false;
      selectedUnitId = engine.legalPrimaryUnits()[0]?.id ?? null;
      selectedCellId = selectedUnit()?.cellId ?? null;
      render();
      if (!daiPaused) scheduleDaiControl();
    }
  }, DAI_UI_CONFIG.delayMs);
}

function persistGame() {
  if (!engine || !view) return;
  try {
    const exported = engine.exportGame();
    localStorage.setItem(SAVE_KEY, JSON.stringify({
      engine: exported,
      setup: gameSetup ?? setupFromSavedEngine(exported),
      ui: {
        selectedUnitId,
        selectedCellId,
        daiPaused,
        daiFailure,
      },
    }));
    persistAuditArchive(exported);
  } catch (error) {
    console.warn("Unable to save Hexabbys game.", error);
  }
}

function readSavedGameEnvelope() {
  try {
    return JSON.parse(localStorage.getItem(SAVE_KEY) ?? "null");
  } catch {
    return null;
  }
}

function updateResumeControls() {
  const saved = readSavedGameEnvelope();
  const state = saved?.engine?.state;
  const available = Boolean(state?.players?.length && state?.scenario);
  $("#resume-game").hidden = !available;
  $("#setup-resume-card").hidden = !available;
  if (!available) return false;
  const player = state.players[state.currentPlayerIndex];
  const scenarioName = state.scenario.name
    ?? (state.scenario.mode === "testSandbox" ? "Test Lab" : "Standard Hotseat");
  $("#resume-summary").textContent = `${scenarioName} В· Round ${state.round ?? 1} В· ${player?.name ?? "Game over"}`;
  return true;
}

function persistAuditArchive(exported) {
  const state = exported.state;
  const gameId = state.game?.id;
  if (!gameId) return;
  let archive;
  try {
    archive = JSON.parse(localStorage.getItem(AUDIT_ARCHIVE_KEY) ?? "null");
  } catch {
    archive = null;
  }
  const games = Array.isArray(archive?.games) ? archive.games : [];
  const record = {
    gameId,
    createdAt: state.game.createdAt,
    updatedAt: exported.savedAt,
    scenario: state.scenario,
    players: state.players.map(({ id, name, faction, controlMode }) => ({
      id, name, faction, controlMode,
    })),
    auditLog: state.auditLog ?? [],
  };
  const next = [record, ...games.filter((game) => game.gameId !== gameId)]
    .sort((a, b) => String(b.updatedAt).localeCompare(String(a.updatedAt)))
    .slice(0, AUDIT_ARCHIVE_GAMES);
  localStorage.setItem(AUDIT_ARCHIVE_KEY, JSON.stringify({ formatVersion: 1, games: next }));
}

function auditSelection(event, data = {}, message = "") {
  if (!engine) return;
  engine.recordAudit(event, data, message);
  persistGame();
}

function downloadAudit() {
  if (!engine) return;
  auditSelection("ui.audit.export", {}, "Current game audit exported.");
  const state = engine.getView();
  const payload = {
    formatVersion: 1,
    game: state.game,
    scenario: state.scenario,
    players: state.players.map(({ id, name, faction, controlMode }) => ({
      id, name, faction, controlMode,
    })),
    exportedAt: new Date().toISOString(),
    entries: engine.getAuditLog(),
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = `hexabbys-audit-${state.game?.id ?? "game"}.json`;
  document.body.append(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function restoreSavedGame() {
  let saved;
  try {
    saved = readSavedGameEnvelope();
    if (!saved?.engine) return false;
    const game = HexabbysEngine.fromSavedGame(saved.engine);
    gameSetup = isCompleteSetupConfiguration(saved.setup)
      ? saved.setup
      : setupFromSavedEngine(saved.engine);
    if (gameSetup) {
      saveLastSetupConfiguration(gameSetup);
      applySetupConfiguration(gameSetup);
    }
    const hasDai = game.state.players.some((player) =>
      isDaiPlayerControlMode(player.controlMode));
    daiPaused = typeof saved.ui?.daiPaused === "boolean"
      ? saved.ui.daiPaused
      : hasDai;
    daiStepRequested = false;
    daiFailure = saved.ui?.daiFailure ?? null;
    bindEngine(game);
    $("#savage-control-mode").value = view.options?.savageControlMode ?? "humanBoardRules";
    renderSavageControlDescription();
    selectedUnitId = view.units[saved.ui?.selectedUnitId]
      ? saved.ui.selectedUnitId
      : legalOwnedUnits()[0]?.id ?? null;
    selectedCellId = view.cells[saved.ui?.selectedCellId]
      ? saved.ui.selectedCellId
      : selectedUnit()?.cellId ?? null;
    $("#setup-dialog").close();
    fitBoard();
    render();
    updateResumeControls();
    showMessage(`Saved game restored В· Round ${view.round} В· ${currentPlayer()?.name ?? "game over"}`, "notice", 5000);
    return true;
  } catch (error) {
    console.warn("Unable to restore Hexabbys game.", error);
    localStorage.removeItem(SAVE_KEY);
    updateResumeControls();
    return false;
  }
}

function legalOwnedUnits() {
  if (!view) return [];
  const player = view.players[view.currentPlayerIndex];
  return Object.values(view.units).filter((unit) => unit.controllerId === player.id && unit.state !== "dead");
}

function currentPlayer() {
  return view?.players[view.currentPlayerIndex];
}

function selectedUnit() {
  return view?.units[selectedUnitId] ?? null;
}

function hexPoint(cell, size = 22) {
  return {
    x: size * Math.sqrt(3) * (cell.q + cell.r / 2),
    y: size * 1.5 * cell.r,
  };
}

function fitBoard() {
  if (!view) return;
  const points = Object.values(view.cells).map((cell) => hexPoint(cell));
  const minX = Math.min(...points.map((point) => point.x)) - 28;
  const maxX = Math.max(...points.map((point) => point.x)) + 28;
  const minY = Math.min(...points.map((point) => point.y)) - 28;
  const maxY = Math.max(...points.map((point) => point.y)) + 28;
  const rect = canvas.getBoundingClientRect();
  fit.scale = Math.min(rect.width / (maxX - minX), rect.height / (maxY - minY)) * .92;
  fit.offsetX = (rect.width - (minX + maxX) * fit.scale) / 2;
  fit.offsetY = (rect.height - (minY + maxY) * fit.scale) / 2;
  cameraInitialized = true;
}

function renderFitBoardControl() {
  const button = $("#fit-board");
  button.classList.toggle("active", fitBoardLocked);
  button.setAttribute("aria-pressed", String(fitBoardLocked));
  button.title = fitBoardLocked
    ? "Fit mode is on. The complete map stays visible and action focus is disabled."
    : "Fit mode is off. The camera follows active units and actions.";
  button.textContent = fitBoardLocked ? "Fit board В· on" : "Fit board";
  $("#focus-active").disabled = fitBoardLocked;
}

function disableFitBoardLock() {
  if (!fitBoardLocked) return;
  fitBoardLocked = false;
  renderFitBoardControl();
}

function zoomBoard(factor, clientX = null, clientY = null) {
  if (!view) return;
  disableFitBoardLock();
  const rect = canvas.getBoundingClientRect();
  const anchorX = clientX == null ? rect.width / 2 : clientX - rect.left;
  const anchorY = clientY == null ? rect.height / 2 : clientY - rect.top;
  const previous = fit.scale;
  const next = Math.min(CAMERA_CONFIG.maxScale, Math.max(CAMERA_CONFIG.minScale, previous * factor));
  fit.offsetX = anchorX - ((anchorX - fit.offsetX) / previous) * next;
  fit.offsetY = anchorY - ((anchorY - fit.offsetY) / previous) * next;
  fit.scale = next;
  cameraInitialized = true;
  drawBoard();
}

function focusCell(cellId, minimumScale = .9) {
  const cell = view?.cells[cellId];
  if (!cell) return;
  const rect = canvas.getBoundingClientRect();
  fit.scale = Math.min(CAMERA_CONFIG.maxScale, Math.max(fit.scale, minimumScale));
  const raw = hexPoint(cell);
  fit.offsetX = rect.width / 2 - raw.x * fit.scale;
  fit.offsetY = rect.height / 2 - raw.y * fit.scale;
  cameraInitialized = true;
  drawBoard();
}

function focusActiveUnit() {
  if (fitBoardLocked) return;
  const unit = view?.units[view.activation?.unitId ?? selectedUnitId]
    ?? legalOwnedUnits()[0];
  if (unit?.cellId) focusCell(unit.cellId);
  else fitBoard();
}

function resizeCanvas() {
  const rect = canvas.getBoundingClientRect();
  const ratio = Math.min(2, window.devicePixelRatio || 1);
  if (canvas.width !== Math.round(rect.width * ratio) || canvas.height !== Math.round(rect.height * ratio)) {
    canvas.width = Math.round(rect.width * ratio);
    canvas.height = Math.round(rect.height * ratio);
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
    if (!cameraInitialized) fitBoard();
  }
}

function polygonFor(cell, radius = 22.05) {
  const raw = hexPoint(cell);
  const center = { x: raw.x * fit.scale + fit.offsetX, y: raw.y * fit.scale + fit.offsetY };
  const scaledRadius = Math.max(7, radius * fit.scale);
  const points = Array.from({ length: 6 }, (_, index) => {
    const angle = Math.PI / 180 * (60 * index - 30);
    return { x: center.x + scaledRadius * Math.cos(angle), y: center.y + scaledRadius * Math.sin(angle) };
  });
  return { center, points, radius: scaledRadius };
}

function tracePolygon(points) {
  context.beginPath();
  points.forEach((point, index) => index ? context.lineTo(point.x, point.y) : context.moveTo(point.x, point.y));
  context.closePath();
}

function playerTokenColor(playerId) {
  const index = view.players.findIndex((player) => player.id === playerId);
  return playerColor[index >= 0 ? index % playerColor.length : 0];
}

function drawTokenBadge(x, y, text, fill, radius) {
  const badgeRadius = Math.max(6, radius * .38);
  context.beginPath();
  context.arc(x, y, badgeRadius, 0, Math.PI * 2);
  context.fillStyle = fill;
  context.fill();
  context.strokeStyle = "#151a16";
  context.lineWidth = 1.5;
  context.stroke();
  context.fillStyle = fill === "#d8ff59" || fill === "#f3c969" ? "#111" : "#fff";
  context.font = `900 ${Math.max(6, radius * (String(text).length > 1 ? .37 : .46))}px ui-sans-serif`;
  context.textAlign = "center";
  context.textBaseline = "middle";
  context.fillText(String(text), x, y);
}

function movementReach(unit) {
  if (!engine || !unit || declaration?.type !== "move") return new Set();
  try {
    return new Set(engine.movementOptions(unit.id, declaration.path).legalNext);
  } catch {
    return new Set();
  }
}

function neighborsOf(cell) {
  return DIRECTIONS.map(([dq, dr]) => view.cells[keyOf(cell.q + dq, cell.r + dr)]).filter(Boolean);
}

function leapReach() {
  if (!declaration?.path || declaration.skill?.resolver !== "piercingLeap") return new Set();
  if (declaration.path.length >= 5) return new Set();
  return new Set(neighborsOf(view.cells[declaration.path.at(-1)])
    .filter((cell) => cell.revealed)
    .map((cell) => cell.id));
}

function forcedMovementReach() {
  if (declaration?.skill?.resolver !== "daze" || !declaration.targetIds?.[0] || !declaration.path) return new Set();
  return new Set(engine.forcedMovementOptions(declaration.targetIds[0], declaration.path).legalNext);
}

function declarationBoardPreview() {
  const targetable = new Set();
  const affected = new Set();
  const destinations = new Set();
  if (!declaration || !selectedUnit()?.cellId) return { targetable, affected, destinations };
  const source = selectedUnit();
  const skill = declaration.skill;
  const spec = declaration.spec ?? {};
  let range = skill ? engine.skillRangeInfo(source.id, skill).effective : 0;
  if (declaration.type === "finish") range = 1;
  if (declaration.type === "faction") range = 3;
  if (spec.targetCell) {
    for (const cell of Object.values(view.cells)) {
      if (engine.inspectSkillTargetCell(source.id, skill, cell.id).legal) targetable.add(cell.id);
    }
  } else if ((spec.maxTargets ?? 0) > 0) {
    for (const unit of Object.values(view.units)) {
      if (!unit.cellId || unit.state === "dead") continue;
      if (engine.distance(source.cellId, unit.cellId) <= range) targetable.add(unit.cellId);
    }
  }
  if (spec.requiresDestination && declaration.skill?.resolver !== "daze") {
    for (const cell of Object.values(view.cells)) {
      if (!cell.revealed || cell.occupantId || TERRAIN[cell.terrain]?.impassable) continue;
      if (engine.distance(source.cellId, cell.id) <= range) destinations.add(cell.id);
    }
  }
  if (skill?.radius !== undefined) {
    const centerId = skill.resolver === "radiusAttack"
      ? declaration.targetCellId ?? view.units[declaration.targetIds?.[0]]?.cellId
      : source.cellId;
    if (centerId) {
      for (const cell of Object.values(view.cells)) {
        if (cell.revealed && engine.distance(centerId, cell.id) <= skill.radius) affected.add(cell.id);
      }
    }
  }
  return { targetable, affected, destinations };
}

function drawBoard() {
  resizeCanvas();
  const rect = canvas.getBoundingClientRect();
  context.clearRect(0, 0, rect.width, rect.height);
  polygons = [];
  if (!view) return;
  const unit = selectedUnit();
  const reachable = declaration?.type === "move"
    ? movementReach(unit)
    : declaration?.skill?.resolver === "daze" ? forcedMovementReach() : leapReach();
  const preview = declarationBoardPreview();

  for (const cell of Object.values(view.cells)) {
    const polygon = polygonFor(cell);
    polygons.push({ cellId: cell.id, ...polygon });
    tracePolygon(polygon.points);
    context.fillStyle = cell.revealed ? terrainColor[cell.terrain] ?? "#c9c5b5" : "#202820";
    context.fill();
    const cellInspection = engine.cellEffects(cell.id, unit?.id ?? null);
    if (cellInspection?.auras?.length) {
      tracePolygon(polygon.points);
      context.fillStyle = cellInspection.auras.some((aura) =>
        ["jammingField", "noMelee"].includes(aura.type))
        ? "rgba(168,140,255,.24)"
        : "rgba(255,107,69,.18)";
      context.fill();
    }
    if (preview.affected.has(cell.id)) {
      tracePolygon(polygon.points);
      context.fillStyle = "rgba(255,107,69,.42)";
      context.fill();
    }
    context.lineWidth = cell.tileType === "start" ? 1.5 : 1;
    context.strokeStyle = cell.tileType === "start" ? "#697b65" : "#3c483e";
    if (view.phase === "deployment" && cell.startPlayer === view.currentPlayerIndex) {
      context.strokeStyle = "#d8ff59";
      context.lineWidth = 2.5;
    }
    if (reachable.has(cell.id)) {
      context.strokeStyle = "#63dbe5";
      context.lineWidth = 3;
    }
    if (preview.targetable.has(cell.id)) {
      context.strokeStyle = "#a88cff";
      context.lineWidth = 3;
    }
    if (preview.destinations.has(cell.id)) {
      context.strokeStyle = "#63dbe5";
      context.lineWidth = 3;
    }
    if (declaration?.destinationId === cell.id) {
      context.strokeStyle = "#d8ff59";
      context.lineWidth = 4;
    }
    if (selectedCellId === cell.id) {
      context.strokeStyle = "#d8ff59";
      context.lineWidth = 4;
    }
    if (cell.revealed) context.stroke();
    if (cell.revealed && polygon.radius > 11) {
      context.fillStyle = "rgba(10,14,11,.65)";
      context.font = `${Math.max(7, 8 * fit.scale)}px ui-sans-serif`;
      context.textAlign = "center";
      context.fillText(cell.localLabel ?? cell.id, polygon.center.x, polygon.center.y + polygon.radius * .65);
    }
  }

  drawTileOutlines();

  if (declaration?.path?.length > 1) {
    const pathPoints = declaration.path.map((cellId) => polygons.find((entry) => entry.cellId === cellId)?.center).filter(Boolean);
    context.beginPath();
    pathPoints.forEach((point, index) => index ? context.lineTo(point.x, point.y) : context.moveTo(point.x, point.y));
    context.strokeStyle = "#d8ff59";
    context.lineWidth = Math.max(3, 5 * fit.scale);
    context.lineCap = "round";
    context.lineJoin = "round";
    context.stroke();
    pathPoints.forEach((point, index) => {
      context.beginPath();
      context.arc(point.x, point.y, Math.max(7, 9 * fit.scale), 0, Math.PI * 2);
      context.fillStyle = index === 0 ? "#fff" : "#d8ff59";
      context.fill();
      context.fillStyle = "#111";
      context.font = `800 ${Math.max(8, 9 * fit.scale)}px ui-sans-serif`;
      context.textAlign = "center";
      context.textBaseline = "middle";
      context.fillText(String(index), point.x, point.y);
    });
  }

  for (const unitEntry of Object.values(view.units)) {
    if (!unitEntry.cellId || unitEntry.state === "dead") continue;
    const polygon = polygons.find((entry) => entry.cellId === unitEntry.cellId);
    if (!polygon) continue;
    const radius = Math.max(5, polygon.radius * .55);
    context.beginPath();
    context.arc(polygon.center.x, polygon.center.y, radius, 0, Math.PI * 2);
    context.fillStyle = factionColor[unitEntry.origin === "savage" ? "savages" : unitEntry.faction];
    context.fill();
    const foreignControlled = unitEntry.controllerId !== unitEntry.ownerId;
    context.lineWidth = unitEntry.id === selectedUnitId ? 4 : foreignControlled ? 4 : 2;
    context.strokeStyle = unitEntry.id === selectedUnitId
      ? "#fff"
      : foreignControlled ? playerTokenColor(unitEntry.controllerId) : "#151a16";
    context.stroke();
    context.fillStyle = "#111";
    context.font = `900 ${Math.max(7, radius * .68)}px ui-sans-serif`;
    context.textAlign = "center";
    context.textBaseline = "middle";
    const initials = UNITS[unitEntry.type].name.split(/\s+/).map((part) => part[0]).join("").slice(0, 2);
    context.fillText(initials, polygon.center.x, polygon.center.y);
    if (unitEntry.trophies?.length) {
      const badgeX = polygon.center.x + radius * .72;
      const badgeY = polygon.center.y - radius * .72;
      drawTokenBadge(badgeX, badgeY, unitEntry.trophies.length, "#f3c969", radius);
    }
    const inspection = engine.unitStatus(unitEntry.id);
    const markerPositions = [
      [-.72, -.72],
      [-.72, .72],
      [.72, .72],
      [-1.02, 0],
      [0, 1.02],
    ];
    const visibleMarkers = inspection?.markers?.slice(0, markerPositions.length) ?? [];
    visibleMarkers.forEach((marker, index) => {
      const [dx, dy] = markerPositions[index];
      drawTokenBadge(
        polygon.center.x + radius * dx,
        polygon.center.y + radius * dy,
        marker.code,
        marker.color === "controller" ? playerTokenColor(marker.playerId) : marker.color,
        radius,
      );
    });
    const hiddenMarkerCount = (inspection?.markers?.length ?? 0) - visibleMarkers.length;
    if (hiddenMarkerCount > 0) {
      drawTokenBadge(
        polygon.center.x,
        polygon.center.y + radius * 1.02,
        `+${hiddenMarkerCount}`,
        "#697b65",
        radius,
      );
    }
    if (unitEntry.state === "wounded") {
      context.beginPath();
      context.moveTo(polygon.center.x - radius, polygon.center.y + radius);
      context.lineTo(polygon.center.x + radius, polygon.center.y - radius);
      context.strokeStyle = "#a91010";
      context.lineWidth = 4;
      context.stroke();
    }
    if (declaration?.targetIds?.includes(unitEntry.id)) {
      context.beginPath();
      context.arc(polygon.center.x, polygon.center.y, radius + 5, 0, Math.PI * 2);
      context.strokeStyle = "#d8ff59";
      context.lineWidth = 3;
      context.stroke();
    }
  }
}

function drawTileOutlines() {
  const edgeForDirection = [[0, 1], [5, 0], [4, 5], [3, 4], [2, 3], [1, 2]];
  const queuedExploration = new Set(engine.explorationPreview().tileIds);
  for (const tile of Object.values(view.tiles)) {
    const tileCells = tile.cellIds.map((id) => view.cells[id]).filter(Boolean);
    const tileCellIds = new Set(tile.cellIds);
    context.beginPath();
    for (const cell of tileCells) {
      const polygon = polygons.find((entry) => entry.cellId === cell.id);
      if (!polygon) continue;
      DIRECTIONS.forEach(([dq, dr], directionIndex) => {
        if (tileCellIds.has(keyOf(cell.q + dq, cell.r + dr))) return;
        const [from, to] = edgeForDirection[directionIndex];
        context.moveTo(polygon.points[from].x, polygon.points[from].y);
        context.lineTo(polygon.points[to].x, polygon.points[to].y);
      });
    }
    context.strokeStyle = tile.faceDown ? "#778477" : tile.tileType === "start" ? "#9bac95" : "#4a584b";
    if (view.lastExploration?.includes(tile.id)) context.strokeStyle = "#f3c969";
    if (queuedExploration.has(tile.id)) context.strokeStyle = "#ff9f43";
    if (view.phase === "deployment" && tile.startPlayer === view.currentPlayerIndex) context.strokeStyle = "#d8ff59";
    context.lineWidth = Math.max(1.5, (tile.faceDown ? 3 : 2) * fit.scale);
    context.lineJoin = "round";
    context.stroke();

    if (tile.faceDown) {
      const centers = tileCells.map((cell) => polygons.find((entry) => entry.cellId === cell.id)?.center).filter(Boolean);
      const center = {
        x: centers.reduce((sum, point) => sum + point.x, 0) / centers.length,
        y: centers.reduce((sum, point) => sum + point.y, 0) / centers.length,
      };
      context.fillStyle = "#aeb8aa";
      context.textAlign = "center";
      context.textBaseline = "middle";
      context.font = `800 ${Math.max(9, 13 * fit.scale)}px ui-sans-serif`;
      context.fillText("?", center.x, center.y - 3);
      context.font = `600 ${Math.max(7, 8 * fit.scale)}px ui-sans-serif`;
      context.fillText(tile.id, center.x, center.y + Math.max(10, 14 * fit.scale));
    }
  }
}

function render() {
  if (!view) return;
  const player = currentPlayer();
  $("#round-label").textContent = `Round ${view.round}`;
  $("#player-label").textContent = player?.name ?? "Game over";
  $("#player-label").style.color = factionColor[player?.faction] ?? "#fff";
  $("#phase-label").textContent = view.phase.replace(/([A-Z])/g, " $1");
  renderSequence();
  renderUnit();
  renderCellInfo();
  renderActions();
  renderTestLab();
  renderInspectorTabs();
  renderLog();
  renderDaiControls();
  if (fitBoardLocked) fitBoard();
  renderFitBoardControl();
  drawBoard();
  const autoFocusKey = `${view.currentPlayerIndex}:${view.phase}:${view.activation?.unitId ?? ""}`;
  if (!fitBoardLocked && cameraInitialized && autoFocusKey !== lastAutoFocusKey && view.activation?.unitId) {
    lastAutoFocusKey = autoFocusKey;
    focusCell(view.units[view.activation.unitId]?.cellId, .72);
  }
  const playerIsDai = Boolean(currentDaiPlayer());
  $("#end-activation").disabled = !view.activation || playerIsDai;
  $("#end-turn").disabled = !["chooseUnit", "activation"].includes(view.phase) || playerIsDai;
  const factionInfo = factionAbilityInfo[FACTIONS[player?.faction]?.ability];
  $("#faction-action").textContent = factionInfo?.name ?? "Faction ability";
  $("#faction-action").title = factionInfo?.description ?? "";
  $("#faction-action").disabled = !["chooseUnit"].includes(view.phase) || player?.factionUsedThisTurn || playerIsDai;
  $("#end-turn").textContent = view.phase === "activation"
    ? "Finish Player Turn now в†’ reveal"
    : "Finish Player Turn в†’ reveal & hand off";
  const isTestLab = view.scenario.mode === "testSandbox";
  $("h1").textContent = isTestLab ? "Test Lab" : "Standard Hotseat";
  $("#lab-tab").hidden = !isTestLab;
  if (view.winner || view.draw) {
    const winner = view.players.find((entry) => entry.id === view.winner);
    $("#board-prompt").textContent = view.draw ? "The game ends in a draw." : `${winner.name} wins the expedition.`;
  }
  persistGame();
}

function renderInspectorTabs() {
  const testLabAvailable = view?.scenario.mode === "testSandbox";
  if (!testLabAvailable && activeInspectorTab === "lab") activeInspectorTab = "inspect";
  document.querySelectorAll("[data-inspector-tab]").forEach((button) => {
    const active = button.dataset.inspectorTab === activeInspectorTab;
    button.classList.toggle("active", active);
    button.setAttribute("aria-selected", String(active));
  });
  document.querySelectorAll("[data-inspector-pane]").forEach((pane) => {
    pane.hidden = pane.dataset.inspectorPane !== activeInspectorTab;
  });
}

function renderDaiControls() {
  const root = $("#dai-controls");
  const hasDai = view.players.some((player) =>
    isDaiPlayerControlMode(player.controlMode));
  root.hidden = !hasDai;
  if (!hasDai) return;
  const activeDai = pendingDaiController() ?? currentDaiPlayer();
  const status = daiFailure
    ? translate("dai.player.ui.failure", { reason: daiFailure.reason })
    : daiPaused
      ? translate("dai.player.ui.paused")
      : activeDai
        ? translate("dai.player.ui.running")
        : translate("dai.player.ui.waiting", { player: currentPlayer()?.name ?? "game over" });
  $("#dai-status").textContent = status;
  $("#dai-toggle").textContent = translate(daiPaused ? "dai.player.ui.resume" : "dai.player.ui.pause");
  $("#dai-step").textContent = translate("dai.player.ui.step");
  $("#dai-step").disabled = daiRunning || !activeDai || Boolean(view.winner || view.draw);
  $("#dai-failure").textContent = daiFailure
    ? `${daiFailure.timestamp} В· Round ${daiFailure.round} В· ${daiFailure.phase}`
    : "";
}

function renderSequence() {
  const preview = engine.explorationPreview();
  const activatedNames = (view.activatedThisTurn ?? [])
    .map((id) => UNITS[view.units[id]?.type]?.name)
    .filter(Boolean);
  const remainingNames = engine.legalPrimaryUnits()
    .map((unit) => UNITS[unit.type]?.name)
    .filter(Boolean);
  const guides = {
    deployment: `<p><strong>Deployment:</strong> place every selected token on the highlighted Starting Tile, then confirm.</p>`,
    chooseUnit: `<p><strong>Choose an unactivated unit.</strong> Every eligible unit you control may complete one Activation this Player Turn, in any order. You may finish the Player Turn early.</p>
      <p class="unit-meta">Completed: ${activatedNames.join(", ") || "none"} В· Still available: ${remainingNames.join(", ") || "none"}</p>`,
    activation: `<p><strong>Unit Activation:</strong> use this unit's legal Movement, Buffs, skills, trophies, or Pass. When its Activation finishes, select another unactivated unit or finish the Player Turn.</p>`,
    exploration: `<p><strong>Exploration:</strong> revealing every face-down Map Tile adjacent to a non-Savage unit controlled by the player who just finished.</p>`,
    savage: `<p><strong>Savage Step:</strong> newly revealed and scheduled Savages resolve their mandatory activations.</p>`,
    gameOver: `<p><strong>Game over.</strong></p>`,
  };
  $("#phase-guide").className = "phase-guide";
  $("#phase-guide").innerHTML = guides[view.phase] ?? `<p><strong>${view.phase}.</strong></p>`;
  if (["activation", "chooseUnit"].includes(view.phase)) {
    const adjacentNames = preview.adjacentUnitIds.map((id) => UNITS[view.units[id]?.type]?.name).filter(Boolean);
    $("#phase-guide").insertAdjacentHTML("beforeend", `<div class="exploration-preview">
      Units touching hidden tiles: ${adjacentNames.join(", ") || "none"}.<br>
      Exploration queued at Player Turn finish: ${preview.tileIds.join(", ") || "no adjacent hidden tile"}.
    </div>`);
  }
  const recentActions = (view.log ?? []).slice(-3).reverse();
  $("#recent-actions").innerHTML = recentActions.length
    ? `<strong>Latest resolved actions</strong>${recentActions.map((entry, index) =>
      `<p><span>${entry.timestamp
        ? new Date(entry.timestamp).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" })
        : "legacy"} В· R${entry.round}</span><b>${index === 0 ? "LAST В· " : ""}</b>${entry.message}</p>`).join("")}`
    : "<p>No public actions resolved yet.</p>";
  if (!view.lastRoll) {
    $("#dice-display").className = "dice-display empty";
    $("#dice-display").textContent = "No dice rolled yet. Every roll will appear here before its effect resolves.";
    return;
  }
  const roll = view.lastRoll;
  const group = (view.rollHistory ?? []).filter((entry) =>
    roll.groupId ? entry.groupId === roll.groupId : entry.id === roll.id);
  const successes = group.filter((entry) => entry.success === true).length;
  $("#dice-display").className = "dice-display";
  $("#dice-display").innerHTML = `
    <div class="dice-head"><strong><svg><use href="#icon-dice"></use></svg>${roll.skillName}</strong>
      <span class="roll-summary">${group.length > 1 ? `${successes}/${group.length} affected` : roll.success == null ? "resolved" : roll.success ? "hit" : "miss"}</span>
    </div>
    <div class="roll-target-list">${group.map((entry) => `
      <div class="roll-target ${entry.success === false ? "miss" : entry.success === true ? "hit" : ""}">
        <span><strong>${entry.targetName ?? entry.sourceName}</strong><small>${entry.targetName ? `${entry.sourceName} в†’ target` : "skill roll"}</small></span>
        <span class="roll-math">d6 <b>${entry.natural}</b>${entry.reroll ? ` в†’ <b>${entry.reroll}</b>` : ""}${entry.modifier ? ` ${entry.modifier > 0 ? "+" : "в€’"} ${Math.abs(entry.modifier)}` : ""}</span>
        <span class="die-result">${entry.final}</span>
        <span class="roll-outcome">${entry.success == null ? "resolved" : entry.success ? "HIT" : "MISS"}${entry.required ? `<small>needs ${entry.required}+</small>` : ""}</span>
      </div>`).join("")}</div>`;
}

function renderUnit() {
  const unit = selectedUnit();
  if (!unit) {
    $("#unit-detail").className = "unit-detail empty";
    $("#unit-detail").textContent = "No unit selected.";
    return;
  }
  const card = UNITS[unit.type];
  const owner = view.players.find((player) => player.id === unit.ownerId);
  const controller = view.players.find((player) => player.id === unit.controllerId);
  const inspection = engine.unitStatus(unit.id);
  const eligibility = engine.activationEligibility(unit.id);
  const carriedTrophies = engine.trophyOptions(unit.id);
  const activation = view.activation?.unitId === unit.id ? view.activation : null;
  const controlStatuses = inspection.statuses.filter((status) =>
    ["control", "parasitismHost"].includes(status.type));
  const visibleRelationships = inspection.relationships.filter((relationship) =>
    relationship.type !== "controller");
  const foreignControlled = unit.controllerId != null && unit.controllerId !== unit.ownerId;
  const ruleControlled = controlStatuses.length > 0;
  $("#unit-detail").className = "unit-detail";
  $("#unit-detail").innerHTML = `
    <div class="unit-name"><h3>${card.name}${unit.body ? ` В· body ${unit.body}` : ""}</h3><strong>${unit.state}</strong></div>
    <p class="unit-description">${card.description}</p>
    <div class="unit-meta">${card.faction} В· ${card.origin} В· Move ${card.movementText}<br>
      Owner: ${owner?.name ?? "deck"} В· Controller: ${controller?.name ?? "uncontrolled"} В· Cell: ${unit.cellId ?? "off-board"}<br>
      Skip: ${unit.skipMarkers} В· Carried trophies: ${carriedTrophies.length}
    </div>
    ${(foreignControlled || ruleControlled) ? `<div class="control-provenance ${controlStatuses.length ? "" : "invalid"}">
      <strong>${translate("engine.ui.activationAuthority", {
        controller: controller?.name ?? "uncontrolled",
        owner: owner?.name ?? "deck",
      })}</strong>
      ${controlStatuses.length
        ? controlStatuses.map((status) => effectHtml(status)).join("")
        : `<p>${translate("engine.ui.invalidControl")}</p>`}
    </div>` : ""}
    ${visibleRelationships.length ? `<div class="relationship-list">
      <strong>${translate("engine.ui.relationshipSection")}</strong>
      ${visibleRelationships.map((relationship) => `<article>
        <span class="relationship-marker" style="--marker-color:${relationship.marker?.color ?? "#9c68b6"}">${relationship.marker?.code ?? "R"}</span>
        <div><strong>${relationship.name}</strong><p>${relationship.description}</p></div>
      </article>`).join("")}
    </div>` : ""}
    <div class="activation-eligibility ${eligibility.legal ? "available" : "blocked"}">
      <strong>${eligibility.isActive
        ? translate("engine.activation.activeNow")
        : eligibility.legal
          ? translate("engine.activation.available")
          : "Normal Activation unavailable"}</strong>
      ${eligibility.reasons.map((reason) => `<p>${reason}</p>`).join("")}
      ${eligibility.lastActivation ? `<p>${translate("engine.activation.lastNormal", {
        round: eligibility.lastActivation.round,
        kind: eligibility.lastActivation.immediate ? "Immediate Activation" : "Normal Activation",
        reason: eligibility.lastActivation.reason,
      })}</p>` : ""}
      ${eligibility.lastForcedAction ? `<p>${translate("engine.activation.lastForced", {
        message: eligibility.lastForcedAction.message,
      })}</p>` : ""}
      ${eligibility.lastControlChange ? `<p>${translate("engine.activation.lastControl", {
        message: eligibility.lastControlChange.message,
      })}</p>` : ""}
    </div>
    ${carriedTrophies.length ? `<div class="carried-trophies">
      <strong>Carried trophies and granted abilities</strong>
      ${carriedTrophies.map((trophy) => `<article>
        <h4>${trophy.name} trophy ${trophy.usableNow ? "<span>usable now</span>" : ""}</h4>
        ${trophy.effects.map((effect) => `<details open>
          <summary>${effect.type === "substance" ? "Substance" : "Totem"}: <strong>${effect.name}</strong>${effect.value ? ` В· value ${effect.value}` : ""}</summary>
          <p>${effect.description}</p>
          ${(effect.additionalRules ?? []).map((rule) => `<p>${rule}</p>`).join("")}
        </details>`).join("")}
      </article>`).join("")}
    </div>` : `<p class="unit-meta">Carried trophies: none.</p>`}
    ${card.trophies.length ? `<div class="trophy-reward">
      <strong>Trophy gained by defeating this unit</strong>
      ${card.trophies.map((trophy) => `<details>
        <summary>${trophy.type === "substance" ? "Substance" : "Totem"}: <strong>${trophy.name}</strong>${trophy.value ? ` В· value ${trophy.value}` : ""}</summary>
        <p>${trophy.description}</p>
      </details>`).join("")}
    </div>` : `<p class="unit-meta">Defeating this unit still awards its Unit Card as a trophy, but no printed trophy effects are currently documented.</p>`}
    ${(inspection.statuses.length || activation) ? `<div class="status-list">
      ${activation ? `<div class="status-item buff"><strong>Active now</strong> В· Movement ${card.movement + activation.movementBonus}${activation.rangedRangeBonus ? ` В· Ranged Range +${activation.rangedRangeBonus}` : ""}${activation.ignoreBind ? " В· ignores Bind" : ""}${activation.extraSkill ? " В· extra printed skill available" : ""}</div>` : ""}
      ${(activation?.grants ?? []).map((grant) => `<div class="status-item buff">
        <strong>${grant.name}</strong><br><span class="unit-meta">${[
          grant.kind === "trophy"
            ? translate("engine.ui.grantByTrophy", { trophy: grant.trophyName })
            : translate("engine.ui.grantBySkill"),
          grant.movementBonus ? translate("engine.ui.grantMovement", { amount: grant.movementBonus }) : "",
          grant.rangedRangeBonus ? translate("engine.ui.grantRange", { amount: grant.rangedRangeBonus }) : "",
          grant.ignoreBind ? translate("engine.ui.grantIgnoreBind") : "",
          grant.extraSkill ? translate("engine.ui.grantExtraSkill") : "",
          grant.nextRoll ? translate("engine.ui.grantNextRoll", { amount: grant.nextRoll }) : "",
          grant.reroll ? translate("engine.ui.grantReroll") : "",
        ].filter(Boolean).join(" В· ")}</span>
      </div>`).join("")}
      ${inspection.statuses.map((effect) => effectHtml(effect)).join("")}
    </div>` : `<p class="unit-meta">Effects: none</p>`}
    ${inspection.copiedSkills.length ? `<div class="granted-skills">
      <strong>${translate("engine.ui.grantedSkillSection")}</strong>
      ${inspection.copiedSkills.map((entry) => `<article>
        <p><strong>${entry.skill.name}</strong> В· ${[
          entry.donorName ? translate("engine.ui.copiedFrom", { unit: entry.donorName }) : "",
          entry.grantedBySkillName ? translate("engine.ui.grantedBy", { skill: entry.grantedBySkillName }) : "",
          entry.provenance?.kind === "trophy"
            ? translate("engine.ui.fromTrophy", { trophy: entry.provenance.trophyName })
            : "",
          entry.expiryText,
        ].filter(Boolean).join(" В· ")}</p>
        ${skillRuleHtml(entry.skill)}
      </article>`).join("")}
    </div>` : ""}
    <div class="skill-list">
      ${card.skills.map((skill) => skillRuleHtml(skill)).join("")}
      ${card.printedRules.map((rule) => printedRuleHtml(rule)).join("")}
    </div>`;
}

function renderCellInfo() {
  const unitCellId = selectedUnit()?.cellId ?? null;
  const cell = view.cells[selectedCellId ?? unitCellId];
  if (!cell) {
    $("#cell-detail").className = "cell-detail empty";
    $("#cell-detail").textContent = "Click a revealed hex to inspect its landscape or facility.";
    return;
  }
  const tile = view.tiles[cell.tileId];
  if (!cell.revealed) {
    $("#cell-detail").className = "cell-detail";
    $("#cell-detail").innerHTML = `<h3>Hidden Map Tile</h3><p>Terrain remains unknown until this tile is revealed by Exploration.</p>`;
    return;
  }
  const terrain = TERRAIN[cell.terrain] ?? TERRAIN.plain;
  const inspection = engine.cellEffects(cell.id, selectedUnit()?.id ?? null);
  const rules = [
    terrain.impassable ? "Impassable" : `Movement cost ${terrain.moveCost ?? 1}`,
    terrain.blocksSight ? "Blocks Line of Sight" : "",
    terrain.meleeRoll ? `Melee rolls +${terrain.meleeRoll}` : "",
    terrain.rangedRange ? `Ranged Range +${terrain.rangedRange}` : "",
    terrain.distortionRoll ? `Distortion rolls +${terrain.distortionRoll}` : "",
    terrain.summoningRoll ? `Summoning rolls +${terrain.summoningRoll}` : "",
    terrain.spawnSavage ? "Spawns one Savage when revealed" : "",
  ].filter(Boolean);
  $("#cell-detail").className = "cell-detail";
  $("#cell-detail").innerHTML = `
    <div class="unit-name"><h3>${terrain.name}</h3><strong>${terrain.kind}</strong></div>
    <p>${terrain.description}</p>
    <p class="unit-meta">Tile: ${tile?.faceName ?? cell.tileId} В· Hex: ${cell.localLabel ?? cell.id}<br>${rules.join(" В· ")}</p>
    ${inspection.auras.length ? `<div class="status-list">${inspection.auras.map((effect) => effectHtml(effect)).join("")}</div>` : ""}
    ${inspection.effects.length ? `<div class="status-list">${inspection.effects.map((effect) => effectHtml(effect)).join("")}</div>` : ""}
    ${inspection.restrictions.length ? `<div class="cell-restrictions"><strong>Selection / entry restrictions</strong>${inspection.restrictions.map((reason) => `<p>${reason}</p>`).join("")}</div>` : ""}`;
}

function effectHtml(effect) {
  const source = view.units[effect.sourceId];
  const sourceName = effect.sourceName ?? (source ? UNITS[source.type].name : null);
  const positive = (effect.modifier ?? 0) > 0 || ["nextRoll", "intangible"].includes(effect.type);
  const negative = (effect.modifier ?? 0) < 0 ||
    ["skip", "paralyzed", "wounded", "dead", "noMelee", "vacuum", "marked", "controlDelay", "jammingField", "quagmire"].includes(effect.type);
  const details = [
    effect.description ?? "",
    effect.modifier ? `${effect.modifier > 0 ? "+" : ""}${effect.modifier} to rolls` : "",
    effect.range ? `Range tether ${effect.range}` : "",
    effect.durationText ?? effect.duration ?? "",
    effect.provenanceText ?? "",
    sourceName ? `source: ${sourceName}` : "",
    ...(effect.sources ?? []).map((entry) => [
      entry.name ?? "",
      entry.provenanceText ?? "",
      entry.sourceName ? `source: ${entry.sourceName}` : "",
    ].filter(Boolean).join(" В· ")),
  ].filter(Boolean).join(" В· ");
  return `<div class="status-item ${positive ? "buff" : negative ? "debuff" : ""}">
    <strong>${effect.name ?? effect.type}</strong><br><span class="unit-meta">${details}</span>
  </div>`;
}

function renderActions() {
  const unit = selectedUnit();
  const pending = view.pending?.[0];
  if (pending?.type === "savageChoice" && pendingDaiController()) {
    $("#actions").innerHTML = `<p class="deployment-help"><strong>${translate("dai.player.easy.pendingSavage")}</strong></p>`;
    $("#declaration").hidden = true;
    return;
  }
  if (pending?.type === "savageChoice") {
    const controller = view.players.find((player) => player.id === pending.controllerId);
    const savage = view.units[pending.savageId];
    const revealingPlayer = view.players.find((player) => player.id === savage?.revealingPlayerId);
    $("#actions").innerHTML = `
      <p class="deployment-help"><strong>${controller?.name ?? "Temporary controller"}:</strong> ${pending.prompt}</p>
      <div class="savage-explanation">
        <strong>Why Movement is unavailable</strong>
        <p>This Savage can currently use a hostile skill against a closest legal enemy, so it must attack. A natural Savage moves automatically toward a nearest enemy only when no hostile skill has a legal target.</p>
        <p>Schedule: it activates now in ${revealingPlayer?.name ?? "the revealing player"}'s Savage Step, and on later rounds after that same player's Player Turn. It cannot leave ${savage?.spawnTileId ?? "its spawn tile"}.</p>
      </div>
      ${pending.choices.map((choice, index) =>
        `<button type="button" data-savage-choice="${index}"><strong>${choice.label}</strong><small class="unit-meta">mandatory Savage action</small></button>`).join("")}`;
    $("#actions").querySelectorAll("[data-savage-choice]").forEach((button) => {
      button.addEventListener("click", () => {
        callEngine(() => engine.resolveSavageChoice(Number(button.dataset.savageChoice)));
        selectedUnitId = legalOwnedUnits()[0]?.id ?? null;
        selectedCellId = selectedUnit()?.cellId ?? null;
        if (!view.pending.length && view.phase !== "gameOver" && !currentDaiPlayer()) {
          $("#handoff-name").textContent = `Pass to ${currentPlayer().name}`;
          $("#handoff-dialog").showModal();
        }
        render();
      });
    });
    $("#declaration").hidden = true;
    return;
  }
  if (currentDaiPlayer() && ["deployment", "chooseUnit", "activation"].includes(view.phase)) {
    $("#actions").innerHTML = `<p class="deployment-help"><strong>${translate("dai.player.easy.resolving", {
      player: currentPlayer().name,
    })}</strong></p>`;
    $("#declaration").hidden = true;
    return;
  }
  if (view.phase === "deployment") {
    const deploymentUnits = engine.legalDeploymentUnits();
    const deploymentCells = Object.values(view.cells)
      .filter((cell) => cell.startPlayer === view.currentPlayerIndex && !cell.occupantId)
      .sort((a, b) => a.localLabel.localeCompare(b.localLabel, undefined, { numeric: true }));
    $("#actions").innerHTML = `
      <p class="deployment-help">Select a token, then click any empty hex on ${currentPlayer().name}'s highlighted Starting Tile. Click another hex to reposition it.</p>
      ${deploymentUnits.map((entry) => `
        <button type="button" class="${entry.id === selectedUnitId ? "active" : ""}" data-deploy-unit="${entry.id}">
          <strong>${UNITS[entry.type].name}${entry.body ? ` В· body ${entry.body}` : ""}</strong>
          <small class="unit-meta">${entry.cellId ? `Placed on ${view.cells[entry.cellId].localLabel}` : "Not placed"}</small>
        </button>`).join("")}
      <p class="deployment-help"><strong>Accessible placement:</strong> choose an empty Starting Tile cell below.</p>
      <div class="deployment-cell-list">${deploymentCells.map((cell) =>
        `<button type="button" data-deploy-cell="${cell.id}">${cell.localLabel}</button>`).join("")}</div>
      <button type="button" class="primary" id="confirm-deployment">Confirm deployment</button>`;
    $("#actions").querySelectorAll("[data-deploy-unit]").forEach((button) => {
      button.addEventListener("click", () => {
        selectedUnitId = button.dataset.deployUnit;
        selectedCellId = view.units[selectedUnitId]?.cellId ?? null;
        declaration = null;
        render();
      });
    });
    $("#actions").querySelectorAll("[data-deploy-cell]").forEach((button) => {
      button.addEventListener("click", () => {
        const unit = selectedUnit();
        if (!unit) return showError("Select one of your squad tokens first.");
        callEngine(() => engine.deployUnit(unit.id, button.dataset.deployCell));
        selectedUnitId = engine.legalDeploymentUnits().find((entry) => !entry.cellId)?.id ?? unit.id;
        selectedCellId = view.units[selectedUnitId]?.cellId ?? button.dataset.deployCell;
        render();
      });
    });
    $("#confirm-deployment").addEventListener("click", () => {
      const previousPlayerId = currentPlayer().id;
      callEngine(() => engine.confirmDeployment());
      if (view.phase === "deployment" && currentPlayer().id !== previousPlayerId) {
        selectedUnitId = engine.legalDeploymentUnits().find((entry) => !entry.cellId)?.id ?? engine.legalDeploymentUnits()[0]?.id;
        selectedCellId = selectedUnit()?.cellId ?? null;
        if (!currentDaiPlayer()) {
          $("#handoff-name").textContent = `Pass to ${currentPlayer().name} for deployment`;
          $("#handoff-dialog").showModal();
        }
      } else {
        selectedUnitId = legalOwnedUnits()[0]?.id ?? null;
        selectedCellId = selectedUnit()?.cellId ?? null;
      }
      render();
    });
    $("#declaration").hidden = true;
    return;
  }
  const actions = unit ? engine.legalActions(unit.id) : [];
  const trophyActions = unit && view.activation?.unitId === unit.id && !view.activation.usedTrophy
    ? unit.trophies.flatMap((trophy, trophyIndex) =>
      (trophy.effects ?? UNITS[trophy.unitType]?.trophies ?? []).map((effect) => ({ trophy, trophyIndex, effect })))
    : [];
  const cancellableEffects = unit && view.activation?.unitId === unit.id
    ? view.effects.filter((effect) => effect.sourceId === unit.id && effect.duration === "persistent")
    : [];
  const cancellableSummons = unit && view.activation?.unitId === unit.id
    ? Object.values(view.units).filter((entry) => entry.createdBy === unit.id && entry.state !== "dead")
    : [];
  $("#actions").innerHTML = actions.map((action, index) => {
    const label = action.type === "skill" ? action.skill.name : ({
      activate: "Activate unit", move: "Move", finish: "Adjacent action", pass: "Pass",
    }[action.type] ?? action.type);
    const active = declaration?.actionIndex === index ? "active" : "";
    const description = action.skill?.description ? `<small class="action-description">${action.skill.description}</small>` : "";
    return `<button type="button" class="${active}" data-action-index="${index}"><strong>${label}</strong><small class="unit-meta">${action.skill?.category ?? action.type}</small>${description}</button>`;
  }).join("") + trophyActions.map(({ trophy, trophyIndex, effect }) =>
    `<button type="button" class="trophy-action" data-trophy-index="${trophyIndex}" data-trophy-mode="${effect.type}">
      <strong>Use ${effect.name}</strong><small class="unit-meta">${trophy.name} trophy В· ${effect.type}</small>
      <small class="action-description">${effect.description}</small>
    </button>`).join("") + (unit && view.activation?.unitId === unit.id ? unit.trophies.map((trophy, trophyIndex) =>
    `<button type="button" class="trophy-action" data-transfer-trophy="${trophyIndex}">
      <strong>Transfer ${trophy.name}</strong><small class="unit-meta">free trophy trade</small>
    </button>`).join("") : "") + cancellableEffects.map((effect) =>
    `<button type="button" data-cancel-effect="${effect.id}"><strong>Cancel ${effect.name ?? effect.type}</strong><small class="unit-meta">complete Activation</small></button>`).join("") +
    cancellableSummons.map((summon) =>
    `<button type="button" data-cancel-summon="${summon.id}"><strong>Cancel ${UNITS[summon.type].name}</strong><small class="unit-meta">complete Activation</small></button>`).join("")
    || (unit
      ? `<div class="activation-blockers">${engine.activationEligibility(unit.id).reasons
        .map((reason) => `<p>${reason}</p>`).join("")
        || `<p>Select a legal action for ${UNITS[unit.type].name}.</p>`}</div>`
      : `<p class="muted">Select an Alive unit controlled by ${currentPlayer()?.name}.</p>`);
  $("#actions").querySelectorAll("[data-action-index]").forEach((button) => {
    button.addEventListener("click", () => chooseAction(actions[Number(button.dataset.actionIndex)], Number(button.dataset.actionIndex)));
  });
  $("#actions").querySelectorAll("[data-trophy-index]").forEach((button) => {
    button.addEventListener("click", () => chooseTrophy(Number(button.dataset.trophyIndex), button.dataset.trophyMode));
  });
  $("#actions").querySelectorAll("[data-transfer-trophy]").forEach((button) => {
    button.addEventListener("click", () => {
      auditSelection("ui.action.select", {
        unitId: unit.id,
        actionType: "transferTrophy",
        trophyIndex: Number(button.dataset.transferTrophy),
      }, `${UNITS[unit.type].name} selects trophy transfer.`);
      declaration = {
        type: "transferTrophy",
        trophyIndex: Number(button.dataset.transferTrophy),
        targetIds: [],
        destinationId: null,
        spec: { minTargets: 1, maxTargets: 1, instruction: "Select one adjacent Alive allied Core Unit or persistently controlled Savage to receive this trophy." },
      };
      render();
    });
  });
  $("#actions").querySelectorAll("[data-cancel-effect]").forEach((button) => {
    button.addEventListener("click", () => {
      auditSelection("ui.action.select", {
        unitId: unit.id,
        actionType: "cancelEffect",
        effectId: button.dataset.cancelEffect,
      }, `${UNITS[unit.type].name} selects persistent effect cancellation.`);
      callEngine(() => engine.cancelCreatedEffect(unit.id, button.dataset.cancelEffect));
    });
  });
  $("#actions").querySelectorAll("[data-cancel-summon]").forEach((button) => {
    button.addEventListener("click", () => {
      auditSelection("ui.action.select", {
        unitId: unit.id,
        actionType: "cancelSummon",
        summonedUnitId: button.dataset.cancelSummon,
      }, `${UNITS[unit.type].name} selects summoned-unit cancellation.`);
      callEngine(() => engine.cancelCreatedUnit(unit.id, button.dataset.cancelSummon));
    });
  });
  renderDeclaration();
}

function chooseTrophy(trophyIndex, mode) {
  const trophy = selectedUnit().trophies[trophyIndex];
  const printed = (trophy.effects ?? UNITS[trophy.unitType]?.trophies ?? []).find((effect) => effect.type === mode);
  const definition = mode === "substance"
    ? keyedEffect(TROPHY_SUBSTANCES, printed.id)
    : keyedEffect(CANONICAL_TOTEMS, printed.id);
  if (!definition) return showError(`No canonical resolver is registered for ${printed.name}.`);
  auditSelection("ui.action.select", {
    unitId: selectedUnit().id,
    actionType: "trophy",
    trophyIndex,
    mode,
    trophyName: trophy.name,
    effectName: printed.name,
  }, `${UNITS[selectedUnit().type].name} selects ${printed.name} from ${trophy.name}.`);
  declaration = {
    type: "trophy",
    trophyIndex,
    trophyMode: mode,
    targetIds: [],
    targetCellId: null,
    destinationId: null,
    mode: null,
    skill: {
      id: printed.id,
      ...definition,
      description: printed.description,
      additionalRules: printed.additionalRules ?? [],
      printedProperties: [`Trophy from ${trophy.name}`],
      insight: printed.insight ?? "",
      diceText: mode === "totem" && definition.success ? `${definition.success}-6 (d6)` : "",
    },
  };
  declaration.spec = mode === "substance"
    ? (printed.id === "liqueur"
      ? { minTargets: 1, maxTargets: 1, instruction: "Select one adjacent Wounded unit to revive; it receives one skip marker." }
      : { minTargets: 0, maxTargets: 0, instruction: `${printed.name} affects the active unit immediately; no target is required.` })
    : declarationSpec({ type: "skill", skill: declaration.skill });
  $("#board-prompt").textContent = `Declare ${printed.name} from the ${trophy.name} trophy.`;
  render();
}

function chooseAction(action, actionIndex) {
  const unit = selectedUnit();
  if (!unit) return;
  auditSelection("ui.action.select", {
    unitId: unit.id,
    actionIndex,
    actionType: action.type,
    skillId: action.skill?.id ?? null,
    skillName: action.skill?.name ?? null,
  }, `${UNITS[unit.type].name} selects ${action.skill?.name ?? action.type}.`);
  if (action.type === "activate") {
    callEngine(() => engine.activate(unit.id));
    return;
  }
  if (action.type === "pass") {
    declaration = null;
    callEngine(() => engine.endActivation("pass"));
    selectNextAvailableUnit();
    render();
    return;
  }
  declaration = { ...action, actionIndex, targetIds: [], targetCellId: null, destinationId: null, mode: null };
  declaration.spec = declarationSpec(declaration);
  if (action.type === "move") {
    declaration.path = [unit.cellId];
    declaration.movement = engine.movementOptions(unit.id, declaration.path);
  } else if (action.skill?.resolver === "piercingLeap") {
    declaration.path = [unit.cellId];
  }
  $("#board-prompt").textContent = instructionFor(declaration);
  render();
  requestAnimationFrame(() => $("#declaration").scrollIntoView({ behavior: "smooth", block: "nearest" }));
}

function instructionFor(action) {
  if (action.type === "move") return "Declare Movement one adjacent highlighted hex at a time.";
  return action.spec?.instruction ?? "Complete every required choice shown in the declaration panel.";
}

function renderDeclaration() {
  const panel = $("#declaration");
  if (!declaration) {
    panel.hidden = true;
    return;
  }
  panel.hidden = false;
  if (declaration.type === "move") {
    const movement = engine.movementOptions(selectedUnit().id, declaration.path);
    const currentControlBreaks = movement.destinationId
      ? engine.controlRangeInfo(selectedUnit().id, movement.destinationId).filter((entry) => entry.wouldBreak)
      : [];
    declaration.movement = movement;
    declaration.destinationId = movement.destinationId;
    $("#declaration-summary").innerHTML = `
      <div class="declared-skill">
        <h4>Declared Movement Path</h4>
        <p>Click one adjacent highlighted hex at a time. Click the previous numbered step to undo.</p>
        <p><strong>Path:</strong> ${movement.path.join(" в†’ ")}</p>
        <p><strong>Cost:</strong> ${movement.spent} / ${movement.allowance} &nbsp; <strong>Remaining:</strong> ${movement.remaining}</p>
        ${movement.path.length === 1
          ? "<p>Choose the first legal step below.</p>"
          : movement.canFinish ? "" : "<p class=\"movement-warning\">The current final cell cannot legally end this Movement.</p>"}
        ${currentControlBreaks.map((entry) =>
          `<p class="movement-warning"><strong>${entry.effectName} will end:</strong> destination distance ${entry.distance} exceeds Range ${entry.range} from ${entry.sourceName}.</p>`).join("")}
      </div>`;
    $("#execute-action").disabled = !movement.canFinish;
    $("#declaration-fields").innerHTML = `<p class="deployment-help"><strong>Next legal step:</strong></p>
      <div class="deployment-cell-list">${movement.legalNext.map((cellId) => {
        const cell = view.cells[cellId];
        const breaks = engine.controlRangeInfo(selectedUnit().id, cellId).filter((entry) => entry.wouldBreak);
        return `<button type="button" data-move-cell="${cellId}">${cell.localLabel ?? cellId}
          ${breaks.length ? `<small class="movement-warning">Ends ${breaks.map((entry) => entry.effectName).join(", ")}</small>` : ""}
        </button>`;
      }).join("")}</div>
      ${movement.path.length > 1 ? `<button type="button" data-undo-move>Undo ${view.cells[movement.path.at(-1)]?.localLabel ?? "last step"}</button>` : ""}`;
    $("#declaration-fields").querySelectorAll("[data-move-cell]").forEach((button) => {
      button.addEventListener("click", () => {
        declaration.path.push(button.dataset.moveCell);
        auditSelection("ui.declaration.path.select", {
          unitId: selectedUnit().id,
          cellId: button.dataset.moveCell,
          path: declaration.path,
        }, `Movement step ${button.dataset.moveCell} selected.`);
        render();
      });
    });
    $("#declaration-fields").querySelector("[data-undo-move]")?.addEventListener("click", () => {
      const removedCellId = declaration.path.pop();
      auditSelection("ui.declaration.path.undo", {
        unitId: selectedUnit().id,
        cellId: removedCellId,
        path: declaration.path,
      }, `Movement step ${removedCellId} removed.`);
      render();
    });
    return;
  }
  if (declaration.skill?.resolver === "piercingLeap") {
    const crossed = declaration.path.slice(1, -1)
      .map((cellId) => view.cells[cellId]?.occupantId)
      .filter(Boolean)
      .map((unitId) => UNITS[view.units[unitId].type].name);
    $("#declaration-summary").innerHTML = `${skillRuleHtml(declaration.skill, true)}
      <p class="declaration-instruction">Click adjacent revealed hexes in order, up to four steps. Occupied intervening hexes are attacked; the final hex must be empty and passable.</p>
      ${resolutionExplanation(declaration)}
      <p><strong>Path:</strong> ${declaration.path.join(" в†’ ")}<br>
      <strong>Crossed units:</strong> ${crossed.join(", ") || "none"}<br>
      <strong>Destination:</strong> ${declaration.destinationId ?? "choose an empty final hex"}</p>`;
    $("#declaration-fields").innerHTML = "";
    $("#execute-action").disabled = !declaration.destinationId;
    return;
  }
  if (declaration.skill?.resolver === "daze" && declaration.targetIds[0]) {
    const movement = engine.forcedMovementOptions(declaration.targetIds[0], declaration.path);
    $("#declaration-summary").innerHTML = `${skillRuleHtml(declaration.skill, true)}
      <p class="declaration-instruction">Target selected. Now declare its forced Movement one adjacent highlighted hex at a time.</p>
      ${resolutionExplanation(declaration)}
      <p><strong>Path:</strong> ${movement.path.join(" в†’ ")}<br>
      <strong>Cost:</strong> ${movement.spent} / ${movement.allowance} В· <strong>Remaining:</strong> ${movement.remaining}<br>
      <strong>Destination:</strong> ${movement.destinationId ?? "choose at least one step"}</p>`;
    $("#declaration-fields").innerHTML = "";
    declaration.destinationId = movement.destinationId;
    $("#execute-action").disabled = !movement.canFinish;
    return;
  }
  const spec = declaration.spec ?? declarationSpec(declaration);
  declaration.spec = spec;
  const targetNames = declaration.targetIds.map((id, index) => {
    const target = view.units[id];
    return `${index + 1}. ${UNITS[target?.type]?.name ?? id} (${target?.cellId ?? "off-board"})`;
  }).join("<br>") || "none";
  const rule = declaration.skill ? skillRuleHtml(declaration.skill, true) : "";
  const aimedDistance = declaration.targetCellId
    ? engine.distance(selectedUnit().cellId, declaration.targetCellId)
    : null;
  const rangeInfo = declaration.skill
    ? engine.skillRangeInfo(selectedUnit().id, declaration.skill)
    : null;
  const aimedRange = aimedDistance === null || !rangeInfo
    ? ""
    : ` В· distance ${aimedDistance} of Range ${rangeInfo.effective}`;
  $("#declaration-summary").innerHTML = `${rule}
    ${resolutionExplanation(declaration)}
    <p class="declaration-instruction">${spec.instruction}</p>
    <p><strong>Declared unit targets:</strong><br>${targetNames}<br>
    <strong>Aimed hex:</strong> ${declaration.targetCellId ?? "none"}${aimedRange}<br>
    <strong>Destination:</strong> ${declaration.destinationId ?? "none"}</p>`;
  renderDeclarationFields(spec);
  $("#execute-action").disabled = !declarationComplete(declaration, spec);
}

function resolutionExplanation(action) {
  const skill = action.skill;
  if (!skill) {
    if (action.type === "finish") return `<p class="resolution-flow"><strong>What happens:</strong> no roll. The complete Activation wounds an Alive Fungoid Core Unit or kills a Wounded/Fast Death enemy.</p>`;
    return "";
  }
  const roll = skill.success ? `Roll d6; ${skill.success}вЂ“6 succeeds.` : "Resolve automatically.";
  const category = {
    melee: "Melee may follow Movement and can create Bind reactions.",
    ranged: "Eligible enemy Bind reactions resolve first; the attack requires Line of Sight.",
    distortion: "Distortion does not trigger Bind. Success applies the printed displacement, status, control, or damage.",
    summoning: "Eligible Bind reactions resolve first. Success creates the unit and immediately opens its complete Immediate Activation.",
    buff: "Success keeps the Activation open; failure ends it.",
    faction: "This once-per-turn procedure is declared while no Unit Activation is in progress; apply its printed activation cost.",
  }[skill.category] ?? "Apply the printed effect on success.";
  const area = skill.radius !== undefined
    ? ` Orange cells show Radius ${skill.radius}; ${skill.areaEffect ? "one roll applies to all legal units" : "roll separately for affected units"}. Friendly fire applies unless excluded.`
    : "";
  const source = selectedUnit();
  const rangeInfo = source ? engine.skillRangeInfo(source.id, skill) : null;
  const modifiers = rangeInfo
    ? [
      rangeInfo.activationBonus ? `activation +${rangeInfo.activationBonus}` : "",
      rangeInfo.terrainBonus ? `terrain +${rangeInfo.terrainBonus}` : "",
    ].filter(Boolean)
    : [];
  const range = rangeInfo && rangeInfo.printed > 0 && skill.targeting !== "self"
    ? ` Effective Range ${rangeInfo.effective} (printed ${rangeInfo.printed}${modifiers.length ? `; ${modifiers.join(", ")}` : ""}). The caster's own hex is distance 0; adjacent hexes are distance 1.`
    : "";
  const control = ["controlSavages", "controlWounded"].includes(skill.resolver)
    ? ` Persistent control has no round limit, but remains tethered to Range ${skill.range}: it ends immediately if the source is Wounded, Dead, removed or dispelled, or if source-to-target distance exceeds ${skill.range}.`
    : "";
  return `<p class="resolution-flow"><strong>What happens:</strong> ${roll} ${category}${area}${range}${control}</p>`;
}

function declarationSpec(action) {
  if (action.type === "finish") {
    return { minTargets: 1, maxTargets: 1, instruction: "Select one adjacent enemy that is Wounded, Fast Death, or an Alive Fungoid Core Unit." };
  }
  if (action.type === "faction") {
    if (action.ability === "teleportation") return { minTargets: 0, maxTargets: 0, requiresDestination: true, instruction: "The selected controlled Chthonid is the source. Choose one legal empty destination within Range 3." };
    if (action.ability === "tacticalRelocation") return { minTargets: 1, maxTargets: 1, instruction: "The displayed unactivated Human is the source. Select one different allied Human within Range 3 that already completed its Normal Activation." };
    if (action.ability === "sporeRebirth") return { minTargets: 1, maxTargets: 1, replacement: true, instruction: "Select one owned Wounded Fungoid Core Unit, then choose an available non-duplicate replacement." };
  }
  const skill = action.skill;
  if (!skill) return { minTargets: 0, maxTargets: 0, instruction: "No further choices are required." };
  let minTargets = 0;
  let maxTargets = 0;
  let requiresDestination = false;
  let targetCell = false;
  if (skill.category === "melee") minTargets = maxTargets = 1;
  else if (["ranged", "distortion"].includes(skill.category) && (skill.range ?? 0) > 0) {
    maxTargets = 1;
    targetCell = true;
  } else if ((skill.range ?? 0) > 0) minTargets = maxTargets = 1;
  if (skill.targeting === "self") {
    minTargets = maxTargets = 0;
    targetCell = false;
    requiresDestination = false;
  }
  if (skill.category === "summoning") {
    minTargets = maxTargets = 0;
    requiresDestination = true;
  }
  const overrides = {
    radiusAttack: { minTargets: 0, maxTargets: 0, targetCell: true },
    ballista: { minTargets: 1, maxTargets: 2, targetCell: false },
    castling: { minTargets: 2, maxTargets: 2, targetCell: false },
    unity: { minTargets: 0, maxTargets: 0, requiresDestination: true },
    copySkills: { minTargets: 1, maxTargets: 1, targetCell: false },
    daze: { minTargets: 1, maxTargets: 1, requiresDestination: true, targetCell: false },
    controlWounded: { minTargets: 1, maxTargets: 1, targetCell: false },
    mold: { minTargets: 1, maxTargets: 1, targetCell: false },
    parasitism: { minTargets: 1, maxTargets: 1, targetCell: false },
    prayer: { minTargets: 1, maxTargets: 1, targetCell: false },
    activateDrone: { minTargets: 1, maxTargets: 1, targetCell: false },
    controlSavages: { minTargets: 1, maxTargets: 2, targetCell: false },
    delegation: { minTargets: 2, maxTargets: 2, copiedSkill: true, targetCell: false },
    hallucinations: { minTargets: 1, maxTargets: 2, forcedSkill: true, targetCell: false },
    carrionEater: { minTargets: 1, maxTargets: 1, requiresDestination: true, targetCell: false },
    teleportTarget: { minTargets: 0, maxTargets: 1, requiresDestination: true, targetCell: false },
    pull: { minTargets: 1, maxTargets: 1, targetCell: false },
    charge: { minTargets: 1, maxTargets: 1, requiresDestination: true, targetCell: false },
    piercingLeap: { minTargets: 0, maxTargets: 0, requiresDestination: true, path: "leap", targetCell: false },
    piercingLine: { minTargets: 1, maxTargets: 1, targetCell: false },
    timeLord: { minTargets: 1, maxTargets: 1, targetCell: false },
    chainDeath: { minTargets: 1, maxTargets: 1, targetCell: false },
  };
  const override = overrides[skill.resolver] ?? {};
  minTargets = override.minTargets ?? minTargets;
  maxTargets = override.maxTargets ?? maxTargets;
  requiresDestination = override.requiresDestination ?? requiresDestination;
  targetCell = override.targetCell ?? targetCell;
  const modeOptions = skill.id === "prayer" ? [
    ["healing", "Healing вЂ” revive a Wounded target without a skip marker"],
    ["concentration", "Concentration вЂ” +1 to the target's next eligible roll"],
    ["exorcism", "Exorcism вЂ” remove one negative Distortion effect"],
  ] : null;
  const pieces = [];
  if (maxTargets) pieces.push(`select ${minTargets === maxTargets ? minTargets : `${minTargets}вЂ“${maxTargets}`} unit target${maxTargets > 1 ? "s" : ""}`);
  if (targetCell) pieces.push(maxTargets ? "choose a revealed target hex, occupied or empty" : "choose any revealed target hex");
  if (requiresDestination) pieces.push("choose one legal empty destination cell");
  if (override.path) pieces.push("declare every crossed hex in order");
  if (modeOptions) pieces.push("choose a mode before rolling");
  return {
    minTargets,
    maxTargets,
    requiresDestination,
    targetCell,
    modeOptions,
    ...override,
    instruction: pieces.length ? `${skill.name}: ${pieces.join(", then ")}.` : `${skill.name} affects its printed self-centered area; no target is selected.`,
  };
}

function renderDeclarationFields(spec) {
  const fields = [];
  if (declaration.type === "faction" && declaration.ability === "tacticalRelocation") {
    const source = view.units[declaration.sourceId];
    const targets = Object.values(view.units).filter((unit) =>
      unit.id !== source?.id && unit.controllerId === currentPlayer().id && unit.faction === "humans" &&
      unit.state === "alive" && unit.cellId && view.activatedThisTurn.includes(unit.id) &&
      engine.distance(source.cellId, unit.cellId) <= 3);
    fields.push(`<div class="faction-selection">
      <p><strong>Source spending its Activation:</strong> ${UNITS[source?.type]?.name ?? "none"} (${source?.cellId ?? "off-board"})</p>
      <p><strong>Choose the already-activated recipient:</strong></p>
      ${targets.length ? targets.map((target) =>
        `<button type="button" class="${declaration.targetIds.includes(target.id) ? "active" : ""}" data-tactical-target="${target.id}">
          ${UNITS[target.type].name} В· ${target.cellId} В· completed earlier
        </button>`).join("") : `<p class="movement-warning">No already-activated allied Human is within Range 3.</p>`}
    </div>`);
  }
  if (spec.modeOptions) {
    fields.push(`<label>Required mode<select id="decl-mode">${spec.modeOptions.map(([value, label]) =>
      `<option value="${value}" ${declaration.mode === value ? "selected" : ""}>${label}</option>`).join("")}</select></label>`);
    if (!declaration.mode) declaration.mode = spec.modeOptions[0][0];
  }
  if (spec.copiedSkill) {
    const donor = view.units[declaration.targetIds[0]];
    const options = donor ? UNITS[donor.type].skills.filter((skill) => skill.category !== "passive") : [];
    if (!declaration.copiedSkillId && options.length) declaration.copiedSkillId = options[0].id;
    fields.push(`<label>Skill delegated from target 1<select id="decl-copy">
      ${options.map((skill) => `<option value="${skill.id}" ${declaration.copiedSkillId === skill.id ? "selected" : ""}>${skill.name}</option>`).join("")}
    </select></label>`);
  }
  if (spec.forcedSkill) {
    const victim = view.units[declaration.targetIds[0]];
    const options = victim ? UNITS[victim.type].skills.filter((skill) =>
      ["melee", "ranged", "distortion"].includes(skill.category)) : [];
    if (!declaration.forcedSkillId && options.length) declaration.forcedSkillId = options[0].id;
    fields.push(`<label>Forced attack used by target 1<select id="decl-forced-skill">
      ${options.map((skill) => `<option value="${skill.id}" ${declaration.forcedSkillId === skill.id ? "selected" : ""}>${skill.name}</option>`).join("")}
    </select></label>`);
  }
  if (spec.replacement) {
    const options = FACTIONS.fungoids.core.filter((type) => !Object.values(view.units).some((unit) =>
      unit.ownerId === currentPlayer().id && unit.type === type && unit.state !== "dead"));
    if (!declaration.replacementType && options.length) declaration.replacementType = options[0];
    fields.push(`<label>Replacement Fungoid<select id="decl-replacement">
      ${options.map((type) => `<option value="${type}" ${declaration.replacementType === type ? "selected" : ""}>${UNITS[type].name}</option>`).join("")}
    </select></label>`);
  }
  $("#declaration-fields").innerHTML = fields.join("");
  $("#declaration-fields").querySelectorAll("[data-tactical-target]").forEach((button) => {
    button.addEventListener("click", () => {
      declaration.targetIds = [button.dataset.tacticalTarget];
      selectedCellId = view.units[button.dataset.tacticalTarget]?.cellId ?? selectedCellId;
      auditSelection("ui.declaration.target.select", {
        unitId: declaration.sourceId,
        targetId: button.dataset.tacticalTarget,
        ability: declaration.ability,
      }, `Tactical Relocation target ${button.dataset.tacticalTarget} selected.`);
      renderDeclaration();
      drawBoard();
    });
  });
  $("#decl-mode")?.addEventListener("change", (event) => {
    declaration.mode = event.target.value;
    auditSelection("ui.declaration.option.select", { option: "mode", value: declaration.mode });
    renderDeclaration();
  });
  $("#decl-copy")?.addEventListener("change", (event) => {
    declaration.copiedSkillId = event.target.value;
    auditSelection("ui.declaration.option.select", { option: "copiedSkillId", value: declaration.copiedSkillId });
    renderDeclaration();
  });
  $("#decl-forced-skill")?.addEventListener("change", (event) => {
    declaration.forcedSkillId = event.target.value;
    auditSelection("ui.declaration.option.select", { option: "forcedSkillId", value: declaration.forcedSkillId });
    renderDeclaration();
  });
  $("#decl-replacement")?.addEventListener("change", (event) => {
    declaration.replacementType = event.target.value;
    auditSelection("ui.declaration.option.select", { option: "replacementType", value: declaration.replacementType });
    renderDeclaration();
  });
}

function declarationComplete(action, spec) {
  if (action.targetIds.length < spec.minTargets || action.targetIds.length > spec.maxTargets) return false;
  if (spec.requiresDestination && !action.destinationId) return false;
  if (spec.targetCell && !action.targetCellId) return false;
  if (spec.modeOptions && !action.mode) return false;
  if (spec.copiedSkill && !action.copiedSkillId) return false;
  if (spec.forcedSkill && !action.forcedSkillId) return false;
  if (spec.replacement && !action.replacementType) return false;
  return true;
}

function skillRuleHtml(skill, expanded = false) {
  const properties = [
    skill.category,
    skill.diceText ? `roll ${skill.diceText}` : "",
    ...skill.printedProperties,
  ].filter(Boolean);
  const body = `
    <p>${skill.description || "No separate printed description; use the category and property rules below."}</p>
    ${skill.additionalRules.map((rule) => `<p>${rule}</p>`).join("")}
    ${properties.length ? `<p class="rule-properties">${properties.join(" В· ")}</p>` : ""}
    ${skill.insight ? `<p class="skill-insight"><strong>Insight:</strong> ${skill.insight}</p>` : ""}`;
  if (expanded) return `<div class="declared-skill"><h4>${skill.name}</h4>${body}</div>`;
  return `<details class="skill-rule"><summary><strong>${skill.name}</strong><span>${skill.category}</span></summary>${body}</details>`;
}

function printedRuleHtml(rule) {
  return `<details class="skill-rule printed-rule"><summary><strong>${rule.name}</strong><span>printed rule</span></summary>
    <p>${rule.description}</p>
    ${rule.additionalRules.map((text) => `<p>${text}</p>`).join("")}
    ${rule.properties.length ? `<p class="rule-properties">${rule.properties.join(" В· ")}</p>` : ""}
    ${rule.insight ? `<p class="skill-insight"><strong>Insight:</strong> ${rule.insight}</p>` : ""}
  </details>`;
}

function executeDeclaration() {
  const unit = selectedUnit();
  if (!unit || !declaration) return;
  const action = declaration;
  const actionLogStart = view.log?.length ?? 0;
  const common = {
    targetId: action.targetIds[0],
    targetIds: action.targetIds,
    destinationId: action.destinationId,
    targetCellId: action.targetCellId
      ?? (action.targetIds[0] ? view.units[action.targetIds[0]]?.cellId : null),
    mode: action.mode || undefined,
    route: action.path,
  };
  const resolvedDeclaration = action.skill ? completeSpecialDeclaration(action.skill, common, action) : common;
  auditSelection("ui.declaration.resolve", {
    unitId: unit.id,
    actionType: action.type,
    skillId: action.skill?.id ?? null,
    ability: action.ability ?? null,
    declaration: resolvedDeclaration,
  }, `${UNITS[unit.type].name} submits ${action.skill?.name ?? action.ability ?? action.type}.`);
  declaration = null;
  callEngine(() => {
    if (action.type === "move") engine.move(unit.id, action.destinationId, { route: action.path });
    else if (action.type === "finish") engine.finishAdjacent(unit.id, action.targetIds[0]);
    else if (action.type === "skill") engine.useSkill(unit.id, action.skill.id, resolvedDeclaration);
    else if (action.type === "trophy") engine.useTrophy(
      unit.id,
      action.trophyIndex,
      action.trophyMode,
      resolvedDeclaration,
    );
    else if (action.type === "transferTrophy") engine.transferTrophy(unit.id, action.targetIds[0], action.trophyIndex);
    else if (action.type === "faction") {
      if (action.ability === "teleportation") engine.useFactionAbility(action.ability, { unitId: unit.id, destinationId: action.destinationId });
      if (action.ability === "tacticalRelocation") engine.useFactionAbility(action.ability, { sourceId: action.sourceId, targetId: action.targetIds[0] });
      if (action.ability === "sporeRebirth") engine.useFactionAbility(action.ability, { targetId: action.targetIds[0], replacementType: action.replacementType });
    }
  });
  if (view.phase === "activation" && view.activation?.unitId) {
    selectedUnitId = view.activation.unitId;
    selectedCellId = view.units[selectedUnitId]?.cellId ?? selectedCellId;
  }
  const trophyAward = (view.log ?? []).slice(actionLogStart)
    .filter((entry) => entry.type === "trophy" && entry.data?.awarded === true)
    .at(-1);
  if (trophyAward?.data?.killerId && view.units[trophyAward.data.killerId]) {
    selectedUnitId = trophyAward.data.killerId;
    selectedCellId = view.units[selectedUnitId].cellId ?? selectedCellId;
  } else {
    selectNextAvailableUnit();
  }
  $("#board-prompt").textContent = view.phase === "chooseUnit"
    ? "Activation complete. Choose another unactivated unit, or finish the Player Turn."
    : "Choose the next legal action.";
  render();
}

function selectNextAvailableUnit() {
  if (view.phase !== "chooseUnit") return;
  const current = selectedUnit();
  if (!current || view.activatedThisTurn?.includes(current.id)) {
    selectedUnitId = engine.legalPrimaryUnits()[0]?.id ?? current?.id ?? null;
    selectedCellId = selectedUnit()?.cellId ?? selectedCellId;
  }
}

function completeSpecialDeclaration(skill, common, sourceDeclaration = declaration) {
  const declarationData = { ...common };
  if (skill.resolver === "delegation") {
    declarationData.donorId = common.targetIds[0];
    declarationData.recipientId = common.targetIds[1];
    const donor = view.units[declarationData.donorId];
    declarationData.copiedSkillId = sourceDeclaration.copiedSkillId;
  }
  if (skill.resolver === "hallucinations" && common.targetId) {
    const target = view.units[common.targetId];
    declarationData.forcedSkillId = sourceDeclaration.forcedSkillId;
    declarationData.forcedTargetId = common.targetIds[1];
  }
  return declarationData;
}

function canvasClick(event) {
  if (suppressBoardClick) {
    suppressBoardClick = false;
    return;
  }
  if (!view) return;
  const rect = canvas.getBoundingClientRect();
  const point = { x: event.clientX - rect.left, y: event.clientY - rect.top };
  const polygon = polygons.find((entry) => Math.hypot(entry.center.x - point.x, entry.center.y - point.y) <= entry.radius);
  if (!polygon) return;
  const cell = view.cells[polygon.cellId];
  selectedCellId = cell.id;
  const occupant = cell.occupantId ? view.units[cell.occupantId] : null;
  if (!declaration) activeInspectorTab = "inspect";
  auditSelection("ui.board.select", {
    cellId: cell.id,
    occupantId: occupant?.id ?? null,
    declarationType: declaration?.type ?? null,
    skillId: declaration?.skill?.id ?? null,
  }, occupant
    ? `${UNITS[occupant.type].name} at ${cell.id} selected on the board.`
    : `Cell ${cell.id} selected on the board.`);
  if (view.phase === "deployment") {
    const unit = selectedUnit();
    if (!unit) return showError("Select one of your squad tokens first.");
    callEngine(() => engine.deployUnit(unit.id, cell.id));
    const next = engine.legalDeploymentUnits().find((entry) => !entry.cellId);
    if (next) selectedUnitId = next.id;
    render();
    return;
  }
  if (declaration) {
    if (declaration.type === "move") {
      const previousIndex = declaration.path.lastIndexOf(cell.id);
      if (previousIndex >= 0 && previousIndex === declaration.path.length - 2) {
        declaration.path.pop();
      } else {
        const options = engine.movementOptions(selectedUnit().id, declaration.path);
        if (!options.legalNext.includes(cell.id)) {
          const inspection = engine.movementStepInspection(selectedUnit().id, cell.id, declaration.path);
          showError(`Cannot select ${cell.localLabel ?? cell.id}: ${inspection.reasons.join(" ")}`);
          return;
        }
        declaration.path.push(cell.id);
      }
      declaration.movement = engine.movementOptions(selectedUnit().id, declaration.path);
      declaration.destinationId = declaration.movement.destinationId;
      render();
      return;
    }
    if (declaration.skill?.resolver === "piercingLeap") {
      const previousIndex = declaration.path.lastIndexOf(cell.id);
      if (previousIndex >= 0 && previousIndex === declaration.path.length - 2) {
        declaration.path.pop();
      } else if (!leapReach().has(cell.id)) {
        showError("Choose an adjacent revealed hex; Piercing Leap is declared one crossed hex at a time.");
        return;
      } else {
        declaration.path.push(cell.id);
      }
      const finalCell = view.cells[declaration.path.at(-1)];
      declaration.destinationId = finalCell.occupantId || TERRAIN[finalCell.terrain]?.impassable
        ? null
        : finalCell.id;
      render();
      return;
    }
    if (declaration.skill?.resolver === "daze" && declaration.targetIds[0] && declaration.path) {
      const previousIndex = declaration.path.lastIndexOf(cell.id);
      if (previousIndex >= 0 && previousIndex === declaration.path.length - 2) {
        declaration.path.pop();
      } else if (!forcedMovementReach().has(cell.id)) {
        showError("Choose one highlighted adjacent hex for the target's forced Movement.");
        return;
      } else {
        declaration.path.push(cell.id);
      }
      declaration.destinationId = engine.forcedMovementOptions(declaration.targetIds[0], declaration.path).destinationId;
      render();
      return;
    }
    if (declaration.spec?.targetCell) {
      const inspection = engine.inspectSkillTargetCell(selectedUnit().id, declaration.skill, cell.id);
      if (!inspection.legal) {
        selectedCellId = declaration.targetCellId ?? selectedUnit().cellId;
        showError(inspection.reason);
        return;
      }
      declaration.targetCellId = cell.id;
      declaration.targetIds = occupant && (declaration.spec.maxTargets ?? 0) > 0 ? [occupant.id] : [];
    } else if (occupant) {
      const existing = declaration.targetIds.indexOf(occupant.id);
      if (existing >= 0) declaration.targetIds.splice(existing, 1);
      else if ((declaration.spec?.maxTargets ?? 1) > 1) {
        if (declaration.targetIds.length < declaration.spec.maxTargets) declaration.targetIds.push(occupant.id);
        else showError(`This action accepts at most ${declaration.spec.maxTargets} targets.`);
      } else if ((declaration.spec?.maxTargets ?? 1) === 1) {
        declaration.targetIds = [occupant.id];
        if (declaration.skill?.resolver === "daze") {
          declaration.path = [occupant.cellId];
          declaration.destinationId = null;
        }
      }
      else showError("This action does not select a unit target.");
    } else if (declaration.spec?.requiresDestination) {
      const inspection = engine.cellEffects(cell.id, selectedUnit()?.id ?? null);
      if (!cell.revealed || TERRAIN[cell.terrain]?.impassable || cell.occupantId) {
        showError(`Cannot select ${cell.localLabel ?? cell.id}: ${inspection.restrictions.join(" ")}`);
        return;
      }
      declaration.destinationId = cell.id;
    }
    else showError("This action requires a unit target, not an empty cell.");
    render();
    return;
  }
  if (occupant) {
    selectedUnitId = occupant.id;
    auditSelection("ui.unit.select", {
      unitId: occupant.id,
      cellId: occupant.cellId,
      ownerId: occupant.ownerId,
      controllerId: occupant.controllerId,
    }, `${UNITS[occupant.type].name} selected.`);
    $("#board-prompt").textContent = `${UNITS[occupant.type].name} selected.`;
    render();
  } else {
    if (view.scenario.mode !== "testSandbox") selectedUnitId = null;
    $("#board-prompt").textContent = view.scenario.mode === "testSandbox" && selectedUnit()
      ? `${TERRAIN[cell.terrain]?.name ?? "Terrain"} selected as editor destination for ${UNITS[selectedUnit().type].name}.`
      : `${TERRAIN[cell.terrain]?.name ?? "Terrain"} selected.`;
    render();
  }
}

function boardCellAt(clientX, clientY) {
  const rect = canvas.getBoundingClientRect();
  const point = { x: clientX - rect.left, y: clientY - rect.top };
  return polygons.find((polygon) => Math.hypot(
    point.x - polygon.center.x,
    point.y - polygon.center.y,
  ) <= polygon.radius)?.cellId ?? null;
}

function renderHexTooltip(event) {
  if (cameraGesture) return;
  const tooltip = $("#hex-tooltip");
  const cellId = boardCellAt(event.clientX, event.clientY);
  const cell = view?.cells[cellId];
  if (!cell) {
    tooltip.hidden = true;
    return;
  }
  const unit = cell.occupantId ? view.units[cell.occupantId] : null;
  const terrain = cell.revealed ? TERRAIN[cell.terrain] : null;
  const inspection = cell.revealed ? engine.cellEffects(cell.id, unit?.id ?? null) : null;
  const markers = [
    ...(inspection?.auras ?? []).map((effect) => effect.name ?? effect.type),
    ...(inspection?.effects ?? []).map((effect) => effect.name ?? effect.type),
  ];
  tooltip.innerHTML = `<strong>${unit ? UNITS[unit.type].name : terrain?.name ?? "Hidden Map Tile"}</strong>
    <span>${unit ? `${unit.state} В· ${view.players.find((player) => player.id === unit.controllerId)?.name ?? "uncontrolled"}` : terrain?.description ?? "Reveal by Exploration."}</span>
    ${markers.length ? `<small>${markers.join(" В· ")}</small>` : ""}`;
  const boardRect = canvas.getBoundingClientRect();
  tooltip.style.left = `${Math.min(boardRect.width - 230, Math.max(8, event.clientX - boardRect.left + 14))}px`;
  tooltip.style.top = `${Math.min(boardRect.height - 90, Math.max(8, event.clientY - boardRect.top + 14))}px`;
  tooltip.hidden = false;
}

function beginBoardPan(event) {
  if (event.button != null && event.button !== 0) return;
  boardPointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
  if (boardPointers.size === 2) {
    const [first, second] = [...boardPointers.values()];
    pinchDistance = Math.hypot(second.x - first.x, second.y - first.y);
    suppressBoardClick = true;
    cameraGesture = null;
    return;
  }
  cameraGesture = {
    pointerId: event.pointerId,
    x: event.clientX,
    y: event.clientY,
    startX: event.clientX,
    startY: event.clientY,
  };
  canvas.setPointerCapture?.(event.pointerId);
}

function moveBoardPan(event) {
  if (boardPointers.has(event.pointerId)) {
    boardPointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
  }
  if (boardPointers.size === 2) {
    const [first, second] = [...boardPointers.values()];
    const distance = Math.hypot(second.x - first.x, second.y - first.y);
    if (pinchDistance && distance > 0) {
      zoomBoard(distance / pinchDistance, (first.x + second.x) / 2, (first.y + second.y) / 2);
    }
    pinchDistance = distance;
    suppressBoardClick = true;
    return;
  }
  if (!cameraGesture || cameraGesture.pointerId !== event.pointerId) {
    renderHexTooltip(event);
    return;
  }
  const dx = event.clientX - cameraGesture.x;
  const dy = event.clientY - cameraGesture.y;
  if (Math.hypot(event.clientX - cameraGesture.startX, event.clientY - cameraGesture.startY) > 5) {
    disableFitBoardLock();
    suppressBoardClick = true;
    $("#hex-tooltip").hidden = true;
  }
  fit.offsetX += dx;
  fit.offsetY += dy;
  cameraGesture.x = event.clientX;
  cameraGesture.y = event.clientY;
  cameraInitialized = true;
  drawBoard();
}

function endBoardPan(event) {
  boardPointers.delete(event.pointerId);
  if (boardPointers.size < 2) pinchDistance = null;
  if (cameraGesture?.pointerId === event.pointerId) {
    canvas.releasePointerCapture?.(event.pointerId);
    cameraGesture = null;
  }
}

function factionAction() {
  const player = currentPlayer();
  const ability = FACTIONS[player.faction].ability;
  const unit = selectedUnit();
  if (!unit) return showError("Select the unit involved in the faction action first.");
  auditSelection("ui.action.select", {
    unitId: unit.id,
    actionType: "faction",
    ability,
  }, `${player.name} selects ${ability}.`);
  if (ability === "tacticalRelocation") {
    if (unit.controllerId !== player.id || unit.faction !== "humans" || unit.state !== "alive") {
      return showError("Select an Alive Human controlled by the current player as the Tactical Relocation source.");
    }
    if (view.activatedThisTurn.includes(unit.id)) {
      return showError("The Tactical Relocation source must be a Human that has not activated this Player Turn.");
    }
  }
  const abilityInfo = factionAbilityInfo[ability];
  declaration = {
    type: "faction",
    ability,
    sourceId: unit.id,
    actionIndex: "faction",
    targetIds: ability === "sporeRebirth" && unit.state === "wounded" ? [unit.id] : [],
    destinationId: null,
    skill: {
      name: translate(abilityInfo.nameKey),
      category: "faction",
      success: 3,
      description: translate(abilityInfo.descriptionKey),
      additionalRules: [],
      diceText: "3-4-5-6 (d6)",
      printedProperties: ["Once per Player Turn"],
      insight: "",
    },
  };
  declaration.spec = declarationSpec(declaration);
  $("#board-prompt").textContent = instructionFor(declaration);
  render();
  requestAnimationFrame(() => $("#declaration").scrollIntoView({ behavior: "smooth", block: "nearest" }));
}

function endTurn() {
  auditSelection("ui.turn.finish.select", {
    playerId: currentPlayer()?.id ?? null,
  }, `${currentPlayer()?.name ?? "Player"} selects Finish Player Turn.`);
  declaration = null;
  callEngine(() => engine.endPlayerTurn());
  if (view.pending?.[0]?.type === "savageChoice") {
    selectedUnitId = view.pending[0].savageId;
    selectedCellId = selectedUnit()?.cellId ?? null;
    const controller = view.players.find((player) => player.id === view.pending[0].controllerId);
    $("#handoff-name").textContent = `Pass to ${controller?.name ?? "Savage controller"} for the Savage choice`;
  } else {
    selectedUnitId = legalOwnedUnits()[0]?.id ?? null;
    selectedCellId = selectedUnit()?.cellId ?? null;
    $("#handoff-name").textContent = `Pass to ${currentPlayer().name}`;
  }
  if (view.phase !== "gameOver" && !pendingDaiController() && !currentDaiPlayer()) {
    $("#handoff-dialog").showModal();
  } else if ($("#handoff-dialog").open) {
    $("#handoff-dialog").close();
  }
  render();
}

function callEngine(callback) {
  const logCount = view?.log?.length ?? 0;
  const previousRoll = JSON.stringify(view?.lastRoll ?? null);
  try {
    callback();
    clearTimeout(toastTimer);
    $("#toast").classList.remove("show");
    $("#toast").textContent = "";
    showResolutionMessage(logCount, previousRoll);
  } catch (error) {
    engine?.recordAudit("engine.command.error", {
      code: error instanceof RuleError ? error.code : "UNEXPECTED",
      corrections: error instanceof RuleError ? error.corrections ?? [] : [],
    }, error.message);
    persistGame();
    showError(error instanceof RuleError ? `${error.message}${error.corrections?.length ? ` ${error.corrections.join(" ")}` : ""}` : error.message);
  }
}

function showResolutionMessage(previousLogCount, previousRoll) {
  if (!view) return;
  const newRolls = JSON.stringify(view.lastRoll ?? null) !== previousRoll && view.lastRoll ? [view.lastRoll] : [];
  const importantTypes = new Set(["skill", "move", "damage", "wound", "death", "kill", "summon", "revive", "faction", "trophy", "exploration", "savage", "effect", "control"]);
  const resultLogs = (view.log ?? []).slice(previousLogCount).filter((entry) => importantTypes.has(entry.type));
  if (!newRolls.length && !resultLogs.length) return;
  const lines = newRolls.map((roll) =>
    `рџЋІ ${roll.skillName}: ${roll.final}${roll.required ? ` (needs ${roll.required}+)` : ""} вЂ” ${roll.success == null ? "ROLLED" : roll.success ? "SUCCESS" : "FAILURE"}`);
  for (const entry of resultLogs.slice(-3)) {
    if (!lines.includes(entry.message)) lines.push(entry.message);
  }
  showMessage(lines.join("\n"), "notice", 6200);
}

function showError(message) {
  showMessage(message, "error", 4200);
}

function showMessage(message, kind, duration) {
  clearTimeout(toastTimer);
  $("#toast").textContent = message;
  $("#toast").classList.toggle("notice", kind === "notice");
  $("#toast").classList.add("show");
  toastTimer = setTimeout(() => $("#toast").classList.remove("show"), duration);
}

function renderTestLab() {
  if (!view || view.scenario.mode !== "testSandbox") return;
  const root = $("#test-lab-controls");
  const cell = view.cells[selectedCellId];
  const tile = cell ? view.tiles[cell.tileId] : null;
  const unit = selectedUnit();
  const unitTypes = Object.values(UNITS).sort((a, b) =>
    a.faction.localeCompare(b.faction) || a.name.localeCompare(b.name));
  const trophyTypes = unitTypes.filter((card) => card.trophies.length);
  const playerOptions = (selectedId) => view.players.map((player) =>
    `<option value="${player.id}" ${player.id === selectedId ? "selected" : ""}>${player.name}</option>`).join("");
  const unitOptions = unitTypes.map((card) =>
    `<option value="${card.id}">${card.faction} / ${card.origin} вЂ” ${card.name}</option>`).join("");
  const trophyOptions = trophyTypes.map((card) =>
    `<option value="${card.id}">${card.name}: ${card.trophies.map((entry) => entry.name).join(" + ")}</option>`).join("");

  root.innerHTML = `
    <div class="lab-group">
      <strong>Scenario turn</strong>
      <label>Active side<select id="lab-active-side">${playerOptions(currentPlayer().id)}</select></label>
      <label>Faction ability<select id="lab-faction">
        ${factionOrder.map((id) => `<option value="${id}" ${currentPlayer().faction === id ? "selected" : ""}>${FACTIONS[id].name}</option>`).join("")}
      </select></label>
      <button id="lab-reset-turn" type="button">Reset activations for this side</button>
      <label>Force next natural d6
        <select id="lab-next-roll">
          ${[1, 2, 3, 4, 5, 6].map((roll) => `<option value="${roll}" ${view.testNextRoll === roll ? "selected" : ""}>${roll}</option>`).join("")}
        </select>
      </label>
      <button id="lab-queue-roll" type="button">Queue d6${view.testNextRoll ? ` (currently ${view.testNextRoll})` : ""}</button>
    </div>
    <div class="lab-group">
      <strong>Selected hex and tile</strong>
      <p class="unit-meta">${cell ? `${cell.localLabel ?? cell.id} В· ${cell.id} В· ${tile?.id}` : "Click a hex on the board."}</p>
      <button id="lab-toggle-tile" type="button" ${tile ? "" : "disabled"}>
        ${tile?.faceDown ? "Reveal selected tile" : "Hide selected tile"}
      </button>
    </div>
    <div class="lab-group">
      <strong>Add any unit</strong>
      <label>Unit card<select id="lab-unit-type">${unitOptions}</select></label>
      <label>Side<select id="lab-unit-side">${playerOptions(currentPlayer().id)}</select></label>
      <button id="lab-add-unit" class="primary" type="button" ${!cell || cell.occupantId || !cell.revealed ? "disabled" : ""}>
        Add on selected hex
      </button>
    </div>
    <div class="lab-group ${unit ? "" : "lab-disabled"}">
      <strong>Edit selected unit</strong>
      ${unit ? `
        <p class="unit-meta">${UNITS[unit.type].name} В· ${unit.id}</p>
        <label>Side<select id="lab-owner">${playerOptions(unit.ownerId)}</select></label>
        <div class="lab-row">
          <button id="lab-alive" type="button">Alive</button>
          <button id="lab-wounded" type="button">Wounded</button>
        </div>
        <label>Skip markers<input id="lab-skip" type="number" min="0" max="99" value="${unit.skipMarkers}"></label>
        <button id="lab-set-skip" type="button">Set skip markers</button>
        <button id="lab-move-unit" type="button" ${!cell || cell.occupantId && cell.occupantId !== unit.id || !cell.revealed ? "disabled" : ""}>
          Reposition to selected hex
        </button>
        <label>Add printed trophy<select id="lab-trophy-type">${trophyOptions}</select></label>
        <button id="lab-add-trophy" type="button">Add trophy</button>
        ${unit.trophies.length ? `<div class="lab-trophies">${unit.trophies.map((trophy, index) =>
          `<button type="button" data-lab-remove-trophy="${index}">Remove ${trophy.name}</button>`).join("")}</div>` : ""}
        <button id="lab-remove-unit" class="danger" type="button">Remove unit</button>
      ` : `<p class="muted">Click a unit token to edit its side, state, trophies, or position.</p>`}
    </div>`;

  $("#lab-active-side").addEventListener("change", (event) => {
    callEngine(() => engine.testResetTurn(event.target.value));
    selectedUnitId = null;
    render();
  });
  $("#lab-faction").addEventListener("change", (event) =>
    callEngine(() => engine.testSetPlayerFaction(currentPlayer().id, event.target.value)));
  $("#lab-reset-turn").addEventListener("click", () =>
    callEngine(() => engine.testResetTurn($("#lab-active-side").value)));
  $("#lab-queue-roll").addEventListener("click", () =>
    callEngine(() => engine.testSetNextRoll(Number($("#lab-next-roll").value))));
  $("#lab-toggle-tile").addEventListener("click", () => {
    if (tile) callEngine(() => engine.testSetTileRevealed(tile.id, tile.faceDown));
  });
  $("#lab-add-unit").addEventListener("click", () => {
    let created = null;
    callEngine(() => {
      created = engine.testAddUnit({
        type: $("#lab-unit-type").value,
        ownerId: $("#lab-unit-side").value,
        cellId: selectedCellId,
      });
    });
    if (created) {
      selectedUnitId = created.id;
      render();
    }
  });
  if (!unit) return;
  $("#lab-owner").addEventListener("change", (event) =>
    callEngine(() => engine.testAssignUnit(unit.id, event.target.value)));
  $("#lab-alive").addEventListener("click", () => callEngine(() => engine.testSetUnitState(unit.id, "alive")));
  $("#lab-wounded").addEventListener("click", () => callEngine(() => engine.testSetUnitState(unit.id, "wounded")));
  $("#lab-set-skip").addEventListener("click", () =>
    callEngine(() => engine.testSetSkipMarkers(unit.id, $("#lab-skip").value)));
  $("#lab-move-unit").addEventListener("click", () =>
    callEngine(() => engine.testMoveUnit(unit.id, selectedCellId)));
  $("#lab-add-trophy").addEventListener("click", () =>
    callEngine(() => engine.testAddTrophy(unit.id, $("#lab-trophy-type").value)));
  root.querySelectorAll("[data-lab-remove-trophy]").forEach((button) => {
    button.addEventListener("click", () =>
      callEngine(() => engine.testRemoveTrophy(unit.id, Number(button.dataset.labRemoveTrophy))));
  });
  $("#lab-remove-unit").addEventListener("click", () => {
    callEngine(() => engine.testRemoveUnit(unit.id));
    selectedUnitId = null;
    render();
  });
}

function renderLog() {
  const entries = view.log.slice(-80).reverse();
  $("#game-log").innerHTML = entries.map((entry) => {
    const time = entry.timestamp
      ? new Date(entry.timestamp).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" })
      : "legacy";
    return `<li><strong>${time} В· R${entry.round} В· ${entry.type}</strong><br>${entry.message}</li>`;
  }).join("");
}

$("#player-count").addEventListener("change", playerSetupRows);
$("#savage-control-mode").addEventListener("change", renderSavageControlDescription);
$("#game-mode").addEventListener("change", renderGameModeDescription);
$("#last-setup").addEventListener("click", () => {
  const setup = readLastSetupConfiguration();
  if (setup) applySetupConfiguration(setup, "Previous game setup restored.");
});
$("#default-setup").addEventListener("click", () => {
  applySetupConfiguration(defaultSetupConfiguration(), "Default setup restored.");
});
$("#new-game").addEventListener("click", () => {
  daiPaused = true;
  daiStepRequested = false;
  if (daiTimer) {
    clearTimeout(daiTimer);
    daiTimer = null;
  }
  if (view) render();
  const dialog = $("#setup-dialog");
  if (dialog.open) dialog.close();
  dialog.showModal();
});
$("#resume-game").addEventListener("click", restoreSavedGame);
$("#setup-resume").addEventListener("click", restoreSavedGame);
document.querySelectorAll("[data-inspector-tab]").forEach((button) => {
  button.addEventListener("click", () => {
    activeInspectorTab = button.dataset.inspectorTab;
    renderInspectorTabs();
  });
});
$("#setup-form").addEventListener("submit", (event) => {
  event.preventDefault();
  callEngine(beginGame);
});
$("#execute-action").addEventListener("click", executeDeclaration);
$("#clear-action").addEventListener("click", () => {
  auditSelection("ui.declaration.clear", {
    actionType: declaration?.type ?? null,
    skillId: declaration?.skill?.id ?? null,
  }, "Current declaration cleared.");
  declaration = null;
  render();
});
$("#end-activation").addEventListener("click", () => {
  auditSelection("ui.activation.pass.select", {
    unitId: view.activation?.unitId ?? selectedUnitId,
  }, "Pass Activation selected.");
  declaration = null;
  callEngine(() => engine.endActivation("pass"));
  selectNextAvailableUnit();
  render();
});
$("#end-turn").addEventListener("click", endTurn);
$("#dai-toggle").addEventListener("click", () => {
  if (daiPaused) {
    daiPaused = false;
    daiFailure = null;
    scheduleDaiControl();
  } else {
    daiPaused = true;
    daiStepRequested = false;
    if (daiTimer) {
      clearTimeout(daiTimer);
      daiTimer = null;
    }
  }
  render();
});
$("#dai-step").addEventListener("click", () => {
  if (daiTimer) {
    clearTimeout(daiTimer);
    daiTimer = null;
  }
  daiPaused = true;
  daiStepRequested = true;
  daiFailure = null;
  scheduleDaiControl();
  render();
});
$("#faction-action").addEventListener("click", factionAction);
$("#fit-board").addEventListener("click", () => {
  fitBoardLocked = !fitBoardLocked;
  if (fitBoardLocked) fitBoard();
  renderFitBoardControl();
  drawBoard();
});
$("#zoom-out").addEventListener("click", () => zoomBoard(1 / CAMERA_CONFIG.zoomFactor));
$("#zoom-in").addEventListener("click", () => zoomBoard(CAMERA_CONFIG.zoomFactor));
$("#focus-active").addEventListener("click", focusActiveUnit);
$("#accept-handoff").addEventListener("click", () => $("#handoff-dialog").close());
$("#add-ruling").addEventListener("click", () => {
  const text = prompt("Record a house ruling for this game:");
  if (text) engine.addHouseRuling(text);
});
$("#export-audit").addEventListener("click", downloadAudit);
canvas.addEventListener("click", canvasClick);
canvas.addEventListener("pointerdown", beginBoardPan);
canvas.addEventListener("pointermove", moveBoardPan);
canvas.addEventListener("pointerup", endBoardPan);
canvas.addEventListener("pointercancel", endBoardPan);
canvas.addEventListener("pointerleave", (event) => {
  $("#hex-tooltip").hidden = true;
  endBoardPan(event);
});
canvas.addEventListener("wheel", (event) => {
  event.preventDefault();
  zoomBoard(event.deltaY < 0 ? CAMERA_CONFIG.zoomFactor : 1 / CAMERA_CONFIG.zoomFactor, event.clientX, event.clientY);
}, { passive: false });
window.addEventListener("resize", () => {
  if (fitBoardLocked || !cameraInitialized) fitBoard();
  drawBoard();
});

prepareSavageControlOptions();
playerSetupRows();
updateLastSetupControl();
updateResumeControls();
const initialSetupDialog = $("#setup-dialog");
if (initialSetupDialog.open) initialSetupDialog.close();
initialSetupDialog.showModal();

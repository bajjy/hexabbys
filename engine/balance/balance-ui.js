import {
  BALANCE_CONFIG,
  createBalanceReport,
  matchupSchedule,
  percentage,
  registerBalanceGame,
  runBalanceGame,
} from "./balance-runner.js";
import { FACTIONS, UNITS } from "../engine.js";

const $ = (selector) => document.querySelector(selector);
const REPORT_STORAGE_KEY = "hexabbys.balance.report.v1";
const recentDisplayLimit = 36;

let report = null;
let schedule = [];
let stopRequested = false;
let running = false;
let timer = null;

function readOptions() {
  return {
    gamesPerMatchup: Math.max(BALANCE_CONFIG.minimumGamesPerMatchup, Math.min(
      BALANCE_CONFIG.maximumGamesPerMatchup,
      Number($("#games-per-matchup").value) || BALANCE_CONFIG.defaultGamesPerMatchup,
    )),
    squadMode: $("#squad-mode").value,
    maximumTurns: Math.max(20, Math.min(300, Number($("#maximum-turns").value) || BALANCE_CONFIG.defaultMaximumTurns)),
  };
}

function persistReport() {
  if (!report) return;
  try {
    localStorage.setItem(REPORT_STORAGE_KEY, JSON.stringify(report));
  } catch (error) {
    console.warn("Unable to save the Balance Lab report.", error);
  }
}

function loadReport() {
  try {
    const saved = JSON.parse(localStorage.getItem(REPORT_STORAGE_KEY) ?? "null");
    return saved?.version === 1 ? saved : null;
  } catch {
    return null;
  }
}

function formatPercent(value) {
  return `${value.toFixed(1)}%`;
}

function average(total, count) {
  return count ? total / count : 0;
}

function validGames(entry) {
  return entry.wins + entry.losses + entry.draws;
}

function confidenceHalfWidth(entry) {
  const decisive = entry.wins + entry.losses;
  if (!decisive) return 0;
  const probability = entry.wins / decisive;
  return 1.96 * Math.sqrt((probability * (1 - probability)) / decisive) * 100;
}

function factionHtml(faction, entry) {
  const valid = validGames(entry);
  const decisive = entry.wins + entry.losses;
  const rate = decisive ? percentage(entry.wins, decisive) : 0;
  const survival = entry.games ? entry.survival.alive / entry.games : 0;
  return `<article class="faction-stat">
    <h3>${FACTIONS[faction].name}</h3>
    <div class="rate">${formatPercent(rate)}</div>
    <p>Decisive win rate · ±${confidenceHalfWidth(entry).toFixed(1)}pp 95% approximation</p>
    <small>${entry.wins} wins · ${entry.losses} losses · ${entry.draws} draws · ${entry.invalid} invalid</small>
    <small>Valid games: ${valid} · average rounds: ${average(entry.roundTotal, entry.games).toFixed(1)}</small>
    <small>Average surviving Core Units: ${survival.toFixed(2)} alive · ${(entry.survival.wounded / Math.max(1, entry.games)).toFixed(2)} wounded</small>
  </article>`;
}

function renderFactionSummary() {
  const root = $("#faction-summary");
  if (!report?.progress.completed) {
    root.className = "faction-summary empty";
    root.textContent = "Run a suite to calculate faction results.";
    return;
  }
  root.className = "faction-summary";
  root.innerHTML = BALANCE_CONFIG.factions.map((faction) => factionHtml(faction, report.factions[faction])).join("");
}

function renderMatchups() {
  const root = $("#matchup-summary");
  const entries = Object.values(report?.matchups ?? {});
  if (!entries.length) {
    root.className = "matchup-summary empty";
    root.textContent = "Every pair is played equally from both starting positions.";
    return;
  }
  root.className = "matchup-summary";
  root.innerHTML = `<table class="matrix-table"><thead><tr><th>Matchup</th><th>Wins</th><th>Game length</th><th>First-side advantage</th></tr></thead><tbody>${entries.map((entry) => {
    const [left, right] = entry.factions;
    const valid = entry.games - entry.timeouts - entry.errors;
    return `<tr>
      <td><strong>${FACTIONS[left].name} × ${FACTIONS[right].name}</strong><span>${entry.games} simulated games</span></td>
      <td><div class="matchup-wins"><span>${FACTIONS[left].name}: ${entry.wins[left] ?? 0}</span><span>${FACTIONS[right].name}: ${entry.wins[right] ?? 0}</span><span>Draws: ${entry.draws}</span></div></td>
      <td>${average(entry.roundTotal, entry.games).toFixed(1)} average rounds</td>
      <td>${valid ? formatPercent(percentage(entry.firstSideWins, valid)) : "—"}</td>
    </tr>`;
  }).join("")}</tbody></table>`;
}

function renderDistributions() {
  const root = $("#distribution-summary");
  if (!report?.progress.completed) {
    root.className = "distribution-summary empty";
    root.textContent = "Timeouts and engine errors are excluded from win rate and always shown here.";
    return;
  }
  const total = report.progress.completed;
  const integrity = report.outcomes.timeout + report.outcomes.error;
  root.className = "distribution-summary";
  root.innerHTML = `<div class="distribution-grid">
    <div><h3>Terminal outcomes</h3>
      ${Object.entries(report.outcomes).map(([key, count]) => `<div class="distribution-row"><span>${key}</span><b>${count} · ${formatPercent(percentage(count, total))}</b></div>`).join("")}
    </div>
    <div><h3>Round-length distribution</h3>
      ${BALANCE_CONFIG.lengthBuckets.map((bucket) => `<div class="distribution-row"><span>${bucket.label}</span><b>${report.lengthDistribution[bucket.id]} · ${formatPercent(percentage(report.lengthDistribution[bucket.id], total))}</b></div>`).join("")}
    </div>
  </div>
  <div class="distribution-row"><span>First-player decisive wins</span><b>${formatPercent(percentage(report.firstPlayer.wins, report.firstPlayer.wins + report.firstPlayer.losses))}</b></div>
  ${integrity ? `<p class="integrity-warning">${integrity} game${integrity === 1 ? " was" : "s were"} invalid (${report.outcomes.timeout} timeout, ${report.outcomes.error} error). They are excluded from win-rate calculations; inspect the recent-game log and downloaded report.</p>` : ""}`;
}

function renderRecentGames() {
  const root = $("#recent-games");
  const games = (report?.games ?? []).slice(-recentDisplayLimit).reverse();
  $("#recent-games-count").textContent = games.length ? `${games.length} most recent` : "";
  if (!games.length) {
    root.innerHTML = "<li>No simulations yet.</li>";
    return;
  }
  root.innerHTML = games.map((game) => {
    const result = game.terminal === "victory"
      ? `${FACTIONS[game.winnerFaction].name} wins`
      : game.terminal;
    const title = game.error || game.finalLog.map((entry) => `R${entry.round} ${entry.type}: ${entry.message}`).join("\n");
    const firstSquad = (game.firstSquad ?? []).map((unitId) => UNITS[unitId]?.name ?? unitId).join(", ");
    const secondSquad = (game.secondSquad ?? []).map((unitId) => UNITS[unitId]?.name ?? unitId).join(", ");
    return `<li class="${game.terminal}" title="${title.replaceAll('"', "&quot;")}">
      <strong>${FACTIONS[game.firstFaction].name} vs ${FACTIONS[game.secondFaction].name}</strong>
      <span>${result} · R${game.rounds} · ${game.durationMs.toFixed(0)}ms · map ${game.mapSeed}</span>
      <small>${firstSquad || "Squad unavailable"} vs ${secondSquad || "Squad unavailable"}</small>
    </li>`;
  }).join("");
}

function render() {
  const completed = report?.progress.completed ?? 0;
  const total = report?.progress.total ?? 0;
  $("#balance-status").textContent = report?.status === "running" ? "Running simulation" : report?.status === "stopped" ? "Stopped" : report?.status === "complete" ? "Complete" : "Ready";
  $("#balance-count").textContent = `${completed} / ${total} games`;
  $("#balance-progress-bar").style.width = `${total ? Math.min(100, (completed / total) * 100) : 0}%`;
  $("#balance-current").textContent = report?.progress.current
    ? `Current: ${FACTIONS[report.progress.current.firstFaction].name} vs ${FACTIONS[report.progress.current.secondFaction].name} · game ${report.progress.current.index + 1}`
    : report?.completedAt ? `Finished ${new Date(report.completedAt).toLocaleString()}` : "Choose settings, then run all three faction matchups.";
  $("#run-balance").disabled = running;
  $("#stop-balance").disabled = !running;
  $("#download-report").disabled = !report?.progress.completed;
  renderFactionSummary();
  renderMatchups();
  renderDistributions();
  renderRecentGames();
}

function finishRun(status) {
  running = false;
  stopRequested = false;
  timer = null;
  report.status = status;
  report.completedAt = new Date().toISOString();
  report.progress.current = null;
  persistReport();
  render();
}

function runNextGame() {
  if (!running || !report) return;
  if (stopRequested || !schedule.length) {
    finishRun(stopRequested ? "stopped" : "complete");
    return;
  }
  const next = schedule.shift();
  report.progress.current = next;
  const result = runBalanceGame(next.firstFaction, next.secondFaction, report.options);
  registerBalanceGame(report, result);
  persistReport();
  render();
  timer = window.setTimeout(runNextGame, 0);
}

function startRun() {
  const options = readOptions();
  report = createBalanceReport(options);
  schedule = matchupSchedule(BALANCE_CONFIG.factions, options.gamesPerMatchup);
  report.progress.total = schedule.length;
  report.status = "running";
  running = true;
  stopRequested = false;
  persistReport();
  render();
  timer = window.setTimeout(runNextGame, 0);
}

function downloadReport() {
  if (!report) return;
  const blob = new Blob([JSON.stringify(report, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = `hexabbys-balance-${report.startedAt.replaceAll(/[:.]/g, "-")}.json`;
  anchor.click();
  URL.revokeObjectURL(url);
}

$("#balance-form").addEventListener("submit", (event) => {
  event.preventDefault();
  if (running) return;
  startRun();
});
$("#stop-balance").addEventListener("click", () => { stopRequested = true; });
$("#download-report").addEventListener("click", downloadReport);
$("#load-last-report").addEventListener("click", () => {
  const saved = loadReport();
  if (!saved) return;
  report = saved;
  report.status = report.status === "running" ? "stopped" : report.status;
  schedule = [];
  running = false;
  stopRequested = false;
  render();
});

render();

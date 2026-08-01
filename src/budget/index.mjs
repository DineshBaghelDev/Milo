/**
 * Budget controller — tracks agent usage and enforces quotas.
 * State lives in ~/.openclaw/milo-budget.json (excluded from git).
 *
 * Thresholds:
 *   70% → warn in digest
 *   85% → warn in Telegram
 *   95% → block new paid agent spawns
 *  100% → hard stop
 */

import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { join } from "node:path";
import os from "node:os";

const BUDGET_FILE = join(os.homedir(), ".openclaw", "milo-budget.json");

const DEFAULTS = {
  version: 1,
  monthlyLimitUsd: 20.00,
  maxConcurrentPaidAgents: 3,
  thresholds: { warn: 0.70, notifyOwner: 0.85, blockNew: 0.95 },
  sessions: {},
  monthlySpendUsd: 0,
  activePaidAgents: [],
  resetDay: 1, // reset on 1st of month
  lastReset: null,
};

function load() {
  if (!existsSync(BUDGET_FILE)) return { ...DEFAULTS, lastReset: new Date().toISOString() };
  try {
    return { ...DEFAULTS, ...JSON.parse(readFileSync(BUDGET_FILE, "utf8")) };
  } catch {
    return { ...DEFAULTS, lastReset: new Date().toISOString() };
  }
}

function save(state) {
  writeFileSync(BUDGET_FILE, JSON.stringify(state, null, 2), "utf8");
}

function maybeReset(state) {
  const now = new Date();
  const lastReset = state.lastReset ? new Date(state.lastReset) : null;
  if (!lastReset || (now.getMonth() !== lastReset.getMonth() || now.getFullYear() !== lastReset.getFullYear())) {
    state.monthlySpendUsd = 0;
    state.sessions = {};
    state.lastReset = now.toISOString();
  }
}

/** Get current budget status. */
export function getBudgetStatus() {
  const state = load();
  maybeReset(state);
  save(state);

  const pct = state.monthlySpendUsd / state.monthlyLimitUsd;
  const { warn, notifyOwner, blockNew } = state.thresholds;

  return {
    monthlySpendUsd: state.monthlySpendUsd,
    monthlyLimitUsd: state.monthlyLimitUsd,
    percentUsed: Math.round(pct * 1000) / 10,
    activePaidAgents: state.activePaidAgents.length,
    maxConcurrentPaidAgents: state.maxConcurrentPaidAgents,
    status: pct >= 1.0 ? "hard_stop"
          : pct >= blockNew ? "block_new"
          : pct >= notifyOwner ? "notify_owner"
          : pct >= warn ? "warn"
          : "ok",
    canSpawnPaidAgent: pct < blockNew && state.activePaidAgents.length < state.maxConcurrentPaidAgents,
  };
}

/** Record spend from a completed agent session. */
export function recordSpend({ agentId, sessionId, costUsd }) {
  const state = load();
  maybeReset(state);
  state.monthlySpendUsd = Math.round((state.monthlySpendUsd + costUsd) * 10000) / 10000;
  state.sessions[sessionId] = { agentId, costUsd, recordedAt: new Date().toISOString() };
  save(state);
  return getBudgetStatus();
}

/** Track a paid agent becoming active. */
export function registerActivePaidAgent({ agentId, sessionId }) {
  const state = load();
  maybeReset(state);
  if (!state.activePaidAgents.find(a => a.sessionId === sessionId)) {
    state.activePaidAgents.push({ agentId, sessionId, startedAt: new Date().toISOString() });
  }
  save(state);
  return getBudgetStatus();
}

/** Mark a paid agent as finished. */
export function deregisterActivePaidAgent({ sessionId }) {
  const state = load();
  state.activePaidAgents = state.activePaidAgents.filter(a => a.sessionId !== sessionId);
  save(state);
  return getBudgetStatus();
}

/** Update the monthly limit (owner-only). */
export function setMonthlyLimit({ limitUsd }) {
  const state = load();
  state.monthlyLimitUsd = limitUsd;
  save(state);
  return getBudgetStatus();
}

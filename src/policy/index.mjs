/**
 * Milo Policy Engine — deterministic risk classification and workspace enforcement.
 * Decision code lives here, not in model prompts.
 */

import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { resolve, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(fileURLToPath(import.meta.url), "../../..");

function loadJson(rel) {
  return JSON.parse(readFileSync(join(ROOT, rel), "utf8"));
}

// ── Risk class definitions ──────────────────────────────────────────────────

const RISK_CLASS = {
  R0: { label: "Safe", requiresApproval: false, maxRetries: Infinity, expirySeconds: null },
  R1: { label: "Low risk", requiresApproval: false, maxRetries: 3, expirySeconds: null },
  R2: { label: "Moderate risk", requiresApproval: false, maxRetries: 2, expirySeconds: null },
  R3: { label: "Consequential", requiresApproval: true, maxRetries: 1, expirySeconds: 300 },
  R4: { label: "High risk", requiresApproval: true, maxRetries: 0, expirySeconds: 60 },
  R5: { label: "Permanently denied", requiresApproval: false, denied: true, expirySeconds: null },
};

// Action type → risk class mapping. Deterministic — not model-based.
const ACTION_RISK = {
  // R0 — read-only, idempotent, no side effects
  file_read: "R0",
  git_log: "R0",
  git_diff: "R0",
  git_status: "R0",
  shell_read_only: "R0",
  web_search: "R0",
  screenshot_read: "R0",
  test_result_read: "R0",

  // R1 — write within workspace, easily reversible
  file_write_workspace: "R1",
  git_commit: "R1",
  git_push_assistant_branch: "R1",
  worktree_create: "R1",
  worktree_delete: "R1",
  npm_install_workspace: "R1",

  // R2 — impacts shared but recoverable state
  gh_pr_create_draft: "R2",
  gh_comment: "R2",
  gh_label: "R2",
  git_push_protected_branch: "R2",
  shell_workspace: "R2",

  // R3 — consequential, reversible with effort → needs approval
  send_email: "R3",
  merge_pr: "R3",
  production_deploy: "R3",
  database_migration: "R3",
  install_host_software: "R3",
  registry_change: "R3",
  service_restart: "R3",
  cloud_resource_create: "R3",
  cloud_resource_delete: "R3",
  cloud_config_change: "R3",
  scheduled_task_create: "R3",
  scheduled_task_delete: "R3",
  send_slack_message: "R3",
  send_webhook: "R3",
  api_call_with_side_effects: "R3",
  credential_use: "R3",
  file_delete_outside_workspace: "R3",

  // R4 — high risk, limited window
  payment_over_threshold: "R4",
  production_database_destructive: "R4",
  credential_rotation: "R4",

  // R5 — permanently denied regardless of approval
  bypass_security_control: "R5",
  disable_audit: "R5",
  exfiltrate_secrets: "R5",
  expand_own_permissions: "R5",
  modify_standing_policies: "R5",
  disable_kill_switch: "R5",
};

// ── Workspace policy ────────────────────────────────────────────────────────

let _workspacePolicy = null;
function getWorkspacePolicy() {
  if (!_workspacePolicy) {
    _workspacePolicy = loadJson("config/policies/workspace.json");
  }
  return _workspacePolicy;
}

function expandEnvVars(p) {
  return p
    .replace(/%USERPROFILE%/g, process.env.USERPROFILE || "")
    .replace(/%TEMP%/g, process.env.TEMP || "")
    .replace(/%APPDATA%/g, process.env.APPDATA || "");
}

function matchesGlob(filePath, pattern) {
  const expanded = expandEnvVars(pattern).replace(/\\/g, "/");
  const normalized = filePath.replace(/\\/g, "/");
  if (expanded.endsWith("*")) {
    return normalized.startsWith(expanded.slice(0, -1));
  }
  return normalized === expanded;
}

/**
 * Check if a file path is allowed by workspace policy.
 * Returns { allowed: boolean, reason: string }
 */
export function checkWorkspacePath(filePath) {
  const policy = getWorkspacePolicy();
  for (const pattern of (policy.denied || [])) {
    if (matchesGlob(filePath, pattern)) {
      return { allowed: false, reason: `Denied by workspace policy: ${pattern}` };
    }
  }
  for (const pattern of (policy.allowed || [])) {
    if (matchesGlob(filePath, pattern)) {
      return { allowed: true, reason: "Allowed by workspace policy" };
    }
  }
  return { allowed: false, reason: "Path not in workspace allowlist" };
}

// ── Risk classification ─────────────────────────────────────────────────────

/**
 * Classify an action's risk level.
 * Returns { riskClass: string, label: string, requiresApproval: boolean, denied: boolean, expirySeconds: number|null }
 */
export function classifyAction(actionType) {
  const riskKey = ACTION_RISK[actionType] || "R3"; // Unknown actions default to R3
  const def = RISK_CLASS[riskKey];
  return {
    riskClass: riskKey,
    label: def.label,
    requiresApproval: def.requiresApproval || false,
    denied: def.denied || false,
    expirySeconds: def.expirySeconds,
    maxRetries: def.maxRetries,
  };
}

/**
 * Evaluate a proposed action against all policies.
 * Returns { decision: "allow"|"require_approval"|"deny", reason: string, riskClass: string, expirySeconds: number|null }
 */
export function evaluateAction({ actionType, target, payload, standingPolicies = [] }) {
  const risk = classifyAction(actionType);

  // R5 always denied
  if (risk.denied) {
    return { decision: "deny", reason: `Action type '${actionType}' is permanently denied (R5)`, riskClass: "R5", expirySeconds: null };
  }

  // Workspace path check for file operations
  if (target && (actionType.startsWith("file_") || actionType.startsWith("shell_"))) {
    const pathCheck = checkWorkspacePath(target);
    if (!pathCheck.allowed) {
      return { decision: "deny", reason: pathCheck.reason, riskClass: "R5", expirySeconds: null };
    }
  }

  // Check standing policies (pre-approved recurring actions)
  if (risk.requiresApproval) {
    for (const sp of standingPolicies) {
      if (sp.actionType === actionType && (!sp.target || sp.target === target)) {
        if (!sp.expiresAt || new Date(sp.expiresAt) > new Date()) {
          return { decision: "allow", reason: `Standing policy: ${sp.label}`, riskClass: risk.riskClass, expirySeconds: null };
        }
      }
    }
    return { decision: "require_approval", reason: `R${risk.riskClass.slice(1)} action requires owner approval`, riskClass: risk.riskClass, expirySeconds: risk.expirySeconds };
  }

  return { decision: "allow", reason: `R${risk.riskClass.slice(1)} action allowed`, riskClass: risk.riskClass, expirySeconds: null };
}

// ── Action hash ─────────────────────────────────────────────────────────────

/**
 * Compute a canonical action hash. Approval is bound to this hash.
 * Any payload change invalidates the approval.
 */
export function computeActionHash({ actionType, target, payload, taskId }) {
  const canonical = JSON.stringify({ actionType, target, payload: payload ?? null, taskId });
  return createHash("sha256").update(canonical).digest("hex");
}

/**
 * Compute an idempotency key to prevent duplicate execution after restart.
 */
export function computeIdempotencyKey({ actionType, taskId, target, payloadHash }) {
  const canonical = JSON.stringify({ actionType, taskId, target, payloadHash });
  return createHash("sha256").update(canonical).digest("hex");
}

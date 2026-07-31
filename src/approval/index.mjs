/**
 * Milo Approval Service — manages pending approvals with hash binding and expiry.
 * In-memory store; persistent storage via OpenClaw's task ledger.
 */

import { computeActionHash } from "../policy/index.mjs";

const pending = new Map(); // actionHash → ApprovalRecord

/**
 * Create a pending approval request.
 * Returns the approval record with actionHash and expiry.
 */
export function requestApproval({ actionType, target, payload, taskId, expirySeconds, payloadPreview, reversible }) {
  const actionHash = computeActionHash({ actionType, target, payload, taskId });
  const expiresAt = expirySeconds ? new Date(Date.now() + expirySeconds * 1000).toISOString() : null;

  const record = {
    actionHash,
    actionType,
    target,
    taskId,
    payloadPreview: payloadPreview ?? JSON.stringify(payload).slice(0, 200),
    reversible: reversible ?? false,
    expiresAt,
    status: "pending",
    requestedAt: new Date().toISOString(),
    decidedAt: null,
    decidedBy: null,
  };

  pending.set(actionHash, record);
  return record;
}

/**
 * Check if an approval exists and is valid for the given action hash.
 * Returns { approved: boolean, reason: string }
 */
export function checkApproval({ actionHash, actionType, target, payload, taskId }) {
  // Recompute hash from current parameters to detect payload tampering
  const currentHash = computeActionHash({ actionType, target, payload, taskId });
  if (currentHash !== actionHash) {
    return { approved: false, reason: "Action hash mismatch — payload may have changed since approval" };
  }

  const record = pending.get(actionHash);
  if (!record) {
    return { approved: false, reason: "No approval record found for this action hash" };
  }
  if (record.status === "denied") {
    return { approved: false, reason: "Approval explicitly denied by owner" };
  }
  if (record.status !== "approved") {
    return { approved: false, reason: "Approval not yet granted" };
  }
  if (record.expiresAt && new Date(record.expiresAt) < new Date()) {
    pending.delete(actionHash);
    return { approved: false, reason: "Approval expired" };
  }
  return { approved: true, reason: "Approved by owner" };
}

/**
 * Record an owner decision on a pending approval.
 * Returns updated record or null if not found.
 */
export function recordDecision({ actionHash, decision, decidedBy }) {
  const record = pending.get(actionHash);
  if (!record) return null;
  record.status = decision; // "approved" | "denied"
  record.decidedAt = new Date().toISOString();
  record.decidedBy = decidedBy;
  return record;
}

/**
 * List all pending (undecided, unexpired) approval requests.
 */
export function listPending() {
  const now = new Date();
  const result = [];
  for (const [hash, record] of pending.entries()) {
    if (record.status === "pending") {
      if (!record.expiresAt || new Date(record.expiresAt) > now) {
        result.push(record);
      } else {
        pending.delete(hash); // Evict expired
      }
    }
  }
  return result;
}

/**
 * Clear a completed/cancelled approval from pending store.
 */
export function clearApproval(actionHash) {
  return pending.delete(actionHash);
}

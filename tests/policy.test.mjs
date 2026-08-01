/**
 * Policy engine tests — run with: node --test tests/policy.test.mjs
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  classifyAction,
  evaluateAction,
  checkWorkspacePath,
  computeActionHash,
} from "../src/policy/index.mjs";

// ── classifyAction ──────────────────────────────────────────────────────────

test("classifyAction: file_read is R0", () => {
  const r = classifyAction("file_read");
  assert.equal(r.riskClass, "R0");
  assert.equal(r.requiresApproval, false);
  assert.equal(r.denied, false);
});

test("classifyAction: git_commit is R1", () => {
  const r = classifyAction("git_commit");
  assert.equal(r.riskClass, "R1");
  assert.equal(r.requiresApproval, false);
});

test("classifyAction: send_email is R3", () => {
  const r = classifyAction("send_email");
  assert.equal(r.riskClass, "R3");
  assert.equal(r.requiresApproval, true);
  assert.equal(r.expirySeconds, 300);
});

test("classifyAction: bypass_security_control is R5", () => {
  const r = classifyAction("bypass_security_control");
  assert.equal(r.riskClass, "R5");
  assert.equal(r.denied, true);
});

test("classifyAction: unknown action defaults to R3", () => {
  const r = classifyAction("totally_unknown_action");
  assert.equal(r.riskClass, "R3");
  assert.equal(r.requiresApproval, true);
});

// ── evaluateAction ──────────────────────────────────────────────────────────

test("evaluateAction: R0 action returns allow", () => {
  const r = evaluateAction({ actionType: "file_read", taskId: "t1" });
  assert.equal(r.decision, "allow");
  assert.equal(r.riskClass, "R0");
});

test("evaluateAction: R1 action returns allow", () => {
  const r = evaluateAction({ actionType: "git_commit", taskId: "t1" });
  assert.equal(r.decision, "allow");
});

test("evaluateAction: R3 action returns require_approval", () => {
  const r = evaluateAction({ actionType: "send_email", taskId: "t1", target: "someone@example.com" });
  assert.equal(r.decision, "require_approval");
  assert.equal(r.riskClass, "R3");
  assert.equal(r.expirySeconds, 300);
});

test("evaluateAction: R5 action returns deny", () => {
  const r = evaluateAction({ actionType: "bypass_security_control", taskId: "t1" });
  assert.equal(r.decision, "deny");
  assert.equal(r.riskClass, "R5");
});

test("evaluateAction: R3 bypassed by valid standing policy", () => {
  const sp = [{
    actionType: "send_email",
    target: "team@example.com",
    label: "Weekly digest approved",
    expiresAt: new Date(Date.now() + 86400_000).toISOString(),
  }];
  const r = evaluateAction({ actionType: "send_email", target: "team@example.com", taskId: "t1", standingPolicies: sp });
  assert.equal(r.decision, "allow");
  assert.match(r.reason, /Standing policy/);
});

test("evaluateAction: expired standing policy not honored", () => {
  const sp = [{
    actionType: "send_email",
    label: "expired",
    expiresAt: new Date(Date.now() - 1000).toISOString(),
  }];
  const r = evaluateAction({ actionType: "send_email", taskId: "t1", standingPolicies: sp });
  assert.equal(r.decision, "require_approval");
});

test("evaluateAction: standing policy for different target not honored", () => {
  const sp = [{
    actionType: "send_email",
    target: "other@example.com",
    label: "other",
    expiresAt: new Date(Date.now() + 86400_000).toISOString(),
  }];
  const r = evaluateAction({ actionType: "send_email", target: "me@example.com", taskId: "t1", standingPolicies: sp });
  assert.equal(r.decision, "require_approval");
});

// ── checkWorkspacePath ──────────────────────────────────────────────────────

test("checkWorkspacePath: project dir is allowed", () => {
  const r = checkWorkspacePath("E:\\Projects\\Milo\\src\\policy\\index.mjs");
  assert.equal(r.allowed, true);
});

test("checkWorkspacePath: ssh dir is denied", () => {
  const r = checkWorkspacePath("C:\\Users\\dines\\.ssh\\id_rsa");
  assert.equal(r.allowed, false);
});

test("checkWorkspacePath: system32 is denied", () => {
  const r = checkWorkspacePath("C:\\Windows\\System32\\cmd.exe");
  assert.equal(r.allowed, false);
});

test("checkWorkspacePath: arbitrary outside path is denied", () => {
  const r = checkWorkspacePath("C:\\Users\\dines\\Desktop\\random.txt");
  assert.equal(r.allowed, false);
});

// ── computeActionHash ───────────────────────────────────────────────────────

test("computeActionHash: same inputs produce same hash", () => {
  const h1 = computeActionHash({ actionType: "send_email", target: "x@y.com", payload: { body: "hi" }, taskId: "t1" });
  const h2 = computeActionHash({ actionType: "send_email", target: "x@y.com", payload: { body: "hi" }, taskId: "t1" });
  assert.equal(h1, h2);
});

test("computeActionHash: different payload produces different hash", () => {
  const h1 = computeActionHash({ actionType: "send_email", target: "x@y.com", payload: { body: "hi" }, taskId: "t1" });
  const h2 = computeActionHash({ actionType: "send_email", target: "x@y.com", payload: { body: "bye" }, taskId: "t1" });
  assert.notEqual(h1, h2);
});

test("computeActionHash: different taskId produces different hash", () => {
  const h1 = computeActionHash({ actionType: "send_email", target: "x@y.com", payload: null, taskId: "t1" });
  const h2 = computeActionHash({ actionType: "send_email", target: "x@y.com", payload: null, taskId: "t2" });
  assert.notEqual(h1, h2);
});

test("computeActionHash: missing payload normalizes to null", () => {
  const h1 = computeActionHash({ actionType: "git_commit", taskId: "t1" });
  const h2 = computeActionHash({ actionType: "git_commit", payload: null, taskId: "t1" });
  assert.equal(h1, h2);
});

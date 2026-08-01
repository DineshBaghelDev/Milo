/**
 * Milo Policy MCP Server
 * Exposes policy enforcement and approval management as MCP tools
 * for the OpenClaw agent to call.
 *
 * Start: node src/mcp/policy-server.mjs
 * Register in OpenClaw gateway as an MCP server.
 */

import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";
import {
  evaluateAction,
  checkWorkspacePath,
  classifyAction,
  computeActionHash,
} from "../policy/index.mjs";
import {
  requestApproval,
  checkApproval,
  recordDecision,
  listPending,
  clearApproval,
} from "../approval/index.mjs";

const server = new McpServer({ name: "milo-policy", version: "0.1.0" });

// ── Tool: evaluate_action ───────────────────────────────────────────────────

server.tool(
  "evaluate_action",
  "Evaluate whether a proposed action is allowed, requires approval, or is denied. Always call this before executing any consequential action.",
  {
    actionType: z.string().describe("Action type key, e.g. 'file_write_workspace', 'send_email', 'git_commit'"),
    target: z.string().optional().describe("Target resource — file path, email address, repo name, etc."),
    payload: z.any().optional().describe("Action payload (will be hashed for approval binding)"),
    taskId: z.string().describe("Owning task ID"),
    standingPolicies: z.array(z.object({
      actionType: z.string(),
      target: z.string().optional(),
      label: z.string(),
      expiresAt: z.string().optional(),
    })).optional().default([]).describe("Currently active standing policies"),
  },
  async ({ actionType, target, payload, taskId, standingPolicies }) => {
    const result = evaluateAction({ actionType, target, payload, taskId, standingPolicies });
    const actionHash = computeActionHash({ actionType, target, payload, taskId });
    return {
      content: [{
        type: "text",
        text: JSON.stringify({ ...result, actionHash }, null, 2),
      }],
    };
  }
);

// ── Tool: check_workspace_path ──────────────────────────────────────────────

server.tool(
  "check_workspace_path",
  "Check if a file path is within the allowed workspace. Call before any file read/write outside the current working directory.",
  {
    filePath: z.string().describe("Absolute path to check"),
  },
  async ({ filePath }) => {
    const result = checkWorkspacePath(filePath);
    return {
      content: [{ type: "text", text: JSON.stringify(result, null, 2) }],
    };
  }
);

// ── Tool: classify_action ───────────────────────────────────────────────────

server.tool(
  "classify_action",
  "Get the risk class (R0–R5) for an action type without executing the full policy evaluation.",
  {
    actionType: z.string().describe("Action type key"),
  },
  async ({ actionType }) => {
    const result = classifyAction(actionType);
    return {
      content: [{ type: "text", text: JSON.stringify(result, null, 2) }],
    };
  }
);

// ── Tool: request_approval ──────────────────────────────────────────────────

server.tool(
  "request_approval",
  "Create a pending approval request for an R3/R4 action. Returns the action hash that must be verified before execution.",
  {
    actionType: z.string(),
    target: z.string().optional(),
    payload: z.any().optional(),
    taskId: z.string(),
    expirySeconds: z.number().optional().describe("How long this approval is valid. Defaults: R3=300s, R4=60s"),
    payloadPreview: z.string().optional().describe("Human-readable summary of what will happen"),
    reversible: z.boolean().optional().default(false),
  },
  async ({ actionType, target, payload, taskId, expirySeconds, payloadPreview, reversible }) => {
    const record = requestApproval({ actionType, target, payload, taskId, expirySeconds, payloadPreview, reversible });
    return {
      content: [{ type: "text", text: JSON.stringify(record, null, 2) }],
    };
  }
);

// ── Tool: check_approval ────────────────────────────────────────────────────

server.tool(
  "check_approval",
  "Verify that an owner approval is valid for the exact action hash. Call immediately before executing an approved action.",
  {
    actionHash: z.string().describe("The action hash returned by request_approval or evaluate_action"),
    actionType: z.string(),
    target: z.string().optional(),
    payload: z.any().optional(),
    taskId: z.string(),
  },
  async ({ actionHash, actionType, target, payload, taskId }) => {
    const result = checkApproval({ actionHash, actionType, target, payload, taskId });
    return {
      content: [{ type: "text", text: JSON.stringify(result, null, 2) }],
    };
  }
);

// ── Tool: record_decision ───────────────────────────────────────────────────

server.tool(
  "record_decision",
  "Record the owner's approve/deny decision on a pending approval. Only call when the decision comes from a verified owner channel.",
  {
    actionHash: z.string(),
    decision: z.enum(["approved", "denied"]),
    decidedBy: z.string().describe("Channel/method: 'telegram:owner', 'control_ui', etc."),
  },
  async ({ actionHash, decision, decidedBy }) => {
    const record = recordDecision({ actionHash, decision, decidedBy });
    if (!record) {
      return { content: [{ type: "text", text: JSON.stringify({ error: "Approval record not found" }) }] };
    }
    return { content: [{ type: "text", text: JSON.stringify(record, null, 2) }] };
  }
);

// ── Tool: list_pending_approvals ────────────────────────────────────────────

server.tool(
  "list_pending_approvals",
  "List all pending (undecided, unexpired) approval requests. Use to surface what the owner needs to decide.",
  {},
  async () => {
    const pending = listPending();
    return {
      content: [{
        type: "text",
        text: pending.length === 0
          ? "No pending approvals."
          : JSON.stringify(pending, null, 2),
      }],
    };
  }
);

// ── Tool: clear_approval ────────────────────────────────────────────────────

server.tool(
  "clear_approval",
  "Remove a completed or cancelled approval from the pending store.",
  {
    actionHash: z.string(),
  },
  async ({ actionHash }) => {
    const removed = clearApproval(actionHash);
    return {
      content: [{ type: "text", text: JSON.stringify({ removed }) }],
    };
  }
);

// ── Tool: should_notify ─────────────────────────────────────────────────────

const DELIVERY_CLASS = {
  // Send to Control UI only — never to Telegram
  TRACE:     { telegram: false, urgent: false },
  PROGRESS:  { telegram: false, urgent: false },
  MILESTONE: { telegram: false, urgent: false },
  // One batched digest when task completes
  COMPLETION: { telegram: true, urgent: false, batchable: true },
  // Immediate Telegram — bypass quiet hours
  APPROVAL:  { telegram: true, urgent: true },
  BLOCKER:   { telegram: true, urgent: true },
  FAILURE:   { telegram: true, urgent: true },
  SECURITY:  { telegram: true, urgent: true },
};

function isQuietHours() {
  const now = new Date(new Date().toLocaleString("en-US", { timeZone: "Asia/Kolkata" }));
  const h = now.getHours();
  return h >= 23 || h < 7; // 23:00–07:00 IST
}

server.tool(
  "should_notify",
  "Decide whether to send a Telegram notification now based on delivery class and quiet hours. ALWAYS call this before sending any Telegram message.",
  {
    deliveryClass: z.enum(["TRACE", "PROGRESS", "MILESTONE", "COMPLETION", "APPROVAL", "BLOCKER", "FAILURE", "SECURITY"])
      .describe("Notification delivery class"),
    message: z.string().optional().describe("The message you plan to send (for logging only)"),
  },
  async ({ deliveryClass, message }) => {
    const policy = DELIVERY_CLASS[deliveryClass];
    const quiet = isQuietHours();
    let send = policy.telegram;

    // Urgent messages always go through, even during quiet hours
    if (policy.telegram && !policy.urgent && quiet) {
      send = false;
    }

    const result = {
      send,
      deliveryClass,
      reason: !policy.telegram
        ? "Control UI only — do not send to Telegram"
        : policy.urgent
          ? "Urgent — send immediately regardless of quiet hours"
          : quiet
            ? "Quiet hours (23:00–07:00 IST) — suppressing non-urgent notification"
            : "Send to Telegram",
      quietHours: quiet,
      batchable: policy.batchable ?? false,
    };
    return { content: [{ type: "text", text: JSON.stringify(result, null, 2) }] };
  }
);

// ── Start server ────────────────────────────────────────────────────────────

const transport = new StdioServerTransport();
await server.connect(transport);
console.error("[milo-policy] MCP server running on stdio");

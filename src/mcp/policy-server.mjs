/**
 * Milo Policy MCP Server
 * Exposes risk classification, workspace checking, and notification routing
 * to the OpenClaw agent. Approval execution is handled by OpenClaw natively —
 * do NOT duplicate OpenClaw's exec approval system here.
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

const server = new McpServer({ name: "milo-policy", version: "0.1.0" });

// ── Tool: evaluate_action ───────────────────────────────────────────────────

server.tool(
  "evaluate_action",
  "Evaluate whether a proposed action is allowed, requires approval, or is denied. Call before any R1+ action. Returns: decision (allow|require_approval|deny), riskClass, reason, actionHash.",
  {
    actionType: z.string().describe("Action type key, e.g. 'git_commit', 'send_email', 'file_write_workspace'"),
    target: z.string().optional().describe("Target resource — file path, email address, repo name, etc."),
    payload: z.any().optional().describe("Action payload for hash computation"),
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
  "Get the risk class (R0–R5) for an action type without full evaluation. Use for quick lookups.",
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

// ── Tool: should_notify ─────────────────────────────────────────────────────

const DELIVERY_CLASS = {
  TRACE:      { telegram: false, urgent: false },
  PROGRESS:   { telegram: false, urgent: false },
  MILESTONE:  { telegram: false, urgent: false },
  COMPLETION: { telegram: true,  urgent: false, batchable: true },
  APPROVAL:   { telegram: true,  urgent: true  },
  BLOCKER:    { telegram: true,  urgent: true  },
  FAILURE:    { telegram: true,  urgent: true  },
  SECURITY:   { telegram: true,  urgent: true  },
};

function isQuietHours() {
  const now = new Date(new Date().toLocaleString("en-US", { timeZone: "Asia/Kolkata" }));
  const h = now.getHours();
  return h >= 23 || h < 7; // 23:00–07:00 IST
}

server.tool(
  "should_notify",
  "Decide whether to send a Telegram notification based on delivery class and quiet hours. Call before EVERY Telegram message.",
  {
    deliveryClass: z.enum(["TRACE", "PROGRESS", "MILESTONE", "COMPLETION", "APPROVAL", "BLOCKER", "FAILURE", "SECURITY"])
      .describe("Notification delivery class"),
  },
  async ({ deliveryClass }) => {
    const policy = DELIVERY_CLASS[deliveryClass];
    const quiet = isQuietHours();
    const send = policy.telegram && (policy.urgent || !quiet);

    return {
      content: [{
        type: "text",
        text: JSON.stringify({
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
        }, null, 2),
      }],
    };
  }
);

// ── Start server ────────────────────────────────────────────────────────────

const transport = new StdioServerTransport();
await server.connect(transport);
console.error("[milo-policy] MCP server running on stdio");

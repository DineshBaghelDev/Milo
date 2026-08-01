/**
 * Milo Tools MCP Server
 * Exposes execution tools: email, GitHub, git, budget, digest.
 * Always call milo-policy.evaluate_action BEFORE calling any tool here.
 */

import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";
import { sendEmail, isEmailConfigured } from "../tools/email.mjs";
import { createDraftPR, createIssue, listPRs, getPR, runGit } from "../tools/github.mjs";
import { getBudgetStatus, recordSpend, registerActivePaidAgent, deregisterActivePaidAgent, setMonthlyLimit } from "../budget/index.mjs";
import { formatCompletionDigest, buildEvidencePacket, formatApprovalRequest, formatBlocker } from "../digest/index.mjs";

const server = new McpServer({ name: "milo-tools", version: "0.1.0" });

// ── Email ───────────────────────────────────────────────────────────────────

server.tool(
  "send_email",
  "Send an email via SMTP. Requires prior R3 approval (milo-policy.evaluate_action). Email credentials must be set in environment (MILO_SMTP_USER, MILO_SMTP_PASS).",
  {
    to: z.string().describe("Recipient email address"),
    subject: z.string().describe("Email subject"),
    body: z.string().describe("Plain-text email body"),
    html: z.string().optional().describe("Optional HTML body (overrides plain text for HTML-capable clients)"),
  },
  async ({ to, subject, body, html }) => {
    if (!isEmailConfigured()) {
      return {
        content: [{ type: "text", text: JSON.stringify({
          ok: false,
          error: "Email not configured. Ask Dinesh to set MILO_SMTP_USER and MILO_SMTP_PASS in the milo-tools MCP server environment (use a Gmail app password). See docs/runbook.md.",
        }, null, 2) }],
      };
    }
    try {
      const result = await sendEmail({ to, subject, body, html });
      return { content: [{ type: "text", text: JSON.stringify({ ok: true, ...result }, null, 2) }] };
    } catch (err) {
      return { content: [{ type: "text", text: JSON.stringify({ ok: false, error: err.message }, null, 2) }] };
    }
  }
);

// ── GitHub / Git ────────────────────────────────────────────────────────────

server.tool(
  "gh_create_pr",
  "Create a draft GitHub pull request. Requires prior R2 approval for protected repos.",
  {
    repo: z.string().describe("owner/repo — e.g. DineshBaghelDev/Milo"),
    title: z.string().describe("PR title"),
    body: z.string().describe("PR description (markdown)"),
    head: z.string().describe("Source branch — e.g. milo/fix-something"),
    base: z.string().optional().default("master").describe("Target branch (default: master)"),
  },
  async ({ repo, title, body, head, base }) => {
    const result = createDraftPR({ repo, title, body, head, base });
    return { content: [{ type: "text", text: JSON.stringify(result, null, 2) }] };
  }
);

server.tool(
  "gh_create_issue",
  "Create a GitHub issue.",
  {
    repo: z.string().describe("owner/repo"),
    title: z.string().describe("Issue title"),
    body: z.string().describe("Issue body (markdown)"),
    labels: z.array(z.string()).optional().default([]).describe("Label names to apply"),
  },
  async ({ repo, title, body, labels }) => {
    const result = createIssue({ repo, title, body, labels });
    return { content: [{ type: "text", text: JSON.stringify(result, null, 2) }] };
  }
);

server.tool(
  "gh_list_prs",
  "List open pull requests in a repo.",
  {
    repo: z.string().describe("owner/repo"),
    limit: z.number().int().min(1).max(50).optional().default(10),
  },
  async ({ repo, limit }) => {
    const result = listPRs({ repo, limit });
    return { content: [{ type: "text", text: JSON.stringify(result, null, 2) }] };
  }
);

server.tool(
  "run_git",
  "Run a whitelisted git command in a repo directory. Allowed subcommands: status, log, diff, show, branch, remote, fetch, add, commit, push, checkout, pull, stash.",
  {
    cwd: z.string().describe("Absolute path to the git repo"),
    args: z.array(z.string()).describe("git arguments — e.g. ['commit', '-m', 'message']"),
  },
  async ({ cwd, args }) => {
    const result = runGit({ cwd, args });
    return { content: [{ type: "text", text: JSON.stringify(result, null, 2) }] };
  }
);

// ── Budget ──────────────────────────────────────────────────────────────────

server.tool(
  "get_budget_status",
  "Get current monthly spend, quota status, and active paid agent count. Check before spawning any paid agent (Codex, Claude).",
  {},
  async () => {
    const status = getBudgetStatus();
    return { content: [{ type: "text", text: JSON.stringify(status, null, 2) }] };
  }
);

server.tool(
  "record_agent_spend",
  "Record cost incurred by a completed paid agent session.",
  {
    agentId: z.string().describe("Agent identifier — e.g. codex, claude"),
    sessionId: z.string().describe("Unique session identifier"),
    costUsd: z.number().describe("Cost in USD"),
  },
  async ({ agentId, sessionId, costUsd }) => {
    const status = recordSpend({ agentId, sessionId, costUsd });
    return { content: [{ type: "text", text: JSON.stringify(status, null, 2) }] };
  }
);

server.tool(
  "register_paid_agent",
  "Track a paid agent session as active. Call when spawning Codex or Claude.",
  {
    agentId: z.string(),
    sessionId: z.string(),
  },
  async ({ agentId, sessionId }) => {
    const status = registerActivePaidAgent({ agentId, sessionId });
    return { content: [{ type: "text", text: JSON.stringify(status, null, 2) }] };
  }
);

server.tool(
  "deregister_paid_agent",
  "Mark a paid agent session as finished.",
  {
    sessionId: z.string(),
  },
  async ({ sessionId }) => {
    const status = deregisterActivePaidAgent({ sessionId });
    return { content: [{ type: "text", text: JSON.stringify(status, null, 2) }] };
  }
);

// ── Digest / Evidence ────────────────────────────────────────────────────────

server.tool(
  "format_completion_digest",
  "Format a task completion message for Telegram. Call at the end of every task.",
  {
    taskId: z.string(),
    title: z.string(),
    status: z.enum(["succeeded", "succeeded_with_caveats", "blocked", "failed"]),
    summary: z.string().describe("1-3 sentence summary of what was done"),
    actions: z.array(z.object({
      type: z.string(),
      target: z.string().optional(),
      outcome: z.string(),
    })).optional().default([]),
    prUrl: z.string().optional(),
    durationMs: z.number().optional(),
    caveats: z.array(z.string()).optional().default([]),
  },
  async (params) => {
    const text = formatCompletionDigest(params);
    return { content: [{ type: "text", text }] };
  }
);

server.tool(
  "format_approval_request",
  "Format an R3/R4 approval request message for Telegram.",
  {
    riskClass: z.string().describe("e.g. R3"),
    actionType: z.string().describe("e.g. send_email"),
    target: z.string().optional().describe("e.g. user@example.com"),
    description: z.string().optional().describe("Additional context"),
  },
  async (params) => {
    const text = formatApprovalRequest(params);
    return { content: [{ type: "text", text }] };
  }
);

server.tool(
  "format_blocker",
  "Format a blocker notification for Telegram when a task is stuck.",
  {
    taskId: z.string(),
    title: z.string(),
    reason: z.string(),
    options: z.array(z.string()).optional().default([]),
  },
  async (params) => {
    const text = formatBlocker(params);
    return { content: [{ type: "text", text }] };
  }
);

// ── Start ────────────────────────────────────────────────────────────────────

const transport = new StdioServerTransport();
await server.connect(transport);
console.error("[milo-tools] MCP server running on stdio");

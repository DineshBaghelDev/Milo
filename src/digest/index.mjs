/**
 * Evidence and completion digest formatter.
 * Produces structured evidence packets and Telegram-ready digests.
 */

/**
 * Build a completion digest for Telegram.
 * @param {{ taskId: string, title: string, status: "succeeded"|"succeeded_with_caveats"|"blocked"|"failed", summary: string, actions: Array<{type:string,target:string,outcome:string}>, prUrl?: string, durationMs?: number, caveats?: string[] }} p
 */
export function formatCompletionDigest({ taskId, title, status, summary, actions = [], prUrl, durationMs, caveats = [] }) {
  const icon = {
    succeeded: "✅",
    succeeded_with_caveats: "⚠️",
    blocked: "🚫",
    failed: "❌",
  }[status] ?? "❓";

  const durationStr = durationMs != null
    ? `${Math.round(durationMs / 1000)}s`
    : null;

  const lines = [
    `${icon} **Task complete** — ${title}`,
    `Status: ${status.replace(/_/g, " ")}`,
    ...(durationStr ? [`Duration: ${durationStr}`] : []),
    "",
    summary,
  ];

  if (caveats.length) {
    lines.push("", "**Caveats:**");
    caveats.forEach(c => lines.push(`  • ${c}`));
  }

  if (actions.length) {
    lines.push("", "**Actions taken:**");
    actions.forEach(a => lines.push(`  • ${a.type}${a.target ? ` → ${a.target}` : ""}: ${a.outcome}`));
  }

  if (prUrl) lines.push("", `**PR:** ${prUrl}`);

  lines.push("", `Task ID: \`${taskId}\``);

  return lines.join("\n");
}

/**
 * Build a structured evidence packet (stored in task ledger, not sent to Telegram).
 * @param {{ taskId: string, title: string, status: string, actions: any[], diff?: string, testOutput?: string, screenshotPath?: string }} p
 */
export function buildEvidencePacket({ taskId, title, status, actions, diff, testOutput, screenshotPath }) {
  return {
    schema: "milo-evidence/v1",
    taskId,
    title,
    status,
    generatedAt: new Date().toISOString(),
    actions,
    artifacts: {
      ...(diff ? { diff } : {}),
      ...(testOutput ? { testOutput } : {}),
      ...(screenshotPath ? { screenshotPath } : {}),
    },
  };
}

/**
 * Format an approval request message for Telegram.
 * @param {{ riskClass: string, actionType: string, target?: string, description?: string }} p
 */
export function formatApprovalRequest({ riskClass, actionType, target, description }) {
  const lines = [
    `⚠️ **Approval needed — ${riskClass}**`,
    `Action: \`${actionType}\``,
    ...(target ? [`Target: ${target}`] : []),
    ...(description ? [description] : []),
    "",
    "Reply **yes** to allow or **no** to cancel.",
  ];
  return lines.join("\n");
}

/**
 * Format a blocker notification.
 * @param {{ taskId: string, title: string, reason: string, options?: string[] }} p
 */
export function formatBlocker({ taskId, title, reason, options = [] }) {
  const lines = [
    `🚫 **Blocked — ${title}**`,
    reason,
  ];
  if (options.length) {
    lines.push("", "Options:");
    options.forEach((o, i) => lines.push(`  ${i + 1}. ${o}`));
  }
  lines.push("", `Task ID: \`${taskId}\``);
  return lines.join("\n");
}

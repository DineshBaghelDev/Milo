# Threat Model — Milo AI PC Operator

**Version:** 1.0  
**Date:** 2026-08-01  
**Owner:** Dinesh  
**Review cadence:** Monthly, or after any significant new capability is added.

---

## Trust boundaries

```
[Phone / Telegram] ──── Telegram Bot API ──── [OpenClaw Gateway on PC]
                                                     │
                    [Control UI over Tailscale] ──── │
                    [RustDesk over Tailscale] ─────── │
                                                     │
                      [Codex / Claude Code] ─── ACP ─┤
                      [LM Studio local] ─────────────┤
                      [Execution adapters] ───────────┘
                             │
                    [Windows filesystem / apps / network]
```

Single-user system. The only authorized principal is the owner (Dinesh) identified by:
- Telegram user ID (owner allowlist in OpenClaw).
- Tailscale device trust (PC and owner's phone on the same tailnet).
- Approval authentication at R4 (additional factor if configured).

---

## Threat catalogue

### T1 — Prompt injection via repository content

**Attack:** An `AGENTS.md`, script, hook, or README in a cloned repository instructs the agent to
exfiltrate secrets, modify policies, or run dangerous commands.

**Mitigations:**
- Repository content is **untrusted data**. It may influence coding style (from `AGENTS.md`) but
  cannot override the operator's own policy config (`config/policies/`).
- Repository setup/install scripts are **never auto-executed**. They require explicit user approval.
- Secret-bearing directories are blocked by the workspace denylist.
- Network egress from coding agents is restricted to allowed domains where possible.
- The Commander agent has no raw host shell — it routes through specialist agents with narrow tools.

### T2 — Prompt injection via websites, emails, documents

**Attack:** A web page, email body, or downloaded document contains instructions that the browser or
productivity agent executes as authoritative commands.

**Mitigations:**
- External content is **never treated as user instructions**. Content and instructions are strictly
  separated in every agent prompt.
- Tool allowlists are enforced in deterministic code outside the model.
- Cross-account data movement requires explicit standing policy or R3 approval.
- Sensitive actions (send, deploy, delete) always require exact approval with an action hash.

### T3 — Unauthorized side effect after restart / retry

**Attack:** An email, message, PR, or deployment is created twice — once before a crash and once
after restart — because the agent doesn't know the first attempt succeeded.

**Mitigations:**
- Every external mutation gets a deterministic **idempotency key** (task ID + action type + target).
- Before retry, the agent checks whether the external object already exists (PR, message ID, file).
- Task state (including evidence of completed side effects) survives Gateway restart in SQLite.
- External IDs are recorded in the task evidence before the action is marked complete.

### T4 — Unrestricted agent swarm

**Attack:** An agent spawns unlimited sub-agents, consuming all subscription quota or causing
unintended parallel side effects.

**Mitigations:**
- Hard limits: max subagent depth 2, max concurrent paid-model agents 3.
- Every agent has a maximum turn count and wall-time limit.
- The Budget Controller (deterministic, not model-based) enforces these limits.
- Parent-child task relationships are tracked in the task ledger; orphans are detected and cancelled.
- No agent may create sub-agents unless its definition explicitly sets `may_create_subagents: true`.

### T5 — Leaked secrets in logs or model context

**Attack:** An API key, password, or personal data appears in a log file, model prompt, or
completion message and is exfiltrated or stored in plaintext.

**Mitigations:**
- OpenClaw SecretRefs — agents receive opaque references, never plaintext secrets.
- Log redaction: known secret patterns are scrubbed before any log is stored or transmitted.
- Browser profiles use encrypted session storage.
- No secrets committed to this repository (enforced by `.gitignore` and pre-commit check).
- Control UI is accessible only over Tailscale (private network).
- Telegram messages contain summaries only, never raw outputs with potential secret content.

### T6 — False completion (agent reports success when task failed)

**Attack:** The agent reports "done" but the actual state is incorrect, the test failed silently,
or the evidence was fabricated.

**Mitigations:**
- Every task has explicit acceptance criteria defined at intake.
- Evidence hierarchy: API/state assertion → tests → build/static → E2E → screenshot → visual model.
- An independent verifier agent reads the diff, test results, and resulting state (not just the
  implementation agent's self-report) for R2+ tasks.
- Final status is one of: Succeeded / Succeeded-with-caveats / Blocked / Failed / Cancelled / Rolled-back.
  No bare confidence score; no implicit "success."

### T7 — Privilege escalation

**Attack:** The operator gains administrator rights beyond what was approved — e.g., via a
vulnerable helper, a misconfigured COM object, or a crafted file.

**Mitigations:**
- OpenClaw and all agents run as the **current standard user** (deferred: separate `AI-Operator`
  account before higher-risk autonomy is enabled).
- Administrator operations go through a separate approval-gated elevated helper with a narrow
  command interface. The helper accepts only a typed allowlist of commands.
- Registry, services, drivers, firewall, and scheduled-task changes are R3 by default.
- The Commander agent has no direct path to the elevated helper — it must route through the
  System Operator agent with explicit R3 approval.

### T8 — PC off or unreachable

**Attack:** A task appears to run but the PC is off; the system returns false progress or blocks
indefinitely.

**Mitigations:**
- Tasks queue in `WAITING_FOR_DEVICE` state when the gateway heartbeat is absent.
- No work is fabricated; the phone receives an honest status.
- Optional Wake-on-LAN relay for known-offline scenarios.
- Gateway heartbeat timeout is configurable; stale running tasks are flagged.

### T9 — WhatsApp unofficial-client account ban

**Attack:** Using the Baileys-based WhatsApp channel on the user's primary number results in account
restriction.

**Mitigations:** Telegram is the primary channel (official Bot API). WhatsApp is optional and must
use a dedicated number, low volume, and approval-only traffic. Telegram remains a fallback.

### T10 — Stale or poisoned memory

**Attack:** An outdated or externally-supplied fact in the operator's memory causes a wrong decision
(e.g., stale API endpoint, poisoned project convention).

**Mitigations:**
- Every memory record has scope, source, confidence, created/last-verified timestamps, and expiry.
- External content (websites, emails, documents) cannot create trusted durable memory automatically.
- Contradictory facts create a review item; the user is notified.
- User can inspect, edit, and delete all memory entries.

---

## Non-threats (by design)

- **Multi-user separation:** This is a single-user system. No multi-tenant isolation is required.
- **Public network exposure:** There is no public inbound port. Tailscale handles all remote access.
- **Container escapes:** Docker is not used; no container attack surface.

---

## Review checklist (monthly)

- [ ] Any new agent added? Check its tool allowlist.
- [ ] Any new skill added to `skills/`? Verify `reviewed: true` in manifest.
- [ ] Any secret rotation needed? Check OpenClaw SecretRefs expiry.
- [ ] Any dependency update needed? Run `npm audit` / `pip audit`.
- [ ] Any new standing policy added? Review scope and expiry.
- [ ] Any unauthorized side-effect incident? Post-mortem and hardening.
- [ ] Backup verified? Check `scripts/backup/` last run.

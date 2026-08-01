# Milo — Local AI PC Operator

A personal AI operator that runs on a Windows 11 PC and is directed from a mobile phone.

## What it does

- Accepts text, voice, images, documents, and links via Telegram.
- Plans and executes long-running software tasks (coding, browser, desktop, communications, files).
- Orchestrates bounded agent teams using Codex and Claude Code through OpenClaw ACP sessions.
- Routes cheap/routine work to a local model (LM Studio).
- Requests approval only at policy boundaries (R3/R4 actions).
- Keeps all logs on the local Control UI — phone receives only approvals, blockers, and one completion digest.
- Offers manual takeover via RustDesk over Tailscale.
- Preserves a full audit trail and evidence-backed completion reports.

## Stack

| Layer | Tool |
|---|---|
| Gateway / orchestration | OpenClaw |
| Mobile commands | Telegram (owner-only bot) |
| Dashboard | OpenClaw Control UI via Tailscale |
| Manual takeover | RustDesk over Tailscale |
| Coding agent | Codex CLI (ChatGPT subscription) |
| Architecture / review | Claude Code (Claude subscription) |
| Routing / low-risk | LM Studio local endpoint |
| Browser automation | Playwright / OpenClaw Browser |
| Windows desktop | Microsoft UFO² + Windows UI Automation |
| State | OpenClaw SQLite + Git |

## Repository layout

```
config/          OpenClaw config, policies, models, notifications, schedules
agents/          Agent definition files (commander, software, browser, …)
workflows/       Deterministic workflow schemas (coding, browser, desktop, …)
skills/          Pinned local and reviewed third-party skills
adapters/        Execution adapters (PowerShell, GitHub, Playwright, Windows UIA, …)
schemas/         JSON schemas (task, action, approval, evidence, agent-result)
scripts/         Install, backup, health, update, recovery scripts
evals/           Repeatable benchmark scenarios
docs/            Threat model, permissions, runbook, model routing, recovery
tests/           Integration and acceptance tests
```

## Quick start

See `docs/runbook.md` for full setup. Minimum pre-requisites: Node ≥24.15, Git, PowerShell 7.

```powershell
npm install -g openclaw@latest
openclaw onboard --install-daemon
openclaw dashboard          # opens http://127.0.0.1:18789
```

## Approval flow

R3/R4 actions require owner approval before execution. The agent sends a Telegram message:

```
⚠️ Approval needed — [risk class]
Action: [what it is about to do]
Target: [who/what is affected]

Reply yes to allow or no to cancel.
```

The agent pauses and waits for the reply in the same conversation. No custom IDs or approval tokens — approval is conversational. The policy engine (`src/policy/index.mjs`) classifies every action deterministically before any execution happens.

## Security model

- Runs as a standard Windows user; administrator operations go through a separate approval-gated helper.
- Workspace allowlist defined in `config/policies/workspace.json`.
- All consequential actions (R3+) require conversational approval before execution.
- R5 actions (bypass_security_control, exfiltrate_secrets, etc.) are permanently denied — no override path.
- Emergency stop: `scripts/recovery/emergency-stop.ps1`.
- No secrets in this repository — use OpenClaw SecretRefs.

## Tests

```powershell
npm test    # runs tests/policy.test.mjs — 20 policy engine unit tests
```

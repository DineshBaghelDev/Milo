# Operations Runbook — Milo AI PC Operator

**Version:** 1.0  
**Date:** 2026-08-01

---

## Prerequisites

| Dependency | Minimum version | Install |
|---|---|---|
| Node.js | ≥24.15 (26 LTS recommended) | `nvm install 26 && nvm use 26` |
| npm | bundled with Node | — |
| Git | ≥2.40 | git-scm.com |
| PowerShell | ≥7.0 | `winget install Microsoft.PowerShell` |
| OpenClaw | latest stable | `npm install -g openclaw@latest` |
| Tailscale | latest | tailscale.com/download |
| RustDesk | latest | rustdesk.com |

---

## First-time setup

### 1. Clone the operator repo

```powershell
git clone <repo-url> E:\Projects\Milo\ai-pc-operator
cd E:\Projects\Milo\ai-pc-operator
```

### 2. Install OpenClaw

```powershell
npm install -g openclaw@latest
openclaw onboard --install-daemon
```

Complete the onboarding prompts. OpenClaw creates `~/.openclaw/` and starts the gateway daemon.

### 3. Bind Control UI to loopback

Edit `~/.openclaw/openclaw.json` to ensure:
```json
{ "gateway": { "bind": "127.0.0.1" } }
```

Or use the gateway config from `config/openclaw/gateway.json` in this repo.

### 4. Create the Telegram bot

1. Message `@BotFather` on Telegram: `/newbot`
2. Name it "Milo Operator" (or similar).
3. Save the bot token to OpenClaw SecretRefs: `openclaw secret set milo/telegram-bot-token`
4. Get your Telegram user ID from `@userinfobot`.
5. Set as owner: `openclaw secret set milo/owner-telegram-id`
6. Restrict the bot to this user ID in the OpenClaw Telegram channel config.

### 5. Connect Codex

```powershell
openclaw acp connect codex
# Follow OAuth flow to authenticate with ChatGPT subscription
```

### 6. Connect Claude Code

```powershell
openclaw acp connect claude-code
# Follow OAuth/API key flow to authenticate with Claude subscription
```

### 7. Configure LM Studio

1. Open LM Studio → download a small instruction model (e.g., Phi-4 Mini or Llama 3.2 3B).
2. Start the local server: Models → "Start Server" (loopback only, port 1234).
3. Update `config/models/routing.json` with the chosen model name.

### 8. Install Tailscale

1. Install from tailscale.com.
2. Sign in with your Tailscale account.
3. Expose the Control UI only over Tailscale (already bound to loopback; access via Tailscale IP).
4. Install Tailscale on your phone.

### 9. Install RustDesk

1. Install on PC and phone.
2. Route connections over Tailscale (direct connection, no public relay).
3. Configure unattended access for the PC.
4. Store the PC's RustDesk ID in `config/devices/`.

### 10. Create the emergency-stop shortcut

```powershell
pwsh -File scripts/install/create-emergency-stop-shortcut.ps1
```

### 11. Create a System Restore point

(Requires administrator terminal)

```powershell
Checkpoint-Computer -Description "Before Milo AI PC Operator — initial setup" -RestorePointType "MODIFY_SETTINGS"
```

---

## Daily operations

### Start the gateway

```powershell
openclaw start
```

Or it starts automatically on login if `daemon.auto_start_on_login=true`.

### Check status

```powershell
openclaw status
openclaw tasks
```

Or open the Control UI: `openclaw dashboard` → http://127.0.0.1:18789 (or Tailscale IP from phone).

### View logs

```powershell
openclaw logs --tail 50
```

### Cancel a task

```powershell
openclaw task cancel <task-id>
```

Or tap Cancel in the Control UI / Control board.

### Stop the gateway

```powershell
openclaw stop
```

### Emergency stop (kill everything immediately)

Double-click "Milo Emergency Stop" on the desktop, or:

```powershell
pwsh -File E:\Projects\Milo\ai-pc-operator\scripts\recovery\emergency-stop.ps1
```

---

## Update procedure

1. Stop the gateway: `openclaw stop`
2. Back up the state DB (see `docs/recovery.md`).
3. Update OpenClaw: `npm update -g openclaw`
4. Test with a low-risk task.
5. If broken: restore the DB and downgrade to the pinned version.
6. Update pinned version in this repo when satisfied.

---

## Key config files

| File | Purpose |
|---|---|
| `config/openclaw/gateway.json` | Gateway bind, logging, state, daemon settings |
| `config/policies/workspace.json` | Folder allowlist / denylist |
| `config/policies/approval-defaults.json` | R0–R5 risk classes, default R3/R4 actions, standing policies |
| `config/notifications/delivery-policy.json` | Notification classes, quiet hours, Telegram topics |
| `config/models/routing.json` | Model routing table, budget defaults, quota thresholds |
| `agents/commander/definition.json` | Commander agent contract |
| `agents/software/definition.json` | CodingLead agent contract |
| `agents/verification/definition.json` | Verifier agent contract |
| `workflows/coding/implement-and-pr.json` | Full coding workflow (Workflow A) |

---

## Troubleshooting

### Gateway won't start

```powershell
openclaw logs --level debug --tail 100
# Check port 18789 is not in use:
netstat -ano | findstr 18789
```

### Task stuck in RUNNING after restart

```powershell
openclaw tasks --status running
openclaw task cancel <stuck-id>
# Then re-run the task
```

### Telegram bot not responding

- Check bot token is correct: `openclaw secret list`
- Verify the bot is not paused: `openclaw channels status telegram`
- Ensure your Telegram ID is in the owner allowlist.

### Codex / Claude Code not connecting

```powershell
openclaw acp status
openclaw acp reconnect codex
openclaw acp reconnect claude-code
```

---

## Security checklist (monthly)

See `docs/threat-model.md` → "Review checklist" section.

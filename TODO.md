# Milo — TODO

Last updated: 2026-08-01

## Done ✅

### Stage A — Safety baseline
- [x] Upgrade Node to v26 LTS
- [x] Install PowerShell 7 (pwsh)
- [x] Scaffold repo structure
- [x] Workspace allowlist/denylist (`config/policies/workspace.json`)
- [x] Backup / restore point + recovery doc
- [x] Emergency stop script + shortcut (`scripts/recovery/emergency-stop.ps1`)
- [x] Threat model + permissions docs (`docs/threat-model.md`, `docs/permissions.md`)

### Stage B — OpenClaw foundation
- [x] Install OpenClaw gateway, auto-start at logon via scheduled task
- [x] LM Studio registered as local provider
- [x] Patch script for all openclaw config (`scripts/install/patch-openclaw-config.py`)

### Stage C — Mobile loop
- [x] Telegram bot @fenrir_milo_bot, owner-only (ID 6272398189)
- [x] Notification delivery policy (`should_notify` MCP tool)
- [x] Tailscale installed, IP 100.87.241.36, gateway in serve mode

### Stage D — Model wiring
- [x] ACP: acpx backend, codex + claude as allowed agents
- [x] MCP servers: milo-policy, codex, claude-code, milo-tools
- [x] Moonshot/Kimi K2.6 = primary orchestration model
- [x] Model routing table (`config/models/routing.json`)

### Stage E — Coding vertical slice
- [x] Policy engine: deterministic R0-R5 (`src/policy/index.mjs`)
- [x] Policy MCP server: 4 tools (`src/mcp/policy-server.mjs`)
- [x] Approval flow: conversational yes/no via Telegram (no IDs)
- [x] Policy engine tests: 20 tests passing (`tests/policy.test.mjs`)
- [x] Repo targets registered (`config/repos/targets.json`)
- [x] SOUL.md: Milo operator identity, policy rules, tool reference

### Stage F — Hardening (partial)
- [x] Email tool: SMTP via nodemailer (`src/tools/email.mjs`)
- [x] GitHub tools: gh CLI wrapper — PR, issue, list (`src/tools/github.mjs`)
- [x] Git tool: whitelisted subcommands via `run_git`
- [x] Budget controller: usage tracking, quotas 70/85/95% (`src/budget/index.mjs`)
- [x] Digest formatter: completion, approval, blocker messages (`src/digest/index.mjs`)
- [x] Tools MCP server: milo-tools exposes all execution tools (`src/mcp/tools-server.mjs`)
- [x] Elevated helper: UAC-gated allowlist for admin ops (`scripts/helpers/elevated-helper.ps1`)

---

## Pending ⏳

### Needs owner action (one-time setup)
- [ ] **Email credentials**: Set `MILO_SMTP_USER` + `MILO_SMTP_PASS` in the milo-tools MCP env in `~/.openclaw/openclaw.json` (use a Gmail app password from myaccount.google.com/apppasswords)
- [ ] **LM Studio**: Load a model in LM Studio UI so warm-up succeeds (currently times out)
- [ ] **RustDesk**: Install RustDesk on PC + phone for manual takeover over Tailscale

### Stage F — Remaining hardening
- [ ] **Browser automation**: Playwright + dedicated browser profile, MFA/CAPTCHA pause
- [ ] **Windows desktop automation**: UFO²/Windows UI Automation integration
- [ ] **Calendar connector**: Google Calendar read/write
- [ ] **Budget alerts**: Auto-notify owner on Telegram at 85% quota threshold
- [ ] **Coding workflow E2E test**: Full loop — Telegram → Codex implements → draft PR verified

### Future / optional
- [ ] Structured memory + project intelligence
- [ ] Scheduling and autonomous maintenance tasks
- [ ] Evaluation suite (repeatable benchmark scenarios)
- [ ] Separate `AI-Operator` Windows user account for isolation
- [ ] PowerShell 7 upgrade (pwsh) for async job control

---

## Quick reference

| Task | Command |
|------|---------|
| Run tests | `npm test` |
| Start policy server | `npm run policy-server` |
| Start tools server | `node src/mcp/tools-server.mjs` |
| Emergency stop | `scripts/recovery/emergency-stop.ps1` |
| Re-patch openclaw config | `python scripts/install/patch-openclaw-config.py` |
| Check gateway health | `curl http://127.0.0.1:18789/health` |

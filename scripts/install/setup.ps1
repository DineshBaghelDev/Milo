#!/usr/bin/env pwsh
#Requires -Version 7
<#
.SYNOPSIS
    Milo AI PC Operator — Interactive Setup Script

.DESCRIPTION
    Runs the full setup sequence for Milo. Most steps call openclaw's own
    interactive prompts. Run this in a normal (non-admin) terminal.

    Prerequisites (must be done first):
      - Node 26+ installed and active (node -v)
      - openclaw installed (npm install -g openclaw@latest)
      - Git installed
      - A Telegram bot token from @BotFather
      - Your Telegram user ID from @userinfobot
      - Tailscale account (free at tailscale.com)

    Steps covered:
      1. OpenClaw onboarding (gateway + daemon)
      2. Telegram channel setup
      3. Tailscale + Control UI binding
      4. Codex ACP connection
      5. Claude Code ACP connection
      6. LM Studio endpoint registration
      7. Health check
#>

Set-StrictMode -Version Latest
$ErrorActionPreference = 'Stop'

function Step {
    param([int]$N, [string]$Title)
    Write-Host "`n$('━' * 60)" -ForegroundColor Cyan
    Write-Host "  Step $N — $Title" -ForegroundColor Cyan
    Write-Host "$('━' * 60)" -ForegroundColor Cyan
}

function Pause-ForUser {
    param([string]$Message = "Press Enter when done...")
    Write-Host "`n$Message" -ForegroundColor Yellow
    Read-Host
}

Write-Host @"

  ███╗   ███╗██╗██╗      ██████╗
  ████╗ ████║██║██║     ██╔═══██╗
  ██╔████╔██║██║██║     ██║   ██║
  ██║╚██╔╝██║██║██║     ██║   ██║
  ██║ ╚═╝ ██║██║███████╗╚██████╔╝
  ╚═╝     ╚═╝╚═╝╚══════╝ ╚═════╝

  Local AI PC Operator — Setup
"@ -ForegroundColor Magenta

# ── Step 1: OpenClaw onboarding ───────────────────────────────────────────────
Step 1 "OpenClaw gateway onboarding"
Write-Host @"
Running on Windows native (not WSL2). OpenClaw works on Windows but recommends WSL2
for the smoothest experience. We proceed native — it works fine for our use case.

This will:
  • Create ~/.openclaw/ config and state directories
  • Generate a gateway pairing token
  • Install the Windows Task Scheduler daemon (auto-start on login)
  • Set up your workspace

When prompted for channels, SKIP them — we configure Telegram separately in Step 2.
"@
Pause-ForUser "Ready? Press Enter to run: openclaw onboard --install-daemon"
openclaw onboard --install-daemon
# If the above hangs (no TTY), exit and run it manually in your terminal:
#   openclaw onboard --install-daemon
# Or for fully non-interactive (skips prompts, uses defaults):
#   openclaw onboard --non-interactive --accept-risk --install-daemon

# ── Step 2: Telegram channel ──────────────────────────────────────────────────
Step 2 "Telegram channel setup"
Write-Host @"
Before continuing, make sure you have:
  1. Created a bot via @BotFather on Telegram (/newbot)
  2. Copied the bot token
  3. Got your Telegram user ID from @userinfobot

This will add the Telegram channel and restrict it to your user ID.
"@
Pause-ForUser "Ready? Press Enter to run: openclaw channels add"
openclaw channels add

Write-Host "`nNow storing your Telegram user ID as the owner..." -ForegroundColor Green
Write-Host "Run: openclaw config set gateway.owner.telegram_id <YOUR_ID>" -ForegroundColor Yellow
Write-Host "(Replace <YOUR_ID> with the number from @userinfobot)" -ForegroundColor Yellow
Pause-ForUser "Done? Press Enter to continue"

# ── Step 3: Bind Control UI to loopback only ──────────────────────────────────
Step 3 "Bind Control UI to loopback (Tailscale access only)"
Write-Host "Setting gateway to loopback-only binding..."
openclaw config set gateway.bind "127.0.0.1" 2>&1
Write-Host "Done. Control UI will only be reachable at http://127.0.0.1:18789 (or via Tailscale IP)." -ForegroundColor Green

# ── Step 4: Tailscale ─────────────────────────────────────────────────────────
Step 4 "Tailscale setup"
Write-Host @"
Tailscale is needed to reach the Control UI and RustDesk from your phone securely.

If Tailscale is not yet installed:
  winget install tailscale.tailscale

Then sign in:
  tailscale up
"@
$ts = Get-Command tailscale -ErrorAction SilentlyContinue
if ($ts) {
    Write-Host "Tailscale found at: $($ts.Source)" -ForegroundColor Green
    tailscale status 2>&1 | Select-Object -First 5
} else {
    Write-Host "Tailscale not found — install it and re-run this step manually." -ForegroundColor Yellow
}
Pause-ForUser "Tailscale running on PC and phone? Press Enter to continue"

# ── Step 5: Codex ACP ─────────────────────────────────────────────────────────
Step 5 "Connect Codex (ChatGPT subscription)"
Write-Host @"
This connects Codex CLI to OpenClaw via the Agent Client Protocol.
You will be asked to authenticate with your ChatGPT account.
"@
Pause-ForUser "Press Enter to run: openclaw acp connect codex"
openclaw acp connect codex 2>&1

# ── Step 6: Claude Code ACP ───────────────────────────────────────────────────
Step 6 "Connect Claude Code (Claude subscription)"
Write-Host @"
This connects Claude Code CLI to OpenClaw via ACP.
You may be asked to authenticate with your Claude account.
"@
Pause-ForUser "Press Enter to run: openclaw acp connect claude-code"
openclaw acp connect claude-code 2>&1

# ── Step 7: LM Studio local endpoint ─────────────────────────────────────────
Step 7 "Register LM Studio local endpoint"
Write-Host @"
Make sure LM Studio is running with the local server enabled on port 1234.
  1. Open LM Studio
  2. Load a small model (e.g. Phi-4-mini, Llama-3.2-3B, or Mistral-7B)
  3. Go to Local Server → Start Server (loopback, port 1234)
"@
Pause-ForUser "LM Studio server running? Press Enter to register the endpoint"
openclaw models add --provider openai-compat --base-url "http://127.0.0.1:1234/v1" --name "local-lm-studio" 2>&1

# ── Step 8: Create Telegram group topics ─────────────────────────────────────
Step 8 "Telegram group topics"
Write-Host @"
In Telegram, create a private group and enable Topics (Topics option in group settings).
Create four topics:
  1. Commands    — where you send tasks to Milo
  2. Approvals   — approval requests (keep unmuted)
  3. Completions — completion digests (mute this one)
  4. Failures    — blockers, failures, security alerts (keep unmuted)

Then run: openclaw channels configure telegram
to map topics to notification classes.
"@
Pause-ForUser "Topics created? Press Enter to continue"

# ── Step 9: Health check ──────────────────────────────────────────────────────
Step 9 "Health check"
Write-Host "Running openclaw doctor..."
openclaw doctor 2>&1

# ── Step 10: Enable task ledger + Workboard ───────────────────────────────────
Step 10 "Enable task ledger and Workboard"
openclaw config set plugins.workboard.enabled true 2>&1
openclaw config set tasks.ledger.enabled true 2>&1
Write-Host "Workboard and task ledger enabled." -ForegroundColor Green

# ── Final ─────────────────────────────────────────────────────────────────────
Write-Host "`n$('━' * 60)" -ForegroundColor Green
Write-Host "  Setup complete!" -ForegroundColor Green
Write-Host "$('━' * 60)" -ForegroundColor Green
Write-Host @"

Next steps:
  • Open Control UI:    openclaw dashboard
  • Check status:       openclaw status
  • Send a test task via Telegram to verify the loop

If anything failed, run: openclaw doctor --fix
Full runbook: E:\Projects\Milo\docs\runbook.md
"@ -ForegroundColor White

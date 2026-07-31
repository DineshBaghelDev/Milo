#!/usr/bin/env pwsh
#Requires -Version 7
<#
.SYNOPSIS
    Milo AI PC Operator — Emergency Stop

.DESCRIPTION
    Immediately kills all Milo operator worker processes and stops the OpenClaw Gateway daemon.
    Use this shortcut any time you need to halt all autonomous activity instantly.

    Binds as a desktop shortcut: Right-click this script → "Run with PowerShell" or
    assign a keyboard shortcut via the shortcut's Properties → Shortcut Key.

.NOTES
    This script is intentionally aggressive — it does NOT wait for graceful shutdown.
    After stopping, open the Control UI (http://127.0.0.1:18789) to review task state
    and decide whether to resume, cancel, or roll back affected tasks.
#>

Set-StrictMode -Version Latest
$ErrorActionPreference = 'Continue'

function Write-Banner {
    param([string]$Text, [ConsoleColor]$Color = 'Yellow')
    Write-Host "`n$('─' * 60)" -ForegroundColor $Color
    Write-Host "  $Text" -ForegroundColor $Color
    Write-Host "$('─' * 60)`n" -ForegroundColor $Color
}

Write-Banner "MILO EMERGENCY STOP — $(Get-Date -Format 'yyyy-MM-dd HH:mm:ss')" -Color Red

# ── 1. Stop OpenClaw Gateway daemon ──────────────────────────────────────────
Write-Host "[1/4] Stopping OpenClaw Gateway daemon..." -ForegroundColor Cyan
try {
    $stopResult = & openclaw stop 2>&1
    Write-Host "      openclaw stop: $stopResult"
} catch {
    Write-Host "      openclaw CLI not found or already stopped. Continuing." -ForegroundColor Yellow
}

# Fallback: kill openclaw node processes
$openclawProcs = Get-Process -Name 'node' -ErrorAction SilentlyContinue |
    Where-Object { $_.CommandLine -like '*openclaw*' }
if ($openclawProcs) {
    Write-Host "      Killing $($openclawProcs.Count) openclaw node process(es)..."
    $openclawProcs | Stop-Process -Force
}

# ── 2. Kill Codex CLI worker processes ───────────────────────────────────────
Write-Host "[2/4] Killing Codex worker processes..." -ForegroundColor Cyan
$codexProcs = Get-Process -Name 'codex' -ErrorAction SilentlyContinue
if ($codexProcs) {
    Write-Host "      Killing $($codexProcs.Count) codex process(es)..."
    $codexProcs | ForEach-Object {
        try { Stop-Process -Id $_.Id -Force -ErrorAction SilentlyContinue } catch {}
    }
} else {
    Write-Host "      No codex processes found."
}

# ── 3. Kill Claude Code worker processes ─────────────────────────────────────
Write-Host "[3/4] Killing Claude Code worker processes..." -ForegroundColor Cyan
$claudeProcs = Get-Process -Name 'claude' -ErrorAction SilentlyContinue
if ($claudeProcs) {
    Write-Host "      Killing $($claudeProcs.Count) claude process(es)..."
    $claudeProcs | ForEach-Object {
        try { Stop-Process -Id $_.Id -Force -ErrorAction SilentlyContinue } catch {}
    }
} else {
    Write-Host "      No claude processes found."
}

# ── 4. Kill any milo-tagged processes ────────────────────────────────────────
Write-Host "[4/4] Killing remaining milo-tagged processes..." -ForegroundColor Cyan
$miloProcs = Get-Process -ErrorAction SilentlyContinue |
    Where-Object { $_.CommandLine -like '*milo-operator*' -or $_.CommandLine -like '*ai-pc-operator*' }
if ($miloProcs) {
    Write-Host "      Killing $($miloProcs.Count) milo-tagged process(es)..."
    $miloProcs | Stop-Process -Force
} else {
    Write-Host "      No milo-tagged processes found."
}

# ── Summary ───────────────────────────────────────────────────────────────────
Write-Banner "EMERGENCY STOP COMPLETE" -Color Green
Write-Host "Next steps:" -ForegroundColor White
Write-Host "  1. Review task state in Control UI: http://127.0.0.1:18789"
Write-Host "  2. Inspect recent audit log:  openclaw logs --tail 50"
Write-Host "  3. Cancel or roll back tasks as needed before restarting."
Write-Host "  4. To restart:  openclaw start"
Write-Host ""
Write-Host "Log written to: $env:TEMP\milo-emergency-stop-$(Get-Date -Format 'yyyyMMdd-HHmmss').txt" -ForegroundColor Gray

# Log the stop event
$logPath = "$env:TEMP\milo-emergency-stop-$(Get-Date -Format 'yyyyMMdd-HHmmss').txt"
@"
MILO EMERGENCY STOP
Time: $(Get-Date -Format 'yyyy-MM-dd HH:mm:ss')
Triggered by: $env:USERNAME on $env:COMPUTERNAME
"@ | Out-File -FilePath $logPath -Encoding utf8

Write-Host ""
Read-Host "Press Enter to close"

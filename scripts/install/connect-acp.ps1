# Milo ACP Agent Connections — connect Codex and Claude Code to OpenClaw
# Run this script from an interactive terminal after gateway is running.
# Each connection requires an interactive OAuth flow.

Write-Host "=== Milo ACP Agent Connection Setup ===" -ForegroundColor Cyan
Write-Host ""
Write-Host "Connecting Codex CLI (ChatGPT subscription)..."
Write-Host "  - This opens a browser OAuth flow for your ChatGPT account."
Write-Host "  - Codex must be installed: codex --version"
Write-Host ""
Write-Host "Run in your terminal:"
Write-Host "  openclaw acp connect codex" -ForegroundColor Yellow
Write-Host ""
Write-Host "After Codex is connected, connect Claude Code:"
Write-Host "  openclaw acp connect claude-code" -ForegroundColor Yellow
Write-Host ""
Write-Host "Verify both are connected:"
Write-Host "  openclaw acp list" -ForegroundColor Yellow
Write-Host ""
Write-Host "These are interactive steps — Claude Code cannot run them for you." -ForegroundColor DarkYellow

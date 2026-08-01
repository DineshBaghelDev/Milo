"""
Patches ~/.openclaw/openclaw.json with Milo-specific settings.
Only writes keys that are confirmed valid in the OpenClaw config schema.
Run this script after any openclaw onboard/reinstall.
"""
import json, os

config_path = os.path.expanduser(r"~\.openclaw\openclaw.json")

with open(config_path, "r", encoding="utf-8") as f:
    c = json.load(f)

# ── 1. LM Studio as a local OpenAI-compat provider ────────────────────────────
c.setdefault("models", {}).setdefault("providers", {})
c["models"]["providers"]["lm-studio"] = {
    "baseUrl": "http://127.0.0.1:1234/v1",
    "api": "openai-completions",
    "models": [
        {
            "id": "local",
            "name": "Local (LM Studio)",
            "contextWindow": 32768,
            "maxTokens": 4096,
            "cost": {"input": 0, "output": 0, "cacheRead": 0, "cacheWrite": 0}
        }
    ]
}

# ── 2. Telegram owner-only restriction ───────────────────────────────────────
# allowFrom = [owner_telegram_user_id]. Bot rejects all other senders.
c.setdefault("channels", {}).setdefault("telegram", {})
c["channels"]["telegram"]["dmPolicy"] = "allowlist"
c["channels"]["telegram"]["allowFrom"] = ["6272398189"]  # Dinesh

# ── 3. MCP servers: Milo policy engine + Codex + Claude Code ─────────────────
c.setdefault("mcp", {}).setdefault("servers", {})

# Milo's deterministic policy/approval engine
c["mcp"]["servers"]["milo-policy"] = {
    "command": "node",
    "args": ["E:/Projects/Milo/src/mcp/policy-server.mjs"],
    "env": {}
}

# Codex CLI (ChatGPT subscription) as coding agent
c["mcp"]["servers"]["codex"] = {
    "command": "codex",
    "args": ["mcp-server"],
    "env": {}
}

# Claude Code (Claude subscription) as architecture/review agent
c["mcp"]["servers"]["claude-code"] = {
    "command": "claude",
    "args": ["mcp", "serve"],
    "env": {}
}

# Milo execution tools: email, GitHub, budget, digest
# Set MILO_SMTP_USER and MILO_SMTP_PASS to enable email sending.
c["mcp"]["servers"]["milo-tools"] = {
    "command": "node",
    "args": ["E:/Projects/Milo/src/mcp/tools-server.mjs"],
    "env": {
        "MILO_SMTP_HOST": "smtp.gmail.com",
        "MILO_SMTP_PORT": "587",
        "MILO_SMTP_USER": "",
        "MILO_SMTP_PASS": ""
    }
}

# ── 4. Whitelist all plugins (suppresses startup warning) ─────────────────────
c.setdefault("plugins", {})["allow"] = [
    "acpx", "parallel", "moonshot", "telegram", "browser",
    "canvas", "device-pair", "file-transfer", "memory-core",
    "ollama", "phone-control", "talk-voice"
]

# Write back
with open(config_path, "w", encoding="utf-8") as f:
    json.dump(c, f, indent=2)

print("openclaw.json patched")
print(f"LM Studio provider: {c['models']['providers'].get('lm-studio', {}).get('baseUrl')}")
print(f"MCP servers: {list(c['mcp']['servers'].keys())}")
print(f"Telegram allowFrom: {c['channels']['telegram'].get('allowFrom')}")

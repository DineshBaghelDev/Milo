# n8n Workflows for Milo

n8n replaces all hand-crafted execution tools. Each workflow is exposed as an MCP tool via the **MCP Server Trigger** node, so OpenClaw's agent calls them directly.

## Setup (one-time)

1. n8n is installed globally: `n8n start` (auto-starts at logon via scheduled task)
2. Open http://localhost:5678 and sign in
3. Import each workflow JSON from this directory: **Settings → Import workflow**
4. Configure credentials for each workflow (Gmail OAuth, GitHub token)
5. Activate each workflow (toggle in top-right)
6. Copy the MCP endpoint URL from each MCP Server Trigger node
7. Add to `~/.openclaw/openclaw.json` under `mcp.servers.n8n` (see patch script)

## Workflows

| File | Tool name | Risk | Credentials needed |
|------|-----------|------|--------------------|
| `send-email-workflow.json` | `send_email` | R3 | Gmail OAuth2 |
| `create-github-pr-workflow.json` | `create_github_pr` | R2 | GitHub token |

## Adding new workflows

1. Build the workflow in n8n UI — use existing nodes (400+ available)
2. Add an **MCP Server Trigger** node as the entry point with a clear `toolDescription`
3. Export as JSON, save here for version control
4. Activate and copy the MCP URL into openclaw config

## Why n8n instead of custom code

- Pre-built, battle-tested nodes for every service
- Visual editor — no code required for new integrations
- Built-in retry, error handling, execution logs
- OAuth flows handled in the UI (no manual token management)
- Free, open-source, self-hosted

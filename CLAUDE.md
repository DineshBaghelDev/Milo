# CLAUDE.md — Milo AI PC Operator

Claude Code sessions working in this repo should read this file first.

## Role

Claude Code is the **architecture, planning, review, and complex debugging** agent for this operator.
Codex handles bulk implementation. Claude Code handles decisions that require deep reasoning:
- Designing agent contracts and workflow schemas.
- Reviewing Codex output for correctness and security.
- Writing policy, threat-model, and permission documents.
- Debugging failures that Codex cannot resolve after 2 attempts.
- Reviewing any change to `config/policies/` or `schemas/`.

## Tool philosophy — OSS first, always

**Before writing any custom code, check if a free OSS tool already does it.**

- **n8n** — use for all workflow automation: email, GitHub, Calendar, Slack, webhooks, HTTP calls, 400+ integrations. Never hand-craft an email sender, GitHub client, or HTTP caller when n8n has it.
- **OpenClaw plugins** — use built-in browser, memory-core, device-pair, etc. before writing custom adapters.
- **Community MCP servers** — search npmjs.com/mcp or GitHub before writing a new MCP server.
- **CLI tools** — `gh`, `git`, `pwsh`, `winget` are battle-tested. Wrap them; don't reimplement them.

Only write custom code when there is **no good OSS equivalent** — the risk policy engine (`src/policy/`) is the right example: genuinely custom logic that no OSS tool provides.

If you find yourself writing an HTTP client, an email sender, a file watcher, or a retry loop — stop and find the OSS tool first.

## Priority order for any task

1. **Find the OSS tool.** Can n8n, an existing OpenClaw plugin, or a community MCP server do this?
2. Read the relevant schema in `schemas/` and the agent definition in `agents/` before touching code.
3. Check `docs/permissions.md` for the risk class of any action you are about to implement.
4. Prefer deterministic code over prompt-based decisions for policy enforcement.
5. Produce a minimal diff — do not refactor unrelated code.
6. After changes, run available tests in `tests/` and report results.

## What NOT to do

- Do not implement approval bypasses of any kind.
- Do not make changes to `config/policies/` without logging the reason in a comment and flagging for review.
- Do not expand tool allowlists in agent definitions without a documented justification.
- Do not create new skills in `skills/` without marking them `reviewed: false` in their manifest.

## Key files to know

| File | Purpose |
|---|---|
| `config/policies/workspace.json` | Folder allowlist / denylist |
| `config/policies/approval-defaults.json` | Default R3/R4 action list |
| `config/models/routing.json` | Model routing table |
| `schemas/task.schema.json` | Task data model |
| `schemas/approval.schema.json` | Approval + action hash contract |
| `docs/threat-model.md` | Security threat analysis |
| `docs/permissions.md` | R0–R5 risk class definitions |
| `docs/runbook.md` | Operator setup and operations |
| `scripts/recovery/emergency-stop.ps1` | Kill all operator processes |

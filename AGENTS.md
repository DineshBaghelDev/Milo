# AGENTS.md — Milo AI PC Operator

This file instructs coding agents (Codex, Claude Code, OpenCode, etc.) about the conventions and
constraints for this repository.

## Repository purpose

Configuration, policy, schemas, workflow definitions, adapters, and scripts for the Milo local AI
PC operator. This repository is NOT a user-facing application — it is the operator's own system code.

## Security rules — non-negotiable

1. **Never commit secrets, credentials, or API keys.** Use `config/secrets/` references (OpenClaw
   SecretRefs) or environment-variable names only.
2. **Never add or modify `config/policies/`** without an explicit user instruction. Policy changes
   require human review.
3. **Never auto-execute download scripts or unknown binaries.**
4. **Never expand agent permissions** beyond what is already declared in the agent's definition file.
5. All consequential actions (see `docs/permissions.md` R3/R4) require approval; never bypass the
   approval hash check.

## Code conventions

- PowerShell scripts: `.ps1`, target PowerShell 7 (`pwsh`). Use strict mode: `Set-StrictMode -Version Latest`.
- Python scripts: 3.12+, `black` formatting, type-hinted.
- JSON config files: `config/<area>/<name>.json` — always validate against the schema in `schemas/`.
- Do not introduce new top-level directories without updating `README.md`.
- Do not commit `node_modules/`, `.venv/`, or generated artifacts — see `.gitignore`.

## Agent constraints

When working in this repo as a coding agent:

- Workspace is restricted to this repository root only.
- Do not read from or write to paths outside this repo unless explicitly instructed.
- Do not run `git push` or create PRs automatically — commit and report.
- Maximum 30 turns per session on routine changes; escalate if not done.
- If you discover a security issue in any config or script, stop and report it before continuing.

## Agent definitions

Agent definitions live in `agents/<name>/definition.json`. Each must include:
- `name`, `responsibility`, `model`, `allowed_tools`, `denied_tools`
- `max_turns`, `max_runtime_seconds`
- `input_schema`, `output_schema`
- `escalation_conditions`, `memory_scope`, `data_sensitivity`
- `may_create_subagents` (boolean)

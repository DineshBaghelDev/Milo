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

## Priority order for any task

1. Read the relevant schema in `schemas/` and the agent definition in `agents/` before touching code.
2. Check `docs/permissions.md` for the risk class of any action you are about to implement.
3. Prefer deterministic code over prompt-based decisions for policy enforcement.
4. Produce a minimal diff — do not refactor unrelated code.
5. After changes, run available tests in `tests/` and report results.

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

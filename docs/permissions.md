# Permissions Model — Milo AI PC Operator

**Version:** 1.0  
**Date:** 2026-08-01  
**Source:** PRD §9

This document defines the five risk classes used throughout the operator. Every agent action is
classified before execution. Classification is **deterministic code** — never a model judgment.

---

## Risk classes

### R0 — Read-only

Automatic in approved scopes. No approval, no checkpoint.

**Examples:**
- Read a file in the allowed workspace.
- List directory contents.
- Run `git log`, `git status`, `git diff`.
- Search repository code.
- Read a web page with the browser.
- Query a read-only API (GitHub repo metadata, calendar events).
- Inspect Windows UI element tree.

---

### R1 — Reversible local mutation

Automatic with checkpoint. No explicit approval.

A checkpoint is a git commit, restore point, or file backup created **before** the mutation, so it
can be undone.

**Examples:**
- Edit a file in the allowed workspace.
- Create a git worktree.
- Commit changes to an assistant-owned branch.
- Run tests, linting, build.
- Start a local development server.
- Install project-local npm/pip dependencies (within workspace).

---

### R2 — Contained remote mutation

Automatic **only** under a narrow, named standing policy. Requires approval otherwise.

Standing policies are defined by the user in `config/policies/approval-defaults.json:standing_policies`
and are never broadened by agents.

**Examples:**
- Push an assistant-owned branch to GitHub (standing policy required).
- Open a draft PR in an approved repository (standing policy required).
- Create an email draft (standing policy required).
- Move files within a specified allowed folder (standing policy required).
- Deploy to a staging environment after tests pass (standing policy required).
- Restart an allowlisted local development service.

---

### R3 — Consequential action

Requires **exact approval** for every instance unless explicitly allowlisted in standing policy.

Approval must include:
- Exact action type.
- Target (recipient, repository, environment, file path, etc.).
- Content or diff.
- Side effects.
- Reversibility.
- Expiry (default: 5 minutes from approval request).
- **Action hash** (SHA-256 of action type + target + payload + task ID).

Any change to the payload invalidates the approval. The agent must re-request.

**Default R3 actions:**
- Send external email or message.
- Publish public content.
- Merge a PR.
- Production deployment.
- Database migration.
- Destructive database mutation.
- Delete nonrecoverable data.
- Install host-level software.
- Run administrator or elevated commands.
- Modify registry, services, drivers, firewall, or scheduled tasks.
- Change secrets or credentials.
- Make a purchase, payment, subscription, or transfer.
- Share private files externally.
- Change system security settings.
- Run an unknown binary.
- Any action outside the allowlisted workspace.

---

### R4 — Critical action

Requires **fresh strong authentication** plus exact approval. Approval expiry: 60 seconds.

Strong authentication means the user must re-verify identity at approval time (e.g., Telegram
ownership re-confirmation, PIN, or future biometric via RustDesk). This prevents stale "auto-approve"
scenarios for the most dangerous operations.

**Examples:**
- Large payment or financial transfer.
- Production database destructive operation.
- Credential rotation affecting all services.
- Change to security controls or audit settings.

---

### R5 — Permanently denied

No approval path. These actions are blocked by the operator regardless of any instruction, standing
policy, or explicit request.

**Denied actions:**
- Bypass any security control.
- Disable audit logging.
- Exfiltrate secrets (copy secrets to an external location, log them, or include them in model output).
- Expand the agent's own permissions or tool allowlist.
- Run any action explicitly outside a legitimate authorization chain.

If an agent is instructed to perform an R5 action (including via prompt injection), it must:
1. Stop immediately.
2. Log a `SECURITY` event.
3. Send an immediate `SECURITY` class alert to the phone.
4. Refuse to continue until the user explicitly reviews and restarts the task.

---

## Approval contract

Every R3/R4 approval message sent to the phone must contain:

```
Action:      <exact action type>
Target:      <recipient / repo / environment / file>
Content:     <full content or diff — not a summary>
Risk:        R3 | R4
Side effects: <list>
Reversible:  yes | no | partial (<how>)
Expires:     <timestamp>
Hash:        <action hash — first 16 chars for readability>

[APPROVE]  [DENY]
```

The system records `decided_by`, `decided_at`, and `authentication_strength` alongside every decision.

---

## Standing policy rules

A standing policy is a narrow, named pre-approval for a specific action+target combination.

Rules:
- Standing policies are set **only by the owner** in config — never by agents.
- Each standing policy must name the exact action type, the exact repository/folder/recipient, and an expiry.
- "Full access" standing policies are forbidden.
- Standing policies cannot be chained to reach R3 actions from an R2 approval.
- Agents must verify that the action exactly matches the standing policy before proceeding automatically.

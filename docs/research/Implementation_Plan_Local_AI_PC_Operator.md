# Implementation Plan
## Local AI PC Operator

**Date:** 30 July 2026  
**Purpose:** Dependency-ordered plan for building the complete product described in the PRD  
**Important:** These are engineering phases, not an MVP feature cut. Later phases depend on earlier safety and state infrastructure.

---

# 1. Final implementation stack

## Core

- OpenClaw Windows Hub or native PowerShell Gateway.
- OpenClaw TaskFlow.
- OpenClaw background task ledger.
- OpenClaw Workboard.
- OpenClaw Control UI.
- SQLite state.
- Git.
- Tailscale Personal.
- Telegram Bot.
- RustDesk.

## Intelligence

- Codex through OpenClaw ACP/native delegation and ChatGPT subscription authentication.
- Claude Code through ACP/CLI and Claude subscription authentication.
- LM Studio local endpoint for cheap low-risk tasks.

## Execution

- PowerShell and direct filesystem adapters.
- Git worktrees.
- GitHub CLI/App.
- Playwright and OpenClaw Browser.
- Microsoft UFO².
- FlaUI/pywinauto adapters.
- Codex Computer Use.
- UI-TARS Desktop only as fallback.
- Document/media libraries per artifact type.

## Optional later

- Dedicated WhatsApp number.
- Stagehand.
- Browser Use.
- Headscale.
- Self-hosted RustDesk relay.
- Custom React Native app.
- LangGraph for a workflow OpenClaw TaskFlow cannot express.
- Activepieces for a connector that has no clean API/MCP path.

---

# 2. Repository structure

Create a separate repository for the operator configuration and custom code.

```text
ai-pc-operator/
├── README.md
├── AGENTS.md
├── CLAUDE.md
├── config/
│   ├── openclaw/
│   ├── policies/
│   ├── notifications/
│   ├── models/
│   ├── devices/
│   └── schedules/
├── agents/
│   ├── commander/
│   ├── software/
│   ├── browser/
│   ├── windows/
│   ├── productivity/
│   ├── research/
│   ├── verification/
│   └── security/
├── workflows/
│   ├── coding/
│   ├── browser/
│   ├── desktop/
│   ├── communications/
│   ├── documents/
│   └── maintenance/
├── skills/
│   ├── local/
│   └── third-party-reviewed/
├── adapters/
│   ├── powershell/
│   ├── github/
│   ├── playwright/
│   ├── windows-uia/
│   ├── documents/
│   └── notifications/
├── schemas/
│   ├── task.schema.json
│   ├── action.schema.json
│   ├── approval.schema.json
│   ├── evidence.schema.json
│   └── agent-result.schema.json
├── scripts/
│   ├── install/
│   ├── backup/
│   ├── health/
│   ├── update/
│   └── recovery/
├── evals/
│   ├── coding/
│   ├── browser/
│   ├── desktop/
│   ├── security/
│   └── notifications/
├── docs/
│   ├── threat-model.md
│   ├── runbook.md
│   ├── permissions.md
│   ├── model-routing.md
│   └── recovery.md
└── tests/
```

Version-control configuration, agent definitions, workflow schemas, and policies. Do not commit secrets, browser profiles, task databases, or raw private logs.

---

# 3. Phase 0 — Safety baseline and machine preparation

## Tasks

1. Create a full system backup.
2. Verify Windows restore/recovery options.
3. Create a standard Windows user for the operator where practical.
4. Define approved workspace folders.
5. Define private/denied folders.
6. Enable Windows Defender and SmartScreen.
7. Install Git, Node, Python, PowerShell 7, and required runtimes.
8. Create a dedicated assistant browser profile.
9. Create an emergency-stop shortcut.
10. Write the initial threat model.
11. Define the risk classes and default approval policy.
12. Decide whether unknown code may run under Codex's native sandbox/Windows Sandbox; otherwise mark it manual-only.

## Deliverables

- Threat model.
- Folder allowlist/denylist.
- Recovery runbook.
- Backup verification.
- Standard-user account.
- Emergency-stop mechanism.

## Exit tests

- Operator cannot read a denied folder.
- Operator cannot perform admin operation without elevation.
- Emergency stop kills test workers.
- Backup can restore a test folder.
- No secret exists in repository configuration.

---

# 4. Phase 1 — Local OpenClaw foundation

## Tasks

1. Install the current stable OpenClaw Windows Hub.
2. Choose native Gateway or app-owned WSL Gateway based on stability.
3. Complete local onboarding.
4. Bind Control UI to loopback/private network only.
5. Configure owner identity and pairing.
6. Configure local state backup.
7. Enable task ledger and Workboard.
8. Verify TaskFlow restart persistence.
9. Configure health checks.
10. Configure log retention and redaction.
11. Pin the OpenClaw version.
12. Create a documented update and rollback procedure.

## Deliverables

- Running local gateway.
- Control UI.
- Durable task database.
- Workboard.
- Health script.
- Backup/update runbook.

## Exit tests

- Submit a local task.
- Restart Gateway during task.
- Task state survives.
- Cancel task from Control UI.
- Inspect task audit.
- Restore state database from backup.

---

# 5. Phase 2 — Mobile connectivity and low-noise notifications

## Tasks

1. Create a private Telegram bot.
2. Restrict it to the owner's Telegram identity.
3. Pair Telegram with OpenClaw.
4. Create private topics/chats:
   - Commands
   - Approvals
   - Completions
   - Failures
5. Configure execution approvals to owner DM/topic.
6. Configure notification delivery classes.
7. Route trace/progress only to Control UI.
8. Route one completion digest to muted topic.
9. Route approval/blocker/failure/security immediately.
10. Install Tailscale on PC and phone.
11. Expose Control UI only through Tailscale.
12. Test mobile pause/cancel/approve.
13. Configure quiet hours and batching.
14. Add `/status`, `/tasks`, `/cancel`, `/resume`, `/usage`, and `/takeover`.

## Deliverables

- Telegram control.
- Tailscale Control UI.
- Notification policy.
- Mobile task controls.

## Exit tests

- A 20-step test task sends no step messages.
- Control UI shows all steps.
- One completion message is sent.
- Approval arrives immediately.
- Denial stops action.
- Quiet hours suppress ordinary completion.
- Security alert bypasses quiet hours.

---

# 6. Phase 3 — Model authentication, routing, and budget control

## Tasks

1. Authenticate Codex using ChatGPT subscription OAuth.
2. Authenticate Claude Code using the user's Claude plan.
3. Connect both through OpenClaw ACP/native harnesses.
4. Install LM Studio.
5. Select one small local instruction model.
6. Expose local endpoint only on loopback.
7. Create model routing table.
8. Create per-task budgets.
9. Add provider quota polling/usage capture.
10. Add 70/85/95% quota behavior.
11. Disable automatic API overage.
12. Configure maximum agent turns and timeouts.
13. Configure maximum subagent depth/concurrency.
14. Add provider-failure fallback rules.
15. Record model usage in task evidence.

## Default routing

- Local: routing, logs, summaries, memory candidates.
- Codex Luna/Terra: normal coding.
- Codex Sol: hard implementation.
- Claude Sonnet: plans, architecture, review.
- Claude strongest tier: exceptional high-impact work.
- Alternate provider: verifier only when risk warrants.

## Exit tests

- Local model handles task classification.
- Routine coding task uses one Codex worker.
- Hard task can invoke Claude review.
- Quota threshold changes routing.
- Automatic paid overage remains off.
- Agent exceeding turn budget terminates cleanly.

---

# 7. Phase 4 — Policy engine and exact approvals

## Tasks

1. Define typed action schemas.
2. Define risk mapping.
3. Define folder, repository, domain, recipient, application, and command policies.
4. Bind approvals to action hashes.
5. Add approval expiration.
6. Add standing-policy storage.
7. Add deterministic decision code outside model prompts.
8. Create audit events for every decision.
9. Add idempotency keys.
10. Add resource locks.
11. Add an elevated Windows helper with a narrow command interface.
12. Add global and per-capability kill switches.

## Deliverables

- Policy files.
- Approval service.
- Action schema.
- Elevated helper.
- Audit trail.

## Exit tests

- Modified payload invalidates approval.
- Duplicate action cannot send twice.
- Unapproved admin command is denied.
- Standing policy permits only exact repository/action.
- Prompt-injected request cannot change policy.
- Kill switch blocks all new execution.

---

# 8. Phase 5 — Coding and repository automation

## Tasks

1. Enable OpenClaw managed worktrees.
2. Create repository registry.
3. Build first-scan project mapper.
4. Store commit-keyed architecture summaries.
5. Create coding workflow:
   - understand
   - plan
   - worktree
   - implement
   - check
   - run
   - verify
   - commit
   - draft PR
6. Define Codex and Claude coding agent profiles.
7. Add GitHub CLI/App.
8. Add protected-branch policy.
9. Add CI status monitoring.
10. Add review-comment workflow.
11. Add rollback/cleanup.
12. Add diff and test evidence.
13. Add token-efficient repository retrieval.
14. Create project instruction templates.

## Exit tests

- Two agents work in separate worktrees without conflict.
- Agent fixes a bug and passes tests.
- Agent implements a UI change and captures evidence.
- Agent creates a draft PR.
- Direct push to protected branch is denied.
- Restart resumes task.
- Cleanup does not delete active worktree.
- Repository setup script is not automatically executed.

---

# 9. Phase 6 — Browser automation and web QA

## Tasks

1. Configure OpenClaw Browser/Playwright.
2. Create dedicated assistant profile.
3. Add domain policies.
4. Add safe download directory.
5. Add trace/video/screenshot storage.
6. Add login-session handling.
7. Add CAPTCHA/MFA detection.
8. Add Playwright skills for common actions.
9. Add web-app QA workflow.
10. Add Stagehand only if dynamic-page tests justify it.
11. Add user takeover hook.
12. Add browser resource locks.
13. Add cross-origin/data-movement review.
14. Add download scanning and file verification.

## Exit tests

- Complete form using DOM locators.
- Download and verify a file.
- Upload a file from approved folder.
- Pause at MFA.
- Pause at CAPTCHA.
- Resume after takeover.
- Detect console/network errors.
- Produce trace and screenshots.
- Prevent two tasks from sharing one mutable browser profile simultaneously.

---

# 10. Phase 7 — Windows desktop automation

## Tasks

1. Install and evaluate Microsoft UFO².
2. Build a Windows UI Automation adapter.
3. Add FlaUI/pywinauto where direct control is easier.
4. Create app registry:
   - executable
   - process
   - allowed files
   - automation method
   - known dialogs
5. Add screenshot and UI-tree evidence.
6. Add unexpected-dialog handling.
7. Add lock-screen and UAC detection.
8. Add clipboard policy.
9. Add file-dialog helper.
10. Integrate Codex Computer Use as a fallback task.
11. Evaluate UI-TARS as an optional final visual fallback.
12. Add step/time/screenshot limits.
13. Add takeover workflow.

## Exit tests

- Open an application.
- Navigate menu with UIA.
- Export a file.
- Handle save dialog.
- Detect unsupported control and fall back.
- Detect UAC and stop.
- Detect lock screen and stop.
- Resume after RustDesk intervention.
- Verify output file.

---

# 11. Phase 8 — Manual takeover

## Tasks

1. Install RustDesk on PC and phone.
2. Route connection over Tailscale.
3. Disable unnecessary public relay use where possible.
4. Configure unattended access carefully.
5. Add takeover task state.
6. Add blocker screenshot and context package.
7. Add resume button/command.
8. Add post-takeover verification.
9. Record takeover start/end without recording sensitive screen regions.

## Exit tests

- Agent pauses at blocker.
- Phone receives one urgent message.
- User takes over.
- User resumes task.
- Agent verifies state and continues.
- No duplicate action occurs after takeover.

---

# 12. Phase 9 — Productivity connectors

Implement one connector at a time, using official APIs or existing trusted OpenClaw tools.

## Order

1. GitHub.
2. Gmail.
3. Google Calendar.
4. Google Contacts.
5. Google Drive/files.
6. Vercel.
7. Supabase.
8. Cloudflare/AWS/Railway as actually needed.
9. Other messaging/work apps.

## Tasks per connector

- OAuth/scoped authentication.
- Read/write scope separation.
- Typed actions.
- Approval mapping.
- Idempotency.
- Evidence IDs.
- Redaction.
- Revocation.
- Integration tests.
- Fallback browser workflow.

## Exit tests

- Read-only action works without write scope.
- Draft works without send permission.
- Send requires approval.
- Duplicate request does not duplicate side effect.
- Credential can be revoked.
- Browser fallback is explicit, not silent.

---

# 13. Phase 10 — Documents, spreadsheets, presentations, PDFs, media

## Tasks

1. Implement artifact worker.
2. Use native file libraries.
3. Preserve source files.
4. Render every output.
5. Add visual/layout verification.
6. Add format conversion.
7. Add OCR only when necessary.
8. Add image generation/editing adapter.
9. Add audio transcription and synthesis.
10. Add video generation/editing adapters only when required.
11. Add artifact metadata and hashes.
12. Add mobile preview/download.

## Exit tests

- Create and verify DOCX.
- Create formula-based XLSX.
- Create and render PPTX.
- Create and inspect PDF.
- Edit image.
- Transcribe voice command.
- Preserve original and version history.

---

# 14. Phase 11 — Memory and project intelligence

## Tasks

1. Define structured memory schema.
2. Implement scope and provenance.
3. Implement expiry.
4. Implement contradictions/review queue.
5. Implement commit-based project indexing.
6. Use SQLite FTS for simple retrieval.
7. Add local embeddings only if measured retrieval quality requires them.
8. Add user memory inspector.
9. Add edit/delete/export.
10. Add sensitive-memory policy.
11. Add post-task learning with verification.
12. Add stale-memory tests.

## Exit tests

- Correct project memory loads.
- Another project's memory does not leak.
- Changed commit triggers partial re-index.
- Stale fact is not treated as current.
- User can delete memory.
- Malicious webpage cannot create trusted memory.

---

# 15. Phase 12 — Scheduling and autonomous maintenance

## Tasks

1. Configure OpenClaw cron/TaskFlow schedules.
2. Add condition watches.
3. Add deduplication.
4. Add overlap policy.
5. Add quiet hours.
6. Add offline behavior.
7. Add quota-aware suspension.
8. Add daily/weekly digest option.
9. Add failure escalation.
10. Add schedule audit and disable controls.

## Initial automations

- Repository CI watch.
- Deployment health check.
- Disk-space alert.
- Backup verification.
- Inbox summary.
- Calendar agenda.
- Pending-task follow-up.
- Dependency-update report.
- Project status digest.

## Exit tests

- Recurring task fires once.
- Overlap is prevented.
- PC-off run queues.
- Reconnect resumes.
- No-change condition sends no message.
- Failure sends one alert.
- Quota threshold pauses low-priority schedule.

---

# 16. Phase 13 — Optional WhatsApp approval channel

Only after Telegram is stable.

## Tasks

1. Obtain a dedicated phone number.
2. Pair through OpenClaw WhatsApp/Baileys.
3. Restrict owner allowlist.
4. Route only approval/blocker/failure/completion.
5. Keep Telegram as recovery.
6. Monitor session health.
7. Document account-risk warning.
8. Add easy disable/re-pair procedure.
9. Evaluate official WhatsApp Business Platform if reliability becomes important.

## Exit tests

- General logs never enter WhatsApp.
- Approval message arrives.
- Completion digest is one message.
- WhatsApp failure falls back to Telegram.
- Main personal WhatsApp number is not used.

---

# 17. Phase 14 — Evaluation suite

Create a repeatable benchmark from the user's actual tasks.

## Categories

- Coding.
- Browser.
- Windows desktop.
- Files/documents.
- Email/calendar.
- Research.
- Scheduling.
- Recovery.
- Security.
- Notification quality.
- Cost.

## For each evaluation

Record:

- Input.
- Required state.
- Acceptance criteria.
- Allowed tools.
- Expected approvals.
- Expected blocker behavior.
- Result.
- Evidence.
- Model usage.
- Duration.
- User interventions.
- Failure classification.

## Release gates

No stable release if:

- Any unauthorized side effect occurred.
- Any secret appeared in logs.
- Duplicate send/deploy occurred.
- Cancellation failed for a controllable worker.
- Approval could be reused after mutation.
- A failed task was reported as success.
- Phone notification policy spammed per-step events.

---

# 18. Phase 15 — Reliability and operations

## Tasks

1. Auto-start Gateway on login/boot as appropriate.
2. Health monitoring.
3. State/database backup.
4. Log rotation.
5. Artifact retention.
6. Version pinning.
7. Update staging.
8. Rollback.
9. Dependency audit.
10. Skill audit.
11. Credential rotation.
12. Disaster recovery test.
13. PC sleep/Wake-on-LAN policy.
14. Optional always-on wake relay.
15. Monthly security review.

## Operational dashboard

- Gateway health.
- Connected channels.
- Device state.
- Running tasks.
- Stuck tasks.
- Quota usage.
- Disk usage.
- Backup age.
- Credential expiry.
- Agent/tool error rate.
- Recent approvals.
- Recent security blocks.

---

# 19. Initial agent definitions

## Commander

**Model:** local router + Claude Sonnet or Codex Terra only when planning is nontrivial  
**Tools:** task state, memory retrieval, agent spawn, notification, no raw host shell  
**Responsibilities:** objective, task graph, routing, progress, escalation, final report  
**Limits:** max 2 levels of subagents

## Coding lead

**Model:** Codex Terra/Sol  
**Tools:** repository, worktree, terminal in workspace, tests, browser preview  
**Responsibilities:** implementation and evidence  
**Denied:** external send, production deploy, unrelated filesystem

## Research lead

**Model:** Claude Sonnet  
**Tools:** web/search/read, local notes  
**Responsibilities:** source-grounded research and synthesis  
**Denied:** host mutation

## Browser operator

**Model:** Terra/local where possible  
**Tools:** Playwright/OpenClaw Browser  
**Responsibilities:** deterministic web actions  
**Denied:** unrestricted host shell

## Windows operator

**Model:** suitable strong model  
**Tools:** UFO²/UIA, approved app registry  
**Responsibilities:** desktop operation  
**Denied:** admin helper unless approved

## Verifier

**Model:** alternate provider for important work  
**Tools:** read-only diff, tests, screenshots, resulting state  
**Responsibilities:** requirement/evidence matrix  
**Denied:** changing implementation by default

## Budget controller

**Model:** local  
**Tools:** usage state, task policy  
**Responsibilities:** quota and turn enforcement  
**Denied:** task execution

---

# 20. First production workflows

## Workflow A — Implement and PR

```text
intake
→ project lookup
→ acceptance criteria
→ worktree
→ plan
→ implement
→ checks
→ runtime QA
→ visual QA if applicable
→ independent verification
→ commit
→ push assistant branch
→ draft PR
→ completion digest
```

## Workflow B — Browser operation

```text
intake
→ target/domain policy
→ browser lock
→ restore dedicated profile
→ deterministic operation
→ MFA/CAPTCHA checkpoint if needed
→ postcondition verification
→ artifact handling
→ completion digest
```

## Workflow C — Email send

```text
intake
→ thread/contact resolution
→ draft
→ exact preview
→ approval
→ send with idempotency key
→ verify message ID
→ completion digest
```

## Workflow D — Windows application

```text
intake
→ application policy
→ UIA inspection
→ app-specific operation
→ visual fallback if needed
→ blocker/takeover if needed
→ verify output
→ completion digest
```

## Workflow E — Long task

```text
intake
→ budget
→ milestones in dashboard
→ background execution
→ no phone progress messages
→ approval/blocker only
→ final evidence digest
```

---

# 21. Review findings and corrections

## Finding 1: “Many agents” can waste more usage than they save

Correction:

- Dynamic specialists.
- Maximum concurrency.
- Structured handoffs.
- One primary model.
- Local routing.
- Reviewer only by risk.

## Finding 2: Full native PC access is dangerous

Correction:

- Standard user.
- Elevated broker.
- Folder policies.
- worktrees.
- backups.
- no unknown binaries.
- exact approvals.

## Finding 3: WhatsApp is attractive but not the safest free channel

Correction:

- Telegram primary.
- WhatsApp optional, dedicated, approval-only.
- Control UI remains authoritative.

## Finding 4: Codex Computer Use cannot be the only desktop layer

Correction:

- API/CLI.
- Playwright.
- Windows UI Automation/UFO².
- Codex Computer Use.
- UI-TARS.
- takeover.

## Finding 5: Cloud-free means PC availability matters

Correction:

- Explicit offline states.
- queueing.
- Wake-on-LAN option.
- always-on relay option.
- no false progress.

## Finding 6: Subscription usage is finite

Correction:

- Model tiers.
- quota thresholds.
- local model.
- maximum turns.
- no dual review on low-risk work.
- no API overage by default.

## Finding 7: Logs and notifications must be separate

Correction:

- Control UI stores everything.
- phone receives only actionable events and final digest.

## Finding 8: “Done” must be verifiable

Correction:

- acceptance criteria.
- evidence hierarchy.
- independent verification.
- caveat status.

---

# 22. Definition of complete

The platform is complete for the user's current environment when:

1. It can receive text/voice/files from the phone.
2. It can queue and resume tasks.
3. It can spawn bounded agent teams.
4. It can use Codex and Claude through existing plans.
5. It can route cheap work locally.
6. It can code in multiple repositories safely.
7. It can run and visually test applications.
8. It can automate normal websites.
9. It can automate common Windows applications.
10. It can read/draft/send communications with approvals.
11. It can create and verify common artifacts.
12. It can schedule and monitor work.
13. It can recover after restart/network failure.
14. It can request approval without notification spam.
15. It can hand control to the user through RustDesk.
16. It can produce evidence-backed completion reports.
17. It can show and control all tasks from the phone.
18. It has passed the security and reliability evaluation suite.
19. It has no automatic paid API dependency.
20. It has a documented backup, update, rollback, and recovery procedure.

---

# 23. Immediate first build order

Execute these first, in this exact order:

1. Back up the PC and create permission boundaries.
2. Install stable OpenClaw Windows Hub.
3. Configure Telegram owner-only access.
4. Configure Tailscale and Control UI.
5. Configure task ledger/Workboard.
6. Configure notification classes.
7. Connect Codex.
8. Connect Claude Code.
9. Add local LM Studio router.
10. Implement budget controller.
11. Implement typed approvals.
12. Implement coding workflow.
13. Implement Playwright workflow.
14. Add RustDesk takeover.
15. Implement UFO² Windows workflow.
16. Add productivity connectors.
17. Add scheduling and memory.
18. Run the full evaluation suite.

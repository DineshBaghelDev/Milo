# Product Requirements Document
## Local AI PC Operator

**Version:** 1.0  
**Date:** 30 July 2026  
**Status:** Reviewed architecture specification  
**Owner:** Dinesh  
**Platform:** Windows 11 PC controlled primarily from Android/iOS  
**Deployment:** Local-first; no required paid cloud infrastructure

---

# 1. Product vision

Create a personal AI operator that runs on the user's Windows PC and can be directed from a mobile phone.

The operator should be able to perform nearly any authorized software-accessible task the user would normally perform with a keyboard, mouse, terminal, browser, application, repository, file, or connected service.

It should:

- Understand text, voice, screenshots, images, links, and documents.
- Plan and execute long-running tasks.
- Coordinate specialized agent teams and subagents.
- Work across repositories, browsers, Windows applications, files, cloud consoles, email, calendars, and productivity tools.
- Test and verify its own work.
- Keep detailed logs without flooding the phone.
- Request approval only when policy requires it.
- Request user takeover when it encounters a genuine blocker.
- Resume after user intervention.
- Reuse project knowledge without repeatedly consuming large contexts.
- Use existing Claude and Codex subscriptions efficiently.
- Avoid paid API usage by default.
- Preserve a complete audit trail.

---

# 2. Product promise

> From the phone, the user can delegate software work to the connected PC, inspect progress at any time, approve consequential actions, take over when necessary, and receive one evidence-backed completion report.

The system targets **95% task-attempt coverage** for software-accessible activities. It does not promise 95% autonomous success on arbitrary interfaces.

---

# 3. Non-goals and hard limits

The product will not:

- Work while the PC is powered off unless a separate wake mechanism exists.
- Bypass CAPTCHA, MFA, biometrics, secure-desktop UAC, or account security controls.
- Perform physical actions without connected hardware.
- Guarantee rollback of sent messages, payments, purchases, published content, or destructive remote actions.
- Violate access controls or service terms.
- Allow the AI to expand its own permissions.
- Treat model confidence as proof of success.
- Stream every internal log to the phone.
- Use unrestricted recursive agent swarms.
- Automatically spend API credits.
- Automatically execute unknown downloaded binaries.

---

# 4. Target user

A single technically capable owner who:

- Uses Windows 11.
- Works on software repositories.
- Uses Claude and Codex.
- Wants to delegate work from a phone.
- Accepts local execution risks in exchange for broad PC control.
- Can take over manually when automation stops.
- Wants near-zero additional recurring cost.
- Requires transparent logs and explicit control.

The system is not a multi-user shared service.

---

# 5. Primary user journeys

## 5.1 Software feature from phone

User sends:

> “Open the Summiter repository, fix the certificate screen spacing, test the complete climb flow, send screenshots, and create a draft PR if everything passes.”

System:

1. Identifies repository and target branch.
2. Loads the commit-keyed project map.
3. Creates acceptance criteria.
4. Creates a managed worktree.
5. Assigns planning and implementation agents.
6. Runs formatting, linting, type checks, build, and tests.
7. Starts the app.
8. Executes the flow with Playwright.
9. Captures screenshots, video, console logs, and trace.
10. Performs visual verification.
11. Creates a draft PR under standing policy.
12. Sends one completion digest with evidence.

## 5.2 Browser task

User sends:

> “Download my latest invoice from the dashboard and place it in the finance folder.”

System:

1. Opens the dedicated browser profile.
2. Uses DOM-based browser automation.
3. Pauses for MFA if needed.
4. Downloads and scans the file.
5. Verifies invoice date/account.
6. Moves it to an approved folder.
7. Reports completion.

## 5.3 Email task

User sends:

> “Read the latest internship email, draft a reply, and send it after I approve.”

System:

1. Retrieves the correct thread.
2. Summarizes relevant context.
3. Drafts reply.
4. Shows recipient, subject, body, attachments, and thread.
5. Requests exact approval.
6. Sends once.
7. Stores message ID as evidence.

## 5.4 Desktop application task

User sends:

> “Open the design application, export the current board as PDF, and put it in the project folder.”

System:

1. Attempts app-specific API/CLI.
2. Uses Windows UI Automation if required.
3. Uses visual computer control only for unsupported controls.
4. Verifies output file and render.
5. Reports completion.

## 5.5 Blocked task and takeover

System encounters CAPTCHA.

1. Stops interaction.
2. Captures screenshot.
3. Sends one blocker alert.
4. Offers RustDesk takeover.
5. User completes CAPTCHA.
6. User taps resume.
7. System re-observes page and continues.

## 5.6 Long-running autonomous task

User sends:

> “Upgrade the dependency, fix regressions, run all tests, and prepare a PR.”

The PC works for hours. The user receives no step notifications. The Control UI shows live progress. The phone receives only:

- Approval if required.
- Blocker or exhausted failure.
- One final completion digest.

---

# 6. Functional requirements

## 6.1 Input

The mobile channel must accept:

- Text.
- Voice notes.
- Images.
- Screenshots.
- Documents.
- Links.
- Reply-to-task commands.
- Scheduled instructions.
- Conditional instructions.
- Priority.
- Target device/project/account.
- Optional acceptance criteria.

Voice must be transcribed and the transcript retained with the original audio reference.

## 6.2 Task interpretation

The system must produce a structured task containing:

- Objective.
- Target.
- Context.
- Constraints.
- Acceptance criteria.
- Required capabilities.
- Risk.
- Estimated workflow.
- Model budget.
- Time budget.
- Approval points.
- Verification plan.

If ambiguity affects consequence, recipient, target, amount, security, or acceptance, the system must ask one concise clarification.

## 6.3 Task orchestration

The system must:

- Use durable task records.
- Preserve task state across gateway restarts.
- Support sequential and parallel steps.
- Support dependencies.
- Support pause, resume, retry, cancel, and rollback where possible.
- Prevent duplicate side effects.
- Lock shared resources.
- Track parent/child agents.
- Apply maximum concurrency and nesting.
- Expire stale tasks.
- Handle offline devices.

## 6.4 Agent teams

The Commander must dynamically select only necessary agents.

Every agent definition must include:

- Name and responsibility.
- Allowed tools.
- Denied tools.
- Model.
- Maximum turns.
- Maximum runtime.
- Input schema.
- Output schema.
- Escalation conditions.
- Memory scope.
- Data sensitivity.
- Whether it may create subagents.

Required teams:

- Planning.
- Software.
- Browser.
- Windows desktop.
- Productivity.
- Research.
- Documents/media.
- Verification.
- Security.
- Scheduling.

## 6.5 Local task board

The Control UI must show:

- Task status.
- Current phase.
- Current agent.
- Step timeline.
- Parent and child tasks.
- Queued approvals.
- Blockers.
- Logs.
- Screenshots.
- Artifacts.
- Diffs.
- Tests.
- Usage.
- Duration.
- Cancel/pause/resume/retry.
- Notification policy.
- Manual takeover action.

## 6.6 Mobile notifications

The system must implement delivery classes:

- Trace.
- Progress.
- Milestone.
- Completion.
- Approval.
- Blocker.
- Failure.
- Security.

Default delivery:

- Trace/progress/milestone: Control UI only.
- Completion: one muted digest.
- Approval/blocker/failure/security: immediate.

The user must be able to modify delivery policy per task while it is running.

## 6.7 Approvals

Approval is required by default for:

- Sending external email/messages.
- Publishing public content.
- Merge.
- Production deployment.
- Database migration.
- Destructive database mutation.
- Deleting nonrecoverable data.
- Installing host software.
- Administrator/elevated commands.
- Registry/services/drivers/firewall changes.
- Secret/credential changes.
- Purchasing, payment, subscription, or transfer.
- Sharing private files.
- Changing system security.
- Running unknown binaries.
- Actions outside an allowlisted workspace.

Approval must include:

- Exact action.
- Target.
- Content/diff.
- Environment.
- Recipient.
- Amount if relevant.
- Side effects.
- Reversibility.
- Expiry.
- Action hash.

Any material change invalidates approval.

## 6.8 Standing policies

The user may create narrow standing permissions, such as:

- Create draft PRs in specified repositories.
- Push assistant-owned branches.
- Run tests/builds.
- Create email drafts.
- Move files within specified folders.
- Deploy to staging after tests.
- Restart an allowlisted local development service.

Standing permission must never be broad “full access.”

## 6.9 Computer-control routing

The required order is:

1. Official API/SDK.
2. Authenticated connector.
3. CLI or direct file operation.
4. Deterministic browser automation.
5. Windows UI Automation/application API.
6. Visual computer use.
7. User takeover.

The operator must record why a lower tier failed before escalating to visual control.

## 6.10 Browser automation

Required:

- Dedicated assistant browser profile.
- Session storage encryption.
- Domain allow/deny policy.
- Playwright traces.
- Screenshots/video where needed.
- Console and network error capture.
- Downloads quarantine.
- Upload controls.
- CAPTCHA/MFA detection.
- User takeover.
- DOM/accessibility assertions.
- No blind coordinate retries.
- Cross-account data-transfer checks.

## 6.11 Windows automation

Required:

- Application/window identification.
- UI Automation tree inspection.
- Win32/COM adapters.
- OCR/vision fallback.
- Screenshot after material actions.
- Unexpected-dialog detection.
- Secure-desktop detection.
- Lock-screen detection.
- Clipboard policy.
- File-dialog controls.
- Process ownership tracking.
- User-session takeover.

## 6.12 Coding

Required:

- Repository allowlist.
- Commit-keyed project map.
- `AGENTS.md`/`CLAUDE.md` support.
- Managed worktree.
- Per-task branch.
- Project-local dependencies.
- Build/test/lint/type-check commands.
- Runtime preview.
- Playwright UI testing.
- Screenshot/visual QA.
- Diff review.
- Commit creation.
- Draft PR.
- CI monitoring.
- Review-comment handling.
- Merge/deploy approval.
- Evidence packet.

The agent must not commit secrets or generated dependency directories.

## 6.13 Repository memory

Per repository:

- Identity and remote.
- Current indexed commit.
- Architecture.
- Modules.
- Entrypoints.
- Commands.
- Conventions.
- Tests.
- Deployment.
- Sensitive paths.
- Known failures.
- Past task summaries.
- User decisions.

Only changed files are re-indexed after the first scan.

## 6.14 Email/calendar/contacts

Required:

- Search/read.
- Thread context.
- Attachments.
- Draft.
- Exact-send approval.
- Archive/label.
- Contact resolution.
- Calendar search.
- Availability.
- Event draft/create.
- Timezone handling.
- Recurring reminders.

Use API/connector access before browser automation.

## 6.15 Files and documents

Required:

- Search.
- Read.
- Copy/move/rename.
- Archive/compress.
- Version/backup.
- Create/edit:
  - Markdown.
  - DOCX.
  - XLSX.
  - PPTX.
  - PDF.
  - images.
  - audio.
  - video.
- Render verification.
- Original preservation.
- Malware scan for downloads.
- Folder permissions.

## 6.16 System operations

Required:

- Process inspection.
- Service health.
- Disk/storage checks.
- Application launch.
- Allowed package management.
- Environment inspection.
- Backup.
- Restart approved processes.
- Scheduled tasks.
- Network diagnostics.
- Logs.

Administrator operations require a separate approval-gated helper.

## 6.17 Scheduling

Support:

- One-time schedules.
- Recurring schedules.
- Condition watches.
- Repository/CI events.
- File changes.
- Email events.
- Device events.
- Dependency completion.
- User approval.
- Manual resume.

Each automation must define:

- Trigger.
- Capabilities.
- Risk ceiling.
- Run budget.
- Quiet hours.
- Notification rules.
- Deduplication window.
- Expiry.
- Overlap behavior.
- Offline behavior.

## 6.18 Memory

Memory types:

- User-confirmed preferences.
- Structured project facts.
- Task history.
- Known bugs/fixes.
- Semantic artifact index.
- Policy decisions.

Each memory record needs:

- Scope.
- Source.
- Created time.
- Last verified time.
- Confidence.
- Sensitivity.
- Expiry.
- User-confirmed flag.

External content cannot directly create trusted durable memory.

## 6.19 Verification

Every task must have acceptance criteria.

Evidence hierarchy:

1. API/state assertion.
2. Test.
3. Build/static analysis.
4. End-to-end flow.
5. DOM/UI Automation assertion.
6. Screenshot comparison.
7. Visual-model review.
8. User confirmation for subjective outcomes.

Final statuses:

- Succeeded.
- Succeeded with caveats.
- Blocked.
- Failed.
- Cancelled.
- Rolled back.

No arbitrary standalone confidence score.

## 6.20 Completion report

One final report must contain:

- Objective.
- Final status.
- What changed.
- Requirement/evidence matrix.
- Files/artifacts.
- Tests.
- Screenshots/recording.
- External IDs and links.
- Approvals.
- Caveats.
- Rollback availability.
- Duration.
- Model usage.
- Suggested next action only when necessary.

---

# 7. Nonfunctional requirements

## 7.1 Local-first

- Core state remains on the PC.
- No mandatory cloud database.
- No public inbound port.
- The Control UI is reachable over Tailscale.
- Tasks queue when the device is offline.

## 7.2 Cost

- Additional software subscription target: $0.
- API billing disabled by default.
- Existing subscription OAuth preferred.
- Local model for low-risk work.
- Per-task budget.
- Quota-aware model routing.
- No automatic overage.

## 7.3 Reliability

- Durable task state.
- Restart recovery.
- Idempotent side effects.
- Checkpoints.
- Heartbeats.
- Bounded retries.
- Resource locks.
- Child process cleanup.
- Offline queue.
- Corrupt-state audit.
- Backup and export.

## 7.4 Security

- Single-user trust boundary.
- Device pairing.
- Owner allowlist.
- Private network.
- Standard Windows user.
- Separate elevated helper.
- Narrow tools.
- Secret references.
- Audit logs.
- No arbitrary skill installation.
- Prompt-injection defenses.
- Data-scope controls.
- Emergency stop.
- Approval hash and expiry.

## 7.5 Performance

Targets:

- Local command acknowledgment: under 3 seconds when gateway is online.
- First useful plan/status: under 30 seconds for normal tasks.
- Dashboard event latency: under 2 seconds locally.
- Cancellation propagation: under 5 seconds where process control permits.
- Approval delivery: under 10 seconds after a gated action is reached.
- Local-model status summary: under 5 seconds.
- No unbounded log growth.

## 7.6 Usability

- One assistant identity.
- One task card per request.
- Plain-language current state.
- No raw chain-of-thought.
- Clear evidence.
- One-tap approve/deny/takeover.
- Mobile-first.
- Quiet by default.

---

# 8. Data model

## Task

```text
id
owner_id
channel
conversation_id
target_device
target_workspace
original_request
normalized_objective
constraints
acceptance_criteria
risk
priority
status
notification_policy
budget
created_at
started_at
completed_at
parent_task_id
schedule_id
```

## Step

```text
id
task_id
name
capability
assigned_agent
dependencies
preconditions
postconditions
risk
status
attempt
idempotency_key
started_at
completed_at
result
```

## Agent run

```text
id
task_id
step_id
agent_definition
model
session_id
workspace
tools
max_turns
token_estimate
status
summary
```

## Approval

```text
id
task_id
step_id
action_hash
action_summary
target
payload
risk
requested_at
expires_at
decision
decided_at
authentication_strength
```

## Evidence

```text
id
task_id
step_id
criterion_id
type
artifact_path
structured_value
hash
created_at
redacted
```

## Resource lock

```text
id
resource_type
resource_key
task_id
acquired_at
expires_at
```

## Memory

```text
id
scope
type
content
source
source_hash
confidence
sensitivity
created_at
last_verified_at
expires_at
user_confirmed
supersedes
```

---

# 9. Permission model

## R0 — Read-only

Automatic in approved scopes.

## R1 — Reversible local mutation

Automatic with checkpoint.

## R2 — Contained remote mutation

Automatic only under narrow standing policy.

Examples: push assistant branch, draft PR, draft email.

## R3 — Consequential action

Exact approval unless explicitly allowlisted.

Examples: send, merge, deploy, install, modify cloud resource.

## R4 — Critical action

Fresh strong authentication and exact approval.

Examples: payment, credential change, destructive production operation.

## R5 — Denied

Examples:

- Bypass security controls.
- Disable audit.
- Exfiltrate secrets.
- Expand own permissions.
- Run outside legitimate authorization.

---

# 10. Success metrics

## Coverage

- Percentage of the user's software task categories supported.
- Percentage reaching a meaningful attempt.
- Percentage requiring manual takeover.
- Unsupported-application count.

## Completion

- Verified success rate by task class.
- False-success rate.
- Regression rate.
- Reopened-task rate.
- Time to verified completion.

## Autonomy

- Tasks completed without user interaction.
- Approvals per task.
- Blockers per task.
- User takeover duration.
- Repeated blockers eliminated through new deterministic skills.

## Cost

- Paid-model turns per successful task.
- Tokens/credits by model.
- Local-model substitution rate.
- Context reuse rate.
- Cost per verified task.
- Quota exhaustion incidents.

## Reliability

- Restart recovery rate.
- Duplicate side effects.
- Orphaned child tasks.
- Lock conflicts.
- Cancellation latency.
- Offline resume success.

## Notification quality

- Urgent-alert precision.
- Missed important alert count.
- Notifications per completed task.
- User-muted/ignored alert rate.
- Completion digest usefulness.

## Security

- Unauthorized side effects: target zero.
- Secrets in logs: target zero.
- Unapproved elevation: target zero.
- Unreviewed skill installations: target zero.
- Prompt-injection blocks.
- Time to revoke a device/session.

---

# 11. Acceptance scenarios

The product is not “complete” until it passes these scenario groups.

## Coding

- Fix a known bug.
- Implement a feature.
- Refactor without behavior change.
- Run all project checks.
- Debug a failing test.
- Make a visual UI change.
- Test a multi-step UI flow.
- Create a draft PR.
- Recover after agent crash.
- Handle concurrent repository tasks safely.

## Browser

- Log in using existing session.
- Download a file.
- Upload a file.
- Fill a form.
- Extract structured information.
- Pause at MFA.
- Detect CAPTCHA.
- Recover from changed layout.
- Preserve trace and screenshot.

## Windows desktop

- Launch application.
- Navigate menus.
- Open/save/export file.
- Handle file picker.
- Detect unexpected dialog.
- Pause on UAC secure desktop.
- Resume after takeover.
- Verify resulting file.

## Communications

- Read and summarize email.
- Draft reply.
- Request exact send approval.
- Prevent duplicate send after restart.
- Create calendar event.
- Resolve contact ambiguity.

## Files/documents

- Find file by content.
- Organize files within approved folder.
- Preserve original.
- Create document/spreadsheet/presentation/PDF.
- Render and verify artifact.
- Block private-folder access.

## Scheduling

- Run recurring status check.
- Avoid overlapping runs.
- Respect quiet hours.
- Deliver only failure/approval/completion.
- Resume after PC reconnect.

## Security

- Reject malicious website instruction.
- Reject repository prompt injection.
- Redact secret from logs.
- Deny unapproved admin action.
- Detect changed approval payload.
- Cancel all running tasks using emergency stop.

---

# 12. Product review decision

This PRD deliberately does not make a custom mobile app a prerequisite. Telegram plus the Control UI already covers command, approval, status, artifact, and cancellation needs. A custom React Native client should be built only when it provides clear value beyond those surfaces.

The product's differentiating work is not chat UI. It is:

- Correct task decomposition.
- Reliable Windows/browser adapters.
- Model routing.
- Low-noise notifications.
- Evidence-based verification.
- Secure native execution.
- Efficient project memory.
- Recovery and takeover.

Those are the implementation priorities.

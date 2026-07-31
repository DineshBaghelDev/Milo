# Local AI PC Operator
## Deep Research, Architecture Decision, Tool Review, and Cost Strategy

**Research date:** 30 July 2026  
**Target machine:** Windows 11, Intel Core i7-12700H, 16 GB RAM, NVIDIA RTX 4050 6 GB  
**Operating constraint:** Local-first, native execution on the user's PC, no mandatory paid cloud, no Docker/container dependency  
**Primary paid intelligence:** Existing ChatGPT/Codex and Claude subscriptions  
**Product objective:** Let one user direct an AI operator from a phone and have it perform nearly all software-accessible work on the connected PC, while requesting intervention only for approvals, genuine blockers, and manual takeover.

---

# 1. Executive conclusion

Do **not** build the entire platform from scratch.

The best current foundation is:

- **OpenClaw** as the local assistant gateway, channel router, task ledger, durable workflow layer, agent/session manager, approval surface, usage tracker, and control dashboard.
- **Telegram** as the primary mobile command and urgent-approval channel.
- **OpenClaw Control UI**, reached through **Tailscale Personal**, for live progress, logs, artifacts, tasks, usage, and cancellations.
- **RustDesk over Tailscale** for manual takeover when automation reaches a locked screen, CAPTCHA, MFA prompt, unexpected desktop state, or unsupported application.
- **Codex** as the main coding, repository, testing, and development-computer-use worker.
- **Claude Code** as the main architecture, research, difficult debugging, specification, and independent-review worker.
- **A small local model** through LM Studio for routing, log compression, task titles, notification summaries, memory extraction, and other low-risk work.
- **Playwright/OpenClaw Browser** for deterministic browser operation.
- **Microsoft UFO² plus Windows UI Automation adapters** for normal Windows desktop work.
- **Codex Computer Use** and **UI-TARS Desktop** only as visual fallbacks.
- **Git worktrees, project-local environments, Windows permissions, backups, and native process controls** instead of containers.

This can be built with effectively zero additional software subscription cost. The real recurring costs are the user's existing ChatGPT and Claude plans, electricity, and internet. API billing should be disabled by default.

The goal should be phrased as:

> The operator can attempt at least 95% of the software-accessible tasks the user normally performs and can complete the majority autonomously. When it cannot proceed safely or reliably, it sends one high-priority message containing the blocker, evidence, and a direct takeover path.

That is realistic. A guarantee of 95% autonomous success across arbitrary Windows applications is not currently realistic.

---

# 2. Research method

The tool review prioritized:

1. Official product documentation.
2. Official GitHub repositories.
3. Primary research papers for GUI-agent limitations and architecture.
4. Current pricing and usage documentation.
5. Windows compatibility.
6. Local/self-hosted operation.
7. Ability to reuse ChatGPT/Codex and Claude subscription authentication.
8. Maintenance activity as of July 2026.
9. Permission, approval, task durability, and audit support.
10. Token and cost efficiency.

The research did not attempt to enumerate every abandoned GitHub experiment. It covered the high-signal maintained tools that materially affect the architecture.

---

# 3. Final architecture decision

```text
PHONE
├── Telegram
│   ├── commands, voice notes, images, documents
│   ├── approval cards
│   ├── blocker/failure alerts
│   └── one final completion digest
├── Control UI / PWA through Tailscale
│   ├── live task board
│   ├── logs and screenshots
│   ├── agent activity
│   ├── artifacts and diffs
│   ├── usage/quota
│   └── pause, cancel, retry
└── RustDesk through Tailscale
    └── direct manual takeover

WINDOWS PC
└── OpenClaw Windows Hub / local Gateway
    ├── Commander
    ├── deterministic TaskFlow
    ├── task ledger in SQLite
    ├── Workboard
    ├── approvals and notification policy
    ├── secrets references
    ├── agent workspaces and memory
    ├── ACP coding-agent sessions
    │   ├── Codex
    │   ├── Claude Code
    │   └── optional OpenCode
    ├── execution adapters
    │   ├── filesystem
    │   ├── PowerShell / terminal
    │   ├── Git / GitHub
    │   ├── Playwright browser
    │   ├── Windows UI Automation / UFO²
    │   ├── Codex Computer Use
    │   ├── UI-TARS visual fallback
    │   ├── documents and media
    │   └── connected services
    ├── verifier agents
    └── local model endpoint

OPTIONAL FREE SERVICES
├── Tailscale coordination
├── Telegram Bot API
└── GitHub Free
```

There is no required application server in the cloud. The messaging platform may retain incoming messages while the PC is offline, but the task cannot run until the PC reconnects. Tailscale provides secure remote connectivity without a public inbound port.

---

# 4. Why OpenClaw is the correct base

OpenClaw is MIT licensed [R1]. It currently provides native Windows support through Windows Hub, a PowerShell installation path, and a WSL2 Gateway option [R2].

More importantly, it already implements pieces that would take months to recreate correctly:

- Multi-channel assistant gateway.
- Telegram and WhatsApp adapters.
- Pairing and owner controls.
- Local Control UI.
- Durable background tasks.
- TaskFlow state persisted in SQLite across gateway restarts.
- Task cancellation and audit commands.
- Workboard with relational task, proof, artifact, dependency, log, and notification state.
- Multi-agent routing.
- Isolated agent workspaces.
- Subagents and detached background sessions.
- Managed git worktrees.
- ACP sessions for Claude Code, Codex, OpenCode, and other coding harnesses.
- Codex-native delegation.
- Approval forwarding.
- Cron and conditional work.
- Usage and quota tracking.
- Secret references and secret audits.
- Local browser control.
- Windows node capabilities.

These functions are documented in [R3]–[R13].

### What OpenClaw should not be trusted to do automatically

OpenClaw is a personal-assistant trust boundary, not a hostile multi-tenant sandbox [R12]. Its security documentation explicitly recommends separate operating-system users or hosts for separate trust boundaries.

Installed skills run with the authority delegated to the agent. Therefore:

- Do not auto-install arbitrary marketplace skills.
- Pin every dependency.
- Review skill source before enabling it.
- Keep a local allowlist.
- Give each agent the minimum tool set.
- Treat repositories, websites, emails, documents, and tool output as untrusted data.
- Keep the Commander unable to run unrestricted host commands.
- Route execution through specialist agents and explicit policies.

OpenClaw is the orchestration foundation, not a reason to abandon security design.

---

# 5. Mobile channel decision

## 5.1 Recommended: Telegram

Use Telegram as the primary channel.

Advantages:

- Straightforward bot setup.
- Native bot API.
- Good support for text, files, images, audio, commands, topics, and buttons.
- OpenClaw supports execution approvals in owner DMs and optionally in the originating chat or topic [R10].
- No need to attach automation to the user's personal messaging account.
- A dedicated private group can have separate topics:
  - `Commands`
  - `Approvals`
  - `Completions`
  - `Failures`
- The `Completions` topic can be muted.
- Approvals can remain unmuted.
- General logs do not need to enter Telegram at all.

## 5.2 WhatsApp: optional, approval-only

OpenClaw's WhatsApp channel is based on WhatsApp Web through Baileys [R11]. Baileys is an unofficial reverse-engineered WhatsApp Web client.

That means:

- It is convenient and has no normal Cloud API message charge.
- It should use a dedicated number, never the user's primary number.
- There is a nonzero account restriction or ban risk.
- It can break when WhatsApp changes its protocol.
- It should not be the only control channel.

Recommended usage if WhatsApp is required:

- Dedicated SIM/number.
- Only the owner is allowed to message the assistant.
- Low message volume.
- Only approvals, blockers, failures, and final completion.
- No log streaming.
- Telegram and Control UI remain configured as recovery channels.

The official WhatsApp Business Platform is more stable but introduces setup complexity and may introduce message charges according to message category and current Meta pricing [R30].

## 5.3 Notification policy

Every task event receives a delivery class:

| Class | Examples | Phone delivery |
|---|---|---|
| `TRACE` | command output, agent thoughts, file reads | Control UI only |
| `PROGRESS` | step started, test running, retry | Control UI only |
| `MILESTONE` | implementation finished, tests started | Task timeline only |
| `COMPLETION` | all acceptance criteria verified | One digest in muted completion topic |
| `APPROVAL` | send, delete, deploy, install, secret, payment | Immediate approval message |
| `BLOCKER` | CAPTCHA, MFA, locked desktop, ambiguity | Immediate message |
| `FAILURE` | retries exhausted | Immediate message |
| `SECURITY` | suspicious instruction, credential issue | Immediate message |

Rules:

1. Never send one message per subagent.
2. Never send raw logs to the phone.
3. Maintain one task card/message and edit it when the channel supports updates.
4. Aggregate all completed substeps into one final digest.
5. Add quiet hours for nonurgent completion messages.
6. Approval, security, and blocker alerts bypass quiet hours.
7. If multiple tasks complete within a configured window, send one batch digest.
8. The user can request `/status`, `/tasks`, or open the Control UI at any time.

---

# 6. Remote connectivity and manual takeover

## 6.1 Tailscale Personal

Tailscale's Personal plan is currently $0 and intended for securely connecting personal devices [R27].

Use it for:

- Accessing OpenClaw Control UI from the phone.
- Connecting RustDesk directly over the private network.
- Reaching local development previews.
- Avoiding router port forwarding.
- Keeping the gateway on a private address.
- Optional SSH/terminal access.

Do not expose OpenClaw, RustDesk, browser debugging ports, or local model servers directly to the internet.

## 6.2 RustDesk

Use RustDesk as the human takeover mechanism.

Operation:

1. The assistant detects a blocker.
2. It captures a screenshot and current state.
3. It sends one urgent message.
4. The message includes a link or instruction to open RustDesk.
5. The user completes MFA, CAPTCHA, secure desktop, subjective visual adjustment, or unsupported action.
6. The user presses “resume.”
7. The workflow verifies the resulting state and continues.

Run RustDesk over Tailscale. A dedicated public relay is unnecessary for the initial local deployment.

## 6.3 PC sleeping or off

No local architecture can execute while the PC is powered off.

Options:

- Configure Windows to remain awake while plugged in.
- Enable Wake-on-LAN when supported.
- Use an always-on router, Raspberry Pi, spare phone, or inexpensive microcontroller as a wake relay.
- Queue tasks until the gateway heartbeat returns.
- Allow cloud-capable Codex/Claude work only when explicitly requested.

The system must report `WAITING_FOR_DEVICE`, not pretend to be working.

---

# 7. Model and agent strategy

## 7.1 One product identity, multiple bounded agents

The user should see one assistant. Internally, use agent teams.

Do not run a theatrical company of permanently active agents. Spawn specialists only when the task graph requires them.

Recommended maximums:

- Normal task: 1 Commander + 1–2 specialists.
- Complex coding task: 1 Commander + 2–4 specialists.
- Maximum nesting depth: 2.
- Maximum concurrent paid-model agents: 3 by default.
- Independent verifier only for medium/high-risk tasks.
- No recursive “agent creates an unrestricted agent team.”

## 7.2 Agent catalogue

### Control agents

- **Commander:** owns intent, task graph, progress, and final report; no unrestricted host execution.
- **Intent Router:** classifies task, target, risk, and required capabilities using a local model when possible.
- **Policy Agent:** advisory analysis only; the actual permission decision remains deterministic.
- **Scheduler:** creates time/condition triggers.
- **Budget Controller:** enforces provider, turn, token, retry, and duration budgets.

### Software team

- **Repository Mapper:** creates a commit-keyed architecture map.
- **Planner:** converts requirements into files, tests, and acceptance criteria.
- **Implementation Agent:** edits code in a worktree.
- **Debug Agent:** isolates failures.
- **Test Agent:** runs unit, integration, build, lint, and type checks.
- **Browser QA Agent:** runs application flows.
- **Visual QA Agent:** reviews screenshots and responsive layouts.
- **Git Agent:** commits, pushes, creates draft PRs, and monitors CI.
- **Security Reviewer:** reviews sensitive diffs and dependency changes.
- **Final Reviewer:** independently verifies the evidence.

### Computer team

- **Browser Operator:** Playwright/OpenClaw Browser.
- **Windows UIA Operator:** UFO²/FlaUI/pywinauto.
- **Visual Computer Operator:** Codex Computer Use or UI-TARS.
- **System Operator:** narrow PowerShell and filesystem actions.
- **Takeover Coordinator:** packages current state and pauses for the user.

### Productivity team

- **Email Agent**
- **Calendar Agent**
- **Contact Resolver**
- **File Manager**
- **Document Agent**
- **Spreadsheet Agent**
- **Presentation Agent**
- **PDF Agent**
- **Research Agent**
- **Media Agent**

Each agent gets:

- A focused prompt.
- A narrow tool allowlist.
- A model appropriate to its work.
- A maximum turn count.
- A time limit.
- An output schema.
- A clear completion contract.

## 7.3 Codex role

Codex should be the default for:

- Repository exploration.
- Code implementation.
- Tests.
- Refactoring.
- UI changes.
- Git worktrees.
- Build and runtime debugging.
- Browser-based application QA.
- Codex Computer Use for development-related GUI work.
- Repetitive repository maintenance.

Current Codex supports local CLI use, a Windows desktop app, multiple agents, worktrees, subagents, skills, and mobile supervision [R14]–[R18].

Suggested model routing:

| Work | Codex tier |
|---|---|
| Repetitive edits, tests, formatting, searches | Luna |
| Normal implementation and debugging | Terra |
| Hard architecture, unfamiliar code, difficult failures | Sol |
| Independent review | Usually Terra; Sol only for high-risk changes |

Codex subagents consume additional tokens [R16]. Use them only for genuinely independent work.

## 7.4 Claude role

Claude Code should be the default for:

- Product requirements.
- Architecture decisions.
- Research synthesis.
- Large change planning.
- Difficult debugging when Codex stalls.
- Security and design review.
- Human-facing writing.
- Reviewing a Codex implementation.
- Working across multiple repositories when deep context is needed.

Suggested routing:

| Work | Claude class |
|---|---|
| Small classification or summarization | Haiku-class model when available |
| Daily planning, review, research, debugging | Sonnet |
| Hard architecture and high-impact analysis | Opus/Fable-class model only when justified |

Claude Pro/Max usage is shared between Claude and Claude Code [R19]. Claude CLI supports maximum-turn limits and machine-readable output [R21]. Subagents isolate contexts and permit specialized models/tools [R20].

## 7.5 Local model role

Use LM Studio or another local OpenAI-compatible server for:

- Intent classification.
- Task naming.
- Log compression.
- Notification summarization.
- Extracting candidate memory.
- Deduplicating events.
- Selecting a predefined workflow.
- Converting structured tool output into concise status.
- Low-risk document categorization.

Do not use the 6 GB GPU as the main complex coding or visual-computer-use engine. The hardware is adequate for small quantized models, but frontier models will remain much more capable.

The local model must not approve actions or make security decisions.

---

# 8. Computer-control tool stack

Use a layered system. Never start with screenshot clicking when a structured interface exists.

## Tier 1 — API, connector, and direct file operations

Examples:

- GitHub App or `gh`.
- Gmail/Calendar APIs or connected tools.
- Filesystem APIs.
- Database clients.
- Vercel/Supabase CLIs and APIs.
- Document libraries.
- Application command-line interfaces.

This tier is fastest, cheapest, and easiest to verify.

## Tier 2 — Deterministic terminal and PowerShell

Use:

- Narrow command templates.
- Working-directory restrictions.
- Environment allowlists.
- Timeouts.
- Exit-code checks.
- Output capture.
- Before/after state verification.
- Approval for elevation and destructive commands.

## Tier 3 — Playwright and OpenClaw Browser

Playwright offers auto-waiting, assertions, traces, screenshots, video, multiple browsers, and a token-efficient CLI for coding agents [R23].

Use this tier for:

- Websites.
- Web applications.
- Login sessions.
- Forms.
- Downloads.
- Uploads.
- UI tests.
- Screenshots.
- DOM-based verification.

## Tier 4 — Browser-agent fallback

Use only when deterministic scripts are expensive or the page changes frequently:

- **Stagehand:** hybrid code and natural-language browser automation [R25].
- **Browser Use:** MIT-licensed agent browser [R24].
- **Midscene or equivalent:** visual browser/mobile automation where appropriate.

Do not install three browser-agent frameworks at the start. Use Playwright first, Stagehand second.

## Tier 5 — Windows UI Automation

Use:

- **Microsoft UFO²** as the high-level Windows agent.
- **FlaUI** or Microsoft UI Automation libraries for custom adapters.
- **pywinauto** for Python-based Win32/UIA control.
- Application-specific COM or native APIs.

UFO² combines Windows UI Automation, Win32, COM, application introspection, and hybrid GUI/API execution [R22]. This is more reliable than pure screenshots.

## Tier 6 — Visual computer use

Use when UI Automation cannot identify the interface:

- Codex Computer Use.
- UI-TARS Desktop.
- OCR plus controlled input.
- Screenshot observation after every material action.

This tier is expensive and fragile. It must have:

- Step limit.
- Time limit.
- Screenshot budget.
- Unexpected-dialog stop.
- Target-window verification.
- No blind repeated clicking.
- Human takeover fallback.

## Tier 7 — User takeover

RustDesk. The workflow remains open and resumes after the user completes the blocked action.

---

# 9. Native Windows execution without containers

The system can run directly on the user's PC, but “no container” removes a major safety boundary.

Required native controls:

1. Run OpenClaw and agents as a standard Windows user.
2. Do not grant administrator rights to the normal agent.
3. Use a separate, approval-gated elevated helper for administrator operations.
4. Use git worktrees for every coding task.
5. Create a branch before edits.
6. Use project-local Python virtual environments.
7. Use project-local Node dependencies and lockfiles.
8. Apply NTFS access rules to restrict private folders.
9. Maintain an allowlist of workspaces.
10. Use Windows Defender and SmartScreen.
11. Block automatic execution of downloaded `.exe`, `.msi`, scripts, and unknown binaries.
12. Set process time, CPU, and memory limits where practical.
13. Track every child process and kill the process tree on cancellation.
14. Create backups or restore points before system-level changes.
15. Use a dedicated browser profile for the assistant.
16. Keep password-manager and banking applications off the agent allowlist.
17. Require approval for registry, services, startup entries, drivers, firewall, scheduled tasks, package installs, and environment variables.
18. Use Codex's native Windows sandbox mode where compatible; it still runs locally and is not a Docker dependency.
19. For untrusted repositories, use read-only inspection first. Never execute repository setup scripts automatically.
20. If the user refuses every form of isolation, unknown binaries remain a hard manual blocker.

A separate Windows account named, for example, `AI-Operator`, is strongly preferable. The user can still permit selected folders and applications. This limits accidental access without preventing normal desktop automation.

---

# 10. Task workflow

```text
RECEIVED
→ normalize request
→ identify device/project/account
→ retrieve scoped memory
→ create acceptance criteria
→ choose deterministic workflow
→ choose minimal agent team
→ reserve repository/browser/app resources
→ create checkpoint/worktree/backup
→ execute actions
→ stream logs to Control UI
→ request approval only at policy boundaries
→ verify resulting state
→ retry bounded failures
→ send takeover request on genuine blocker
→ produce one final digest
→ update audited memory
→ release locks
```

Task states:

- `RECEIVED`
- `PLANNING`
- `QUEUED`
- `RUNNING`
- `WAITING_FOR_DEVICE`
- `WAITING_FOR_APPROVAL`
- `WAITING_FOR_USER`
- `VERIFYING`
- `SUCCEEDED`
- `SUCCEEDED_WITH_CAVEATS`
- `BLOCKED`
- `FAILED`
- `CANCELLED`
- `ROLLING_BACK`
- `ROLLED_BACK`

Every side effect needs an idempotency key to prevent duplicate emails, messages, PRs, deployments, or file operations after retry/restart.

---

# 11. Token and quota optimization

## 11.1 Core rule

Do not ask Claude and Codex to independently solve every task.

Default:

- One primary worker.
- One cheap/local router.
- One verifier only when risk justifies it.

## 11.2 Task routing

| Task | Primary | Secondary |
|---|---|---|
| Tiny edit/test | Codex Luna | None |
| Normal feature | Codex Terra | Local verifier/tests |
| Hard code problem | Codex Sol | Claude Sonnet review |
| Architecture/PRD | Claude Sonnet | Codex Terra feasibility review |
| Critical architecture | Claude Opus/Fable class | Codex Sol review |
| Browser operation | Playwright + Terra/local | Visual model only on failure |
| Desktop operation | UFO² + suitable model | Codex Computer Use/UI-TARS fallback |
| Log summarization | Local model | None |
| Notification writing | Local model | None |
| Security-critical change | Strong primary | Alternate-vendor reviewer |

## 11.3 Context reduction

- Keep `AGENTS.md` and `CLAUDE.md` concise.
- Put detailed instructions in on-demand skills.
- Use one project memory summary keyed by git commit.
- Before a task, retrieve only relevant modules and prior decisions.
- Use `git diff`, `git status`, `ripgrep`, LSP, AST search, and dependency graphs before broad file reads.
- Start a fresh paid-model session for each independent task.
- Resume only when prior context is materially useful.
- Let subagents return structured summaries, not complete transcripts.
- Never copy browser traces, full logs, or test output into the Commander context; summarize locally and attach raw evidence separately.
- Give the verifier the request, diff, checks, and evidence—not the entire execution transcript.
- Use local embeddings or full-text search for memory retrieval.
- Expire stale memory.
- Avoid default 1M-token contexts.
- Use prompt caching where supported.
- State each instruction once.
- Expose only tools relevant to the current task.

OpenAI's current guidance reports that leaner prompts can materially reduce tokens and cost while improving measured agent performance; the exact gain must be validated on this system [R18].

## 11.4 Agent limits

Default task budget:

```text
paid primary agents: 1
paid parallel agents: max 3
subagent depth: max 2
implementation retries: 2
visual-computer-use attempts: 1
planner revisions: 1
verifier retries: 1
maximum unchanged repeated command: 1
maximum paid-model wall time: configurable per task
```

Claude Code supports `--max-turns`; use it for noninteractive agents [R21].

## 11.5 Quota-aware routing

Track:

- ChatGPT/Codex five-hour and weekly usage where exposed.
- Claude session and weekly usage.
- Per-model token/credit estimates.
- Local-model utilization.
- Task cost attribution.

Policies:

- At 70% of a quota window: prefer cheaper tiers and local work.
- At 85%: stop optional reviewers and parallel agents.
- At 95%: reserve paid usage for active approvals, blockers, and critical tasks.
- Never enable pay-as-you-go automatically.
- Notify the user once when an important task would require paid overage.
- Batch maintenance tasks.
- Suspend low-priority scheduled agents when quotas are constrained.
- Do not use fast/priority modes unless the user marks the task urgent.

## 11.6 Repository intelligence

Per repository, maintain:

- Commit hash.
- Framework and package manager.
- Entrypoints.
- Test commands.
- Build commands.
- Architecture summary.
- Module graph.
- Relevant conventions.
- Sensitive paths.
- Deployment flow.
- Known failures.
- Last successful checks.

On each task:

1. Compare current commit with indexed commit.
2. Re-index changed files only.
3. Load relevant module summaries.
4. Let the coding agent inspect raw files as needed.
5. Update the map after merge.

This prevents repeated whole-repository ingestion.

---

# 12. Cost model

## Required recurring software cost

| Item | Cost |
|---|---:|
| OpenClaw | $0 |
| Telegram Bot | $0 software/message fee |
| Tailscale Personal | $0 |
| RustDesk client/direct connection | $0 |
| Playwright | $0 |
| UFO² | $0 |
| UI-TARS Desktop | $0 |
| Browser Use | $0 |
| Stagehand SDK | $0 |
| LM Studio/local model | $0 |
| SQLite/Git/PowerShell | $0 |
| Existing ChatGPT Plus | Current official price: $20/month |
| Existing Claude Pro | Current official price: $20/month |

If those two subscriptions are already paid, the target **additional recurring software cost is approximately $0**.

Actual costs:

- Electricity.
- Internet.
- Storage backups.
- Optional domain.
- Optional paid API overage.
- Optional official WhatsApp Business messages.
- Optional higher ChatGPT or Claude plan if usage consistently exceeds limits.

## Cost control decision

Start with:

- ChatGPT Plus.
- Claude Pro.
- API keys disabled.
- Telegram.
- Tailscale Personal.
- Local model for low-risk work.

Do not purchase Claude Max or ChatGPT Pro until measured task logs prove that limits, not poor routing, are the bottleneck.

---

# 13. Security and abuse review

## Threat: malicious repository instructions

A repository can contain an `AGENTS.md`, script, package hook, or documentation that instructs the agent to expose secrets or run dangerous commands.

Mitigation:

- Repository content is untrusted.
- Project instructions may guide coding style but cannot alter policy.
- Setup/install scripts require inspection.
- Secret-bearing directories are blocked.
- Network egress is restricted where possible.
- Unknown binaries require approval.

## Threat: prompt injection from websites/email/documents

Mitigation:

- External content never authorizes tools.
- Separate content from user instructions.
- Tool allowlists are enforced outside the model.
- Cross-account data movement needs explicit policy.
- Sensitive actions require exact approval.

## Threat: unrestricted agent swarm

Mitigation:

- Deterministic task graph.
- Maximum concurrency/depth.
- Agent capability scopes.
- Budget controller.
- Parent-child task ledger.
- Cancellation propagation.

## Threat: duplicate side effects after restart

Mitigation:

- Idempotency key for every external mutation.
- Verify existing remote state before retry.
- Durable task state.
- Store external object IDs.

## Threat: phone notification overload

Mitigation:

- Delivery classes.
- Control UI for all logs.
- Completion digests.
- Muted completion topic.
- Only approval/blocker/failure/security alerts interrupt.

## Threat: WhatsApp account ban

Mitigation:

- Telegram primary.
- Dedicated WhatsApp number.
- Low-volume approval-only use.
- Recovery channel.
- Option to move to official Business Platform.

## Threat: local PC damage without containers

Mitigation:

- Standard user.
- Narrow elevated helper.
- Worktrees.
- backups.
- ACLs.
- process limits.
- no unknown binaries.
- approval for system changes.

## Threat: stale or poisoned memory

Mitigation:

- Scope, source, timestamp, confidence, expiry.
- User-editable memory.
- External content cannot become trusted memory automatically.
- Contradictions create review items.

## Threat: false completion

Mitigation:

- Requirement-to-evidence table.
- Tests and resulting-state assertions.
- Independent reviewer for important tasks.
- `SUCCEEDED_WITH_CAVEATS` rather than hiding missing checks.

## Threat: leaked secrets in logs/model context

Mitigation:

- OpenClaw SecretRefs and secret audit [R13].
- Opaque secret references to agents.
- Redaction before logging.
- Dedicated browser profiles.
- No secrets in memory.

---

# 14. What not to use as the core

## Do not build a second orchestration platform immediately

Avoid combining OpenClaw, LangGraph, Temporal, n8n, Activepieces, Hermes, Open Interpreter, Agent Zero, and AutoGen into one system.

This creates:

- Duplicate task state.
- Conflicting permissions.
- More failure modes.
- More context handoffs.
- Harder debugging.
- More token consumption.

Use OpenClaw TaskFlow and ACP first. Add another workflow engine only after a measured requirement cannot be represented.

## Do not use pure visual clicking as the default

It is slower, token-heavy, and less reliable. Prefer API, CLI, Playwright, UI Automation, then visual fallback.

## Do not use WhatsApp as the only channel

The free OpenClaw route depends on an unofficial Web client.

## Do not use a large permanent multi-agent team

Agents cost tokens even when their work is redundant. Spawn agents per task.

## Do not give the Commander unrestricted terminal access

The coordinator is exposed to the most context and therefore the greatest prompt-injection risk.

## Do not enable automatic paid overage

The goal is near-free operation.

## Do not allow arbitrary marketplace skill installation

Audit and pin local skills.

---

# 15. Final tool selection matrix

| Area | Adopt | Optional fallback | Reject initially |
|---|---|---|---|
| Local gateway | OpenClaw | Custom service later | Build everything from scratch |
| Mobile commands | Telegram | WhatsApp dedicated number | Personal WhatsApp as sole channel |
| Logs/dashboard | OpenClaw Control UI | Custom PWA later | Phone log spam |
| Private network | Tailscale Personal | Headscale later | Public port forwarding |
| Manual takeover | RustDesk over Tailscale | MeshCentral | Blind visual retry loops |
| Coding | Codex | Claude Code/OpenCode | Generic GUI agent for code |
| Architecture/research | Claude Code | Codex | Both models on every task |
| Browser | Playwright/OpenClaw Browser | Stagehand, Browser Use | Screenshot clicking first |
| Windows desktop | UFO²/UI Automation | Codex Computer Use, UI-TARS | Coordinates-only automation |
| Workflows | OpenClaw TaskFlow | LangGraph for special workflows | Multiple orchestrators |
| Task UI | OpenClaw Workboard | Custom mobile UI later | Chat-only state |
| State | OpenClaw SQLite + Git | Extra Postgres only if needed | Cloud database requirement |
| Memory | Structured local files/SQLite | Local embeddings | Huge vector stack immediately |
| Low-cost model | LM Studio local endpoint | Ollama | Paid API for routing/logs |
| Secrets | OpenClaw SecretRefs | Password-manager bridge | Plaintext `.env` everywhere |
| Scheduling | OpenClaw cron/TaskFlow | Windows Task Scheduler | Cloud scheduler requirement |

---

# 16. Source index

The following sources were used as the primary research basis. References are titles and publishers rather than copied web content.

- **[R1]** OpenClaw GitHub — MIT License.
- **[R2]** OpenClaw documentation — Windows platform and Windows Hub.
- **[R3]** OpenClaw documentation — Task flow.
- **[R4]** OpenClaw documentation — Background tasks and `openclaw tasks`.
- **[R5]** OpenClaw documentation — Workboard plugin.
- **[R6]** OpenClaw documentation — ACP agents.
- **[R7]** OpenClaw documentation — Managed worktrees.
- **[R8]** OpenClaw documentation — Multi-agent routing.
- **[R9]** OpenClaw documentation — Control UI.
- **[R10]** OpenClaw documentation — Telegram and execution approvals.
- **[R11]** OpenClaw documentation — WhatsApp through Baileys Web.
- **[R12]** OpenClaw documentation — Gateway security.
- **[R13]** OpenClaw documentation — SecretRefs and secrets audit.
- **[R14]** OpenAI — Codex pricing and plan availability.
- **[R15]** OpenAI — Codex rate card.
- **[R16]** OpenAI — Codex subagents.
- **[R17]** OpenAI — Codex app, local CLI, worktrees, and Windows availability.
- **[R18]** OpenAI developer guidance — lean prompts, agent workflows, and token efficiency.
- **[R19]** Anthropic Help Center — Claude Code with Pro/Max and shared usage.
- **[R20]** Anthropic Claude Code documentation — subagents.
- **[R21]** Anthropic Claude Code documentation — CLI, permission modes, structured output, and maximum turns.
- **[R22]** Microsoft UFO² documentation and research paper.
- **[R23]** Microsoft Playwright documentation.
- **[R24]** Browser Use GitHub.
- **[R25]** Stagehand documentation and GitHub.
- **[R26]** ByteDance UI-TARS Desktop GitHub.
- **[R27]** Tailscale official Personal-plan pricing.
- **[R28]** RustDesk official repository and documentation.
- **[R29]** LM Studio official system requirements and local server documentation.
- **[R30]** Meta for Developers — WhatsApp Business Platform pricing.

---

# 17. Final reviewed verdict

The product is feasible as a serious personal system, but not as “one model with unrestricted mouse and terminal.”

The correct system is:

- Local-first.
- One operator identity.
- Many bounded agents.
- Durable task state.
- Quiet dashboard logging.
- Urgent phone approvals only.
- Structured automation first.
- Visual computer use as fallback.
- Manual takeover always available.
- Existing subscriptions used selectively.
- Local model for cheap operations.
- No automatic API charges.
- Native Windows execution with strict guardrails.

OpenClaw removes a large amount of infrastructure work. Codex and Claude provide the intelligence. Playwright and UFO² provide reliable control. Telegram, Tailscale, and RustDesk provide the mobile loop. The remaining work is integration, policy, verification, and task-specific skills—not rebuilding an entire agent platform.

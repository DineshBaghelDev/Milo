# Recovery & Backup Runbook — Milo AI PC Operator

**Version:** 1.0  
**Date:** 2026-08-01

---

## Emergency stop

**Script:** `scripts/recovery/emergency-stop.ps1`

```powershell
pwsh -File "E:\Projects\Milo\ai-pc-operator\scripts\recovery\emergency-stop.ps1"
```

Or double-click the desktop shortcut "Milo Emergency Stop".

After stopping: open the Control UI at http://127.0.0.1:18789 to review task states, then cancel or
roll back affected tasks before restarting.

---

## System Restore points

### Create a restore point (before significant changes)

Open PowerShell **as Administrator**:

```powershell
Checkpoint-Computer -Description "Before Milo operator phase <X>" -RestorePointType "MODIFY_SETTINGS"
```

Or: Start → "Create a restore point" → System Properties → Create.

### List restore points

```powershell
Get-ComputerRestorePoint | Select-Object CreationTime, Description, SequenceNumber | Format-Table -AutoSize
```

### Restore from a restore point

```
Start → "Create a restore point" → System Restore → Choose a restore point → follow wizard.
```

Or from Safe Mode / Recovery Environment if Windows cannot boot normally.

### Verify restore point exists

Run after creation:

```powershell
Get-ComputerRestorePoint | Sort-Object CreationTime -Descending | Select-Object -First 3
```

Confirm the timestamp and description match what you just created.

---

## OpenClaw state backup

### Location

OpenClaw stores task state in SQLite at (default):

```
%USERPROFILE%\.openclaw\data\
```

### Manual backup

```powershell
$dest = "E:\Projects\Milo\ai-pc-operator\scripts\backup\snapshots\$(Get-Date -Format 'yyyyMMdd-HHmmss')"
New-Item -ItemType Directory -Force $dest
Copy-Item "$env:USERPROFILE\.openclaw\data\*" $dest -Recurse
```

### Restore from backup

1. Stop the Gateway: `openclaw stop`
2. Copy the backup snapshot back:
   ```powershell
   Copy-Item "E:\Projects\Milo\ai-pc-operator\scripts\backup\snapshots\<timestamp>\*" "$env:USERPROFILE\.openclaw\data\" -Recurse -Force
   ```
3. Restart: `openclaw start`
4. Verify: `openclaw tasks` — check that tasks show correct state.

---

## Gateway restart and task resume

If the Gateway crashes or is stopped mid-task:

1. `openclaw start` — the Gateway reads its durable SQLite ledger and resumes.
2. Tasks in `RUNNING` state at crash time become `QUEUED` — they will retry bounded failures or
   wait for user review if they need approval.
3. Check for any task stuck in `RUNNING` after 60 seconds: `openclaw tasks --status running`.
4. If a task is stuck, cancel and re-run: `openclaw task cancel <id>`.

---

## Operator repo backup

The `ai-pc-operator` repository itself should be pushed to a private remote (e.g., a private GitHub
repo) after each significant change:

```powershell
git -C "E:\Projects\Milo\ai-pc-operator" push
```

No secrets, browser profiles, task databases, or raw logs are committed (see `.gitignore`).

---

## Rollback a failed coding task

1. Identify the git worktree path from the task record in Control UI.
2. `git -C <worktree-path> log --oneline -5` — verify no unwanted commits.
3. If the draft PR was opened: close it on GitHub (`gh pr close <number>`).
4. Delete the worktree: `openclaw worktree remove <task-id>` or `git worktree remove <path> --force`.
5. The main repository branch is unchanged (the agent only worked in a worktree).

---

## Full disaster recovery (OS rebuild)

If the PC is rebuilt from scratch:

1. Restore from Windows backup / system image.
2. Reinstall: Node ≥24.15, Git, PowerShell 7, `npm install -g openclaw@latest`.
3. Clone `ai-pc-operator` repo.
4. Restore OpenClaw state from the latest snapshot backup.
5. Re-run `openclaw onboard --install-daemon`.
6. Re-authenticate Telegram, Tailscale, Codex, and Claude Code.
7. Verify emergency-stop shortcut and workspace policy.

---

## Contacts / escalation

- Owner: Dinesh (dinesh@kibuschool.com)
- This is a single-user system. There is no on-call rotation.
- If the operator causes an unrecoverable state, use Windows System Restore or the full backup above.

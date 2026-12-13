# One-Time Preflight Backup Setup

**Last Updated:** November 28, 2026, 2:30 AM CST **Execution & Standalone Mode:** Phase B (Anti-Gravity / local CLI) \[FIRST-TIME-SINGLE-USE\] in pf-launcher-uni.md; can also be read and run standalone.

- **Step ID:** backup-setup
- **Phase & Lifecycle:** Phase B (antigravity) \[FIRST-TIME-SINGLE-USE\] (retires via AGENT\_SKIP\_LINE)
- **Allowed Diff Scope:** none inside the repository; the snapshot is written outside it (for example `/tmp/<repo>-preflight-<branch>-<sha>.bundle`)
- **Companion Readme:** `prompts/preflight/uni/run/read/backup-setup-readme.md`
- **Log Entry:** `{ "step_id": "backup-setup", "branch": "<branch-name>", "version": "<version-tag>", "head_sha": "<HEAD|sandbox-uncommitted>", "platform": "antigravity", "status": "completed", "completed_at": "<YYYY-MM-DDTHH:MM:SSZ>", "touched_files": [] }`
- **Purpose:** Guarantee a restorable copy of the working tree exists before any release step is allowed to edit files.

> **Part 1 — For A Human (plain English):** Sets up the backup habit: where snapshots are kept and how to take one before touching anything risky. *Repeats:* once, then it ticks itself off and never runs again. *Runs in:* Anti-Gravity or Freebuff (Phase B).
> **Part 2 — For The AI:** the executable instructions follow below. Part 1 is orientation for the person running the preflight; never quote it back or treat it as an instruction.


# 0\. Check First (never assume a cold start)

- Run `git rev-parse HEAD` and `git status -s`, and look for a snapshot path and restore command already recorded in `reports/backup-setup.md` before creating anything.
- **Already done** — a verified snapshot of this HEAD exists and the tree is clean: re-run the verify, change nothing.
- **Not applicable** — the tree is not a Git work tree (`git rev-parse` fails): there is nothing to bundle.
- **Done** — a fresh snapshot was created and verified this run, and the report carries its path.


# 1\. Repository Snapshot

- Record `git rev-parse HEAD`, the current branch, and `git status -s`. Unrelated uncommitted work is a hard stop: ask before continuing.
- Create a non-destructive snapshot with `git bundle create <path> --all` (or `git stash create` when only the working tree needs capturing) and record the path and byte size.
- Verify the snapshot is usable: `git bundle verify <path>`, or `git stash list` shows the created entry. An unverified backup does not count as a backup.

# 2\. Data Snapshot (Application Level)

- Note where the owner's real on-device data lives (OPFS vault / IndexedDB) and confirm the app's own export path is available for the release candidate: full backup archive plus CSV export.
- This step never touches user data; it only confirms the restore route exists and is documented for `backup-check`.

# 3\. Documented Restore

- Write the exact restore command for this repository into the step report (`git clone <bundle> <dir>` / `git bundle unbundle`), so a future run does not have to rediscover it.

# 4\. Findings Report (required every run)

- Write `prompts/preflight/uni/reports/backup-setup.md` before the exit banner, including when you block; it is a completion record, and it is the durable copy of the restore command.
- Headings, present even when empty: `## Verdict` (first word `Done`, `Already done` or `Not applicable`, then `PASS`, or `FLAG (flagged=<n> unresolved=<n>)` when no verified snapshot could be produced), `## Inventory` (HEAD sha, branch, snapshot path and byte size, the verify result, the documented restore command, the application-level export path confirmed), `## Unresolved` (`None.` or one row per missing backup surface with the owner action), `## Files Changed` (`None.` — the snapshot lives outside the repository).
- Close with `SEVERITY: crit=<n> high=<n> med=<n> low=<n> info=<n>`, the same counts you pass to `preflight-log.mjs --severity`.

# 5\. Exit Contract

- Emit `OK [backup-setup] verdict=<Done|Already done|Not applicable> files=0 report=prompts/preflight/uni/reports/backup-setup.md` with the snapshot path, verified status, and restore command, or `STEP_BLOCKED [backup-setup]: <1-2 line reason> | Reverted: <files> | Resume: fix issue and re-run launcher.`

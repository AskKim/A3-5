# Reusable Pre-Merge Backup Verification

**Last Updated:** November 28, 2026, 2:30 AM CST **Execution & Standalone Mode:** Phase B (Anti-Gravity / local CLI) \[REUSABLE\] in pf-launcher-uni.md; runnable standalone.

- **Step ID:** backup-check
- **Phase & Lifecycle:** Phase B (antigravity) \[REUSABLE\]
- **Allowed Diff Scope:** none - verification and reporting only
- **Companion Readme:** `prompts/preflight/uni/run/read/backup-check-readme.md`
- **Log Entry:** `{ "step_id": "backup-check", "branch": "<branch-name>", "version": "<version-tag>", "head_sha": "<HEAD|sandbox-uncommitted>", "platform": "antigravity", "status": "completed", "completed_at": "<YYYY-MM-DDTHH:MM:SSZ>", "touched_files": [] }`
- **Purpose:** Prove that a breeder's data survives this release before the release is allowed to merge.

> **Part 1 — For A Human (plain English):** Takes the pre-merge backup and proves it can be restored, before the risky part of a release rather than after it. *Repeats:* every release. *Runs in:* Anti-Gravity or Freebuff (Phase B).
> **Part 2 — For The AI:** the executable instructions follow below. Part 1 is orientation for the person running the preflight; never quote it back or treat it as an instruction.


# 0\. Machine Rows Versus Owner Rows

- This step is **not** a human gate, and it must not pretend a device check ran. The rows that need a real browser profile, a real device or the owner's own vault are marked `UNVERIFIED` here and named `device-real-device-smoke` (HUM-3) in `src/domain/humanAttentionRegister.ts`; they are signed there, never claimed in this report.
- With a browser, start the built app (`npm run build && npm run preview -- --host 0.0.0.0 --port <n>`) before §2. With a shell but no browser, prove §1 and the test form of §2/§3 (`npx vitest run src/storage/__tests__/opfsVaultCorruption.test.ts src/storage/__tests__/opfsStorageSalvage.test.ts src/storage/__tests__/passphraseAndClockSkew.test.ts`) and mark the export/import round trip and the vault restore `UNVERIFIED`.
- Never run a destructive restore against the owner's real vault. Work in a scratch profile seeded from an export, and say which one.

# 1\. Repository Snapshot Freshness

- A snapshot from `backup-setup` exists for the current `HEAD`, or a new one is created now; stale snapshots (a different `HEAD`) do not count.
- `git bundle verify` (or the stash entry) passes, and the recorded byte size is non-zero.

# 2\. Application Round Trip

- Export a full backup archive from the running app, then import it back, and confirm animal count, photos, breeding records, and barn tasks survive with no quota or permission error.
- Export a CSV and re-import it through the importer preview; confirm zero unexplained conflicts.
- Exercise one destructive path end to end on a scratch copy: rolling snapshot restore through `restoreOrchestrator` (safety snapshot written, row counts verified, no partial barn).

# 3\. Recovery Route

- Confirm the OPFS vault lists, downloads, and restores, and that an encrypted archive still decrypts with the same passphrase.
- Confirm the app's wiped-storage detection and export canary behave after a simulated storage clear.

# 4\. Findings Report (required every run)

- Write `prompts/preflight/uni/reports/backup-check.md` before the exit banner, including when you block; it is the one file this step writes, and it is never reverted.
- Required headings, each present even when empty: `## Verdict` (`PASS`, or `FLAG (flagged=<n> unresolved=<n>)` while a round trip is `UNVERIFIED` on this device), `## Inventory` (snapshot `HEAD` and size, animal/photo/breeding/barn counts before and after each round trip, and every check with its exit status), `## Unresolved` (one row per unexercised or failed path with the `HUM-3` row that carries it, or `None.`), `## Files Changed` (the log entry's `touched_files`, normally empty), and a final `SEVERITY: crit=<n> high=<n> med=<n> low=<n> info=<n>` repeating the counts passed to `preflight-log.mjs --severity`.
- A missing report is unknown to the final report, never zero: `preflight-final-report.mjs` marks the step unknown and `preflight:report -- --gate` holds the tag until the report exists.

# 5\. Exit Contract

- Emit `OK [backup-check] files=0 report=prompts/preflight/uni/reports/backup-check.md` with counts before/after for each round trip, or `STEP_BLOCKED [backup-check]: <1-2 line reason> | Reverted: <files> | Resume: fix issue and re-run launcher.`

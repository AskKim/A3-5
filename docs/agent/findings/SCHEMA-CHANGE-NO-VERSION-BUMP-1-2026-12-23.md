SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# SCHEMA-CHANGE-NO-VERSION-BUMP-1 — a schema-guarded storage file changed with no schema version bump, and `main` went red after merge — 2026-12-23

**Last-Edited Timestamp:** 2026-12-23
**Job:** idle shape 16, "one cheap check that would have caught a defect found this week", applied to the red-`main` cause seen during the `CLOCK-SKEW-UNSEEN-OFFLINE-1` landing. Docs and one check only; no app source changed.
**Base:** fresh `origin/main` `48d2e5d54`.
**Status:** fixed on `main` by another chat before this job (`c7e8fb953`, merged as `2e1d6672b`). The new check reproduces the broken landing and passes on current `main`; nothing gates it yet.

## PART 1 — FOR HUMANS

**The defect.** A landing changed a storage file that the CI schema guard watches (`src/storage/webSqliteAdapter.ts`) and did not change the schema version in `src/storage/webSqliteSchema.ts`. No local gate or Merge Train step runs that rule, so the change merged to `main` and only the post-merge CI run went red. `main` stayed red for about 23 minutes.

**What happened, with ids.**

- Bad commit: `b9d9060d3` ("fix(storage): report refused Backup Copy instead of rolling success", 2026-12-23 10:26:55 UTC). It added `clearStorageFullKnown()` to the import list of `src/storage/webSqliteAdapter.ts` and called it inside `WebSqliteAdapter.persistToDiskLocked`, just after `publishCrossTabDbCommit(...)` in the success path.
- Merge on `main`: `d8c8cd3bc` at 2026-12-23 10:27:50 UTC.
- CI run: `51309531195`, job `schema-guard / check-migration` (job `158504810615`), step `Require Schema Version Bump When Storage Files Change`, conclusion failure.
- Exact failing output:
  ```
  Schema files changed without a version bump in src/storage/webSqliteSchema.ts:
    src/storage/webSqliteAdapter.ts
  ```
- Main was green again at 10:51:14 UTC, when `2e1d6672b` merged `c7e8fb953` (revert the adapter call) and `d15e4f5de` (re-pin the boot lock). The fix left the marker clear in `useOpfsVaultActions` / `localSaveNotice` and took the adapter out of the schema-guarded diff.

**The rule it broke.** `.github/workflows/ci.yml` job `schema-guard` calls `.github/workflows/reusable-schema-guard.yml` with:

- `schema-globs`: `src/storage/sqliteSchema.ts`, `src/storage/webSqliteSchema.ts`, `src/storage/webSqliteAdapter.ts`, `packages/engine/src/engine/storage/sqliteWasmStorageAdapter.ts`, `packages/engine/src/engine/storage/sqliteOpfsVfsAdapter.ts`;
- `version-file`: `src/storage/webSqliteSchema.ts` (holds `export const SQLITE_SCHEMA_VERSION = 19;` on line 17);
- default `version-pattern`: `(version|SCHEMA_VERSION|DB_VERSION)`.

The job fails when the diff base..HEAD touches at least one schema-glob file and the diff of the version file has no added or removed line matching the pattern.

**Why nothing caught it before merge.** No local gate runs this rule: `scripts/gates.json` has no schema entry, and `scripts/merge-train.ts` does not run it. Only CI runs `schema-guard`, after the merge has moved `main`.

**Same run, second red cause.** `modularLayerArchitecture.test.ts` also failed because the boot-entry lock for `src/App.tsx` was stale after `705b3d570`; fixed by `d15e4f5de`. That is a separate class and is not part of this defect id.

**The check.** `checks/schema-change-bump/schemaChangeBump.test.ts` runs headless in Node under its own Vitest config. It reads `schema-globs` and `version-file` from `.github/workflows/ci.yml` in the target repo, diffs a git range (default `HEAD~1..HEAD`, the same fallback the workflow uses), and applies the same glob matching and version-pattern test.

- **Command:** `npm run check:schema-change-bump` (optional `SCHEMA_CHECK_REPO=/path/to/copy`, `SCHEMA_CHECK_BASE`, `SCHEMA_CHECK_HEAD`).
- **Copy of main before the bad commit (`SCHEMA_CHECK_REPO=<copy at 729f4faf6>`), exit 0:**
  `SCHEMA-CHANGE-NO-VERSION-BUMP-1: range=HEAD~1..HEAD (24b17ce1c..729f4faf6); schemaFilesChanged=0; versionFile=src/storage/webSqliteSchema.ts; versionBumped=false; verdict=PASS`
- **Copy of the bad commit (`SCHEMA_CHECK_REPO=<copy at d8c8cd3bc>`), exit 1:**
  `SCHEMA-CHANGE-NO-VERSION-BUMP-1: range=HEAD~1..HEAD (729f4faf6..d8c8cd3bc); schemaFilesChanged=1 (src/storage/webSqliteAdapter.ts); versionFile=src/storage/webSqliteSchema.ts; versionBumped=false; verdict=FAIL`
- On current `main` the range holds no schema-guarded file change, so the check passes. It is **not gated yet**: to gate it, the owner must say to add it to `scripts/gates.json`, the Merge Train preflight or a pre-merge CI step. `scripts/gates.json` was not edited.

**The ledger line.** `docs/decisions/decisions.json` row `2026-12-23-schema-change-bump-check` and its line in `docs/decisions/INDEX.md`.

**Next job this revealed:** gate this check before merge with the owner's word, and add a matching local check for the boot-entry lock staleness (`BOOT-ENTRY-LOCK-STALE-1`) so a stale pin cannot land unseen either.

## PART 2 — FOR AI / DEVELOPERS

- **Defect id:** `SCHEMA-CHANGE-NO-VERSION-BUMP-1`.
- **Schema version file and symbol:** `src/storage/webSqliteSchema.ts:17` `SQLITE_SCHEMA_VERSION = 19`.
- **Code path changed in the bad commit:** `src/storage/webSqliteAdapter.ts`, `WebSqliteAdapter.persistToDiskLocked`: `clearStorageFullKnown()` added after `publishCrossTabDbCommit` in the success path, plus its import near line 123.
- **CI evidence:** run `51309531195`, job `schema-guard / check-migration` (job id `158504810615`).
- **Fix on main:** `c7e8fb953` (revert the adapter call) and `d15e4f5de` (re-pin `src/App.tsx`), merged in `2e1d6672b`.
- **Check files:** `checks/schema-change-bump/schemaChangeBump.test.ts`, `checks/schema-change-bump/vitest.config.ts`; script `package.json` `check:schema-change-bump`; listed in `scripts/README.md`. Not in `scripts/gates.json`, not in `docs/agent/known-red-tests.json`, and outside the root Vitest scan (`src/` and `scripts/` only).
- **No app source, banner, date guard, ceiling, cap, `scripts/gates.json`, known-red list, `AGENTS.md`, prompt or Pedigree change.**

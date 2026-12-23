SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# BOOT-ENTRY-LOCK-STALE-1 — an edit to `src/App.tsx` landed without re-pinning the boot-entry lock, and `main` went red on the first code landing — 2026-12-23

**Last-Edited Timestamp:** 2026-12-23
**Job:** idle shape 16 check job for the second failure in CI run `51309531195`, the red-`main` cause seen during the `CLOCK-SKEW-UNSEEN-OFFLINE-1` landing. Docs and one check only; no app source changed; nothing gated.
**Base:** fresh `origin/main` `37002ba8f`.
**Status:** fixed on `main` before this job (`d15e4f5de`, merged as `2e1d6672b`). The new check passes on clean `main` and fails on the bad state at `d8c8cd3bc`; nothing gates it yet.

## PART 1 — FOR HUMANS

**What the lock is.** `BOOT_ENTRY_LOCK_CHECKSUMS` in `src/domain/bootEntryLocks.ts` holds a SHA-256 checksum for each of the three files that start the app: `src/main.tsx`, `src/App.tsx` and `index.html`. An edit to one of these files changes its checksum, so the pin must be re-pinned in the same landing.

**Where it is written and checked.**

- **Written:** the map `BOOT_ENTRY_LOCK_CHECKSUMS` in `src/domain/bootEntryLocks.ts` (map starts at line 17; the `src/App.tsx` entry is line 42 on current `main`). `npm run relock:boot -- --write` (`scripts/relock-boot.ts`) rewrites the map and the copy in `EXTRACTION_INVENTORY.md` §0.2; `npm run relock:boot` without `--write` is read-only and exits 1 when a file or the inventory line is stale.
- **Checked:** `src/domain/__tests__/modularLayerArchitecture.test.ts`, in `describe('Modularity baseline: Boot-Entry Lock, Inventory Coverage & Shared Primitive Boundaries')`, test `'enforces immutable boot-entry SHA-256 lock checksums for src/main.tsx, src/App.tsx, and index.html'` (lines 192–205). It reads `BOOT_ENTRY_LOCK_CHECKSUMS`, hashes each file with `crypto.createHash('sha256')`, and expects each actual hash to equal the registered one.

**What happened, with ids.**

- Bad commit: `705b3d570` ("fix(backup): hold app update while a backup write is in flight", 2026-12-23 08:13:06 UTC). It changed `src/App.tsx` (8 lines changed) and did not re-pin the lock.
- Merge on `main`: `6322e483c` at 2026-12-23 08:14:05 UTC.
- `src/App.tsx` hashed `7b6cbce3f023b14d…` before `705b3d570` and `fd2db0ec9f5336f4…` after it. Both the lock map and `EXTRACTION_INVENTORY.md` §0.2 kept `7b6cbce3f023b14d…` until `d15e4f5de` landed. No merge between `705b3d570` and `d8c8cd3bc` changed `src/App.tsx` or `src/domain/bootEntryLocks.ts`.
- Main stayed green in CI on the landings after `705b3d570` because those merges were docs-only and skipped the heavy test job. The first code landing, `d8c8cd3bc` at 10:27:50 UTC, ran the suite and caught it.

**What CI run `51309531195` said.** In job `Test, Typecheck & Build` (job `158505037826`), step `Verify no unit test fails that is not on the known-red list`, it failed with:

```
[verify:test-baseline] FAIL — 1 failing test(s) are not on docs/agent/known-red-tests.json:
  x src/domain/__tests__/modularLayerArchitecture.test.ts > Modularity baseline: Boot-Entry Lock, Inventory Coverage & Shared Primitive Boundaries enforces immutable boot-entry SHA-256 lock checksums for src/main.tsx, src/App.tsx, and index.html
  A new red test blocks the merge. Fix it, or have the owner add it with a real reason.
```

The test's own message was `Boot-locked file src/App.tsx was modified unexpectedly: expected '7b6cbce3f023…' to be 'fd2db0ec9f53…'`. The same run failed `schema-guard / check-migration` for the missing schema version bump (`SCHEMA-CHANGE-NO-VERSION-BUMP-1`), recorded on its own page.

**How a stale lock made main red.** CI runs the unit suite on `main` after the merge. The failing test is not a gate that the Merge Train runs before merging, so the landing went through. Then the Merge Train held every queued landing while main CI was red, until `2e1d6672b` merged `d15e4f5de` ("chore(boot-lock): re-pin App.tsx for 705b3d570", 10:45:13 UTC) at 10:51:14 UTC. That commit changed only the `src/App.tsx` pin in `BOOT_ENTRY_LOCK_CHECKSUMS`. Main was red about 23 minutes. On current `main`, `npm run relock:boot` passes with 3 locked files and `EXTRACTION_INVENTORY.md` §0.2 also holds `fd2db0ec9f53…`.

**The check.** `checks/boot-entry-lock/bootEntryLock.test.ts` runs headless in Node under its own Vitest config. It reads the `BOOT_ENTRY_LOCK_CHECKSUMS` entries from `src/domain/bootEntryLocks.ts` in the target repo, hashes `src/main.tsx`, `src/App.tsx` and `index.html` there, and compares each hash with its pin — the same rule as the failing test.

- **Command:** `npm run check:boot-entry-lock` (optional `BOOT_LOCK_CHECK_REPO=/path/to/copy` to check another tree).
- **Bad state, copy at `d8c8cd3bc` (`BOOT_LOCK_CHECK_REPO=<copy>`), exit 1:**
  `BOOT-ENTRY-LOCK-STALE-1: lockedFiles=3; stale=1 (src/App.tsx expected 7b6cbce3f023 received fd2db0ec9f53); verdict=FAIL`
- **Clean main, copy at `37002ba8f` (`BOOT_LOCK_CHECK_REPO=<copy>`), exit 0:**
  `BOOT-ENTRY-LOCK-STALE-1: lockedFiles=3; stale=0; verdict=PASS`
- On current `main` the check passes the same way. It is **not gated yet**. Proposed gate edit, left to the owner: add `check:boot-entry-lock` and `check:schema-change-bump` to the Merge Train pre-merge chain (or as entries in `scripts/gates.json`), since both are fast, need no network, and pass on clean `main`. Nothing was edited in `scripts/gates.json`, the Merge Train or `.github` workflows.

**The ledger line.** `docs/decisions/decisions.json` row `2026-12-23-boot-entry-lock-check` and its line in `docs/decisions/INDEX.md`.

**Next job this revealed:** run both local checks before merge (boot-entry lock and schema version bump), and decide whether the boot-lock suite test should also require the `EXTRACTION_INVENTORY.md` §0.2 hash lines, which `relock:boot` checks but the test does not.

## PART 2 — FOR AI / DEVELOPERS

- **Defect id:** `BOOT-ENTRY-LOCK-STALE-1`.
- **Lock written at:** `src/domain/bootEntryLocks.ts:17` `BOOT_ENTRY_LOCK_CHECKSUMS` (`'src/App.tsx'` entry at line 42 on current `main`); `scripts/relock-boot.ts` writes it and `EXTRACTION_INVENTORY.md` §0.2 with `--write`.
- **Lock checked at:** `src/domain/__tests__/modularLayerArchitecture.test.ts:192-205`, test `'enforces immutable boot-entry SHA-256 lock checksums for src/main.tsx, src/App.tsx, and index.html'`.
- **Bad commit and merge:** `705b3d570` changed `src/App.tsx` with no re-pin; merged as `6322e483c`.
- **CI evidence:** run `51309531195`, job `Test, Typecheck & Build` (job id `158505037826`), step `Verify no unit test fails that is not on the known-red list`.
- **Fix on main:** `d15e4f5de`, merged in `2e1d6672b`.
- **Check files:** `checks/boot-entry-lock/bootEntryLock.test.ts`, `checks/boot-entry-lock/vitest.config.ts`; script `package.json` `check:boot-entry-lock`; listed in `scripts/README.md`. Not in `scripts/gates.json`, not in `docs/agent/known-red-tests.json`, and outside the root Vitest scan (`src/` and `scripts/` only).
- **No app source, gate, Merge Train, `.github` workflow, ceiling, cap, `scripts/gates.json`, known-red list, `AGENTS.md`, prompt or Pedigree change.**

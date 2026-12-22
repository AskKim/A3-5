SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Merge integrity on `3ac09e861237` — 2026-12-22

**Last-Edited Timestamp:** 2026-12-22

## PART 1 — FOR HUMANS

**Job:** close the last red gate, `npm run verify:merge-integrity`, on fresh `origin/main` `15e180e2cef49cb64078753ca3e973f8f6fe1139`.

**Result:** the gate named merge `3ac09e861237` and 11 paths, not 12. All 11 are older duplicate copies from branch `d17d9ce43` (`HALF-WRITE-NOTICE-1`) made on old base `7053daabc`. Main had already landed `HALF-WRITE-NOTICE-1` in `06ceb4c5d` and later rewrote these files again. Merge `3ac09e861237` kept main's whole tree, so all 11 files remain on main at the same paths with main's newer content. One `allowedDrops` entry now records those 11 paths with the superseding commits. `npm run verify:merge-integrity` exits 0 with that entry.

**Google Calendar note:** the gate does not name the old Google Calendar client path. V4 B6 `633e056c0` moved the client to `packages/engine/src/features/google-calendar/` and `src/app/pedigreeCalendarClient.ts`; that deliberate removal is separate from this gate finding.

## PART 2 — FOR AI / DEVELOPERS

**Merge:** `3ac09e861237ef8ddab5ec7646a4f1d523a228d1` — `Merge remote-tracking branch 'origin/main' into freebuff/140bfbc879618f690bd358f7`
**Parents:** `d17d9ce435083bd46aabb24f0c1f047cf58cb22c` (branch, parent `7053daabc417e6adac58c5b8ca5b470c571c7b2b`) and `aeaa87986fdab41cea08046b96da3996fe19c462` (main).
**Tree fact:** merge tree `381c0bc510cee42275a01d57db530b896101dce4` equals main parent `aeaa87986` tree, not branch tree `fa49c709a349d92ebf66f549fb1e42d533934b73`.
**Gate finding before the fix:** `merge 3ac09e861237 replaced its whole tree with its second parent’s, discarding 11 file(s) the other side had changed` with restore hint `git checkout d17d9ce435083bd46aabb24f0c1f047cf58cb22c -- <paths>`.

For every path below, the main-side blob at `aeaa87986`, the blob merge `3ac09e861237` left, and the blob on current main are the same. The gate's complaint is the branch side (`d17d9ce43`): its duplicate older copies were dropped. Category 3 applies: the branch copy was superseded and main's newer content is right, so merge `3ac09e861237` should be allowed for these paths. All 11 live at the same paths now; no restore is needed.

| Path | Main at `aeaa87986` = merge = current main | Evidence that superseded the branch copy |
| --- | --- | --- |
| `src/components/AsyncErrorToastHost.tsx` | `ab51c608d` | `0f02ded32` rewrote `sm:min-h-8.5` to `sm:min-h-[34px]`. |
| `src/components/CrashErrorBoundary.tsx` | `0478cad6c` | `8782654f0` and `626450cb2` (CRASH-REPORT-1), `c069158a0` (B2 imports), `0f02ded32` (class/notice trim), and `6c9d7d365` (TERMS-SEVEN-1 wording) rewrote the file. |
| `src/components/DevelopmentErrorBoundary.tsx` | `c8f6c5653` | `c069158a0` moved imports to `@utils`; `0f02ded32` and `91d9c7ee8` rewrote the min-height classes. |
| `src/components/ShellModals.tsx` | `d39ba0c49` | `c069158a0` moved imports to `@utils`; `91d9c7ee8` rewrote the picker button classes. |
| `src/components/StorageWarningBanner.tsx` | `4a8ea03eb` | `7f812cde3` (B3) moved the import to `@engine/storage/storageWatch`. |
| `src/components/__tests__/backupExportSurfaces.render.test.tsx` | `7dc0d9279` | `c069158a0` and `7f812cde3` moved imports; `6c9d7d365` changed the button label to `Download Database`. |
| `src/domain/README.md` | `9f3f8d09f` | `6c9d7d365` changed the row to `Breeding Certificate`. |
| `src/hooks/__tests__/animalsCrud.test.ts` | `6df59eec6` | `6c9d7d365` changed the toast wording to `Restore to Active`. |
| `src/hooks/workspaceStore/useAnimalsCrud.ts` | `4bff8d93f` | `6c9d7d365` changed the wording to `Restore to Active` and `Backup Copy`. |
| `src/hooks/workspaceStore/useBackupFileTransfers.ts` | `41fbf676b` | `6c9d7d365` changed the safety-copy label to `Backup Copy before SQLite import`. |
| `src/hooks/workspaceStore/useWorkspaceShellEffects.ts` | `53044df94` | `0f02ded32` trimmed the comment; the `did not finish.` logic is unchanged. |

**Fix:** added one `allowedDrops` entry for merge `3ac09e861237ef8ddab5ec7646a4f1d523a228d1` in `scripts/merge-integrity.json` with those 11 paths and the superseding commit evidence.

**Checks:** `npm run verify:merge-integrity` exited 0 after the entry; `npm run check:doc-claims`, `npm run verify:gates`, and `npx tsc --noEmit` exited 0; no code or test files changed, so `npm test` was not needed.

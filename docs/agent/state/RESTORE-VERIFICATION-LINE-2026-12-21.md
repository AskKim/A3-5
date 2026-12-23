SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# RESTORE-VERIFICATION-LINE — the restore check result must paint — 2026-12-21

**Last-Edited Timestamp:** 2026-12-21

**Job:** the restore verification line never reaches the screen. After a failed restore of the
rolling snapshot, the keeper sees `Could not restore rolling snapshot. Nothing was saved; try
again.` and never sees what the restore check found.

**Branch:** `freebuff/7bfe398231596693a90e7d1b`.

## PART 1 — FOR HUMANS

**The defect.** When a restore fails its read-back check, `restoreOrchestrator` sets the check-result
sentence (`Restore verification failed (expected …). Your previous workspace was put back. Try
again.`) on the temporary status line and then throws. In the same tick the catch calls
`reportPersistenceFailure`, which cleared that status line and set the generic failure banner. React
batched both updates, so the check-result line was never painted. The keeper saw only the failure
notice. This was already noted in `docs/agent/state/ERROR-WORDS-ROUND2-2026-12-21.md` as the reason
screen 09 did not show the changed sentence.

**The fix and the choice.** I chose **both lines readable**: the existing failure sentence stays in
the alert banner, and the restore check result stays in the status banner below it with its own
**Dismiss** button. I chose this over replacing the failure sentence because the alert names the
failed action (`restore rolling snapshot`), while the status line carries the exact check result
(expected count, photos, found detail, and that the previous workspace was put back). The keeper
needs both. The failure wording is unchanged.

**Red-first test.** `src/hooks/__tests__/restoreVerificationNotice.render.test.tsx` — test name
`a failed restore verification line > paints with the failure sentence and clears on dismissal`.
It boots the real workspace store on the in-memory adapter, renders the same error and status
banners as `src/App.tsx`, restores a rolling snapshot whose committed rows do not match, and then
presses the status banner's own **Dismiss save notice** button.
- Before the fix it failed for the right reason at `screen.getByRole('status')`: the DOM held only
  the `role="alert"` generic failure banner, so the verification line never painted.
- After the fix it passes: the alert keeps `Could not restore rolling snapshot. Nothing was saved;
  try again.`, the status banner shows the verification sentence, and **Dismiss save notice**
  removes the status line while the failure sentence stays.

**Browser proof.** Dev preview build at base `/A3-5/` (`GITHUB_REPOSITORY=AskKim/A3-5
DEV_PAGES_REPO=AskKim/A3-5 npx vite build --base /A3-5/`), entry chunk
`assets/index-DhBoaxiD.js`. The browser tab loaded that entry chunk from the preview host at
390x844 with the Rabbit sample herd (293 animals). A browser-only post-write fault wrote the
previous (one-animal-short) OPFS database image over `/db/pedigree_master.sqlite` and raised the
persisted write epoch on the restore save, then the rolling snapshot row's **Restore → Confirm
Restore** was pressed. The screen showed both banners together:
- alert: `Could not restore rolling snapshot. Nothing was saved; try again.`
- status: `Restore verification failed (expected 293 animals / 1 photos, found the committed records
  do not match the file checksum). Your previous workspace was put back. Try again.`

Screenshot: `docs/agent/state/restore-verification-line-390.webp` (390x844, scrolled to the top so
both banners are in the picture). The page had no sideways scroll (`scrollWidth` equal to
`clientWidth`). The line is not desktop-only, so 1280x900 was not needed.

**Keeper boot bytes (base `/`, keeper direction, measured from `dist/assets` with
`readBootClosure`, cap 1,242,112 B = 1213 KiB, ceiling unchanged).**
- Before this change on this chat's tree: **1,241,909 B** (203 B headroom), entry
  `index-UhsgD0cl.js`.
- After this change: **1,241,898 B** (214 B headroom), entry `index-DJFSZ63q.js` — **11 B less**,
  same 23 boot chunks. The refactor of the repeated verification sentence paid for the new guard in
  `reportPersistenceFailure`, so no separate trim was needed and no ceiling, budget, chunk list or
  gate moved. The brief quoted 1,241,278 B / 834 B headroom; this tree carried newer commits and
  measured 1,241,909 B before the fix.
- After merging `origin/main` `bf95750d8` into the branch: **1,242,008 B** (104 B headroom), entry
  `index-J2pd-mWz.js`, 23 boot chunks, cap 1,242,112 B unchanged. The merge brought other people's
  boot-resident bytes; this change still contributes 11 B less than the same tree without it.
- After rebasing on current `origin/main` `da7eb6ae8`: **1,242,089 B** (23 B headroom), entry
  `index-B94o3vEE.js`, 23 boot chunks, cap 1,242,112 B unchanged.

**Not touched:** `prompts/master_system_prompt.md`, the scorecard, deploy files, budget ceilings,
the keep-off list, and `AskKim/Pedigree`.

**Landing.** Through the Merge Train as merge `3f21c4ce2` (branch commit `a13bf9a6c`, queue
`queue-1797873003174-a13bf9a`, base `da7eb6ae8`). Post-merge keeper boot bytes (base `/`, keeper
direction, `readBootClosure`, entry `index-l0j_-De-.js`, 23 boot chunks) are **1,242,089 B** (23 B
headroom under the unchanged 1,242,112 B ceiling). Two red tests on this tip are not from this
change and were left alone: `src/components/__tests__/animalEditorModal.render.test.tsx`
(`AnimalEditorModal weight unit > puts the caret on Weight and announces its refusal once with a
linked message`) and `src/domain/__tests__/openTaskRule.test.ts` (`one definition, not two > leaves
the open-chore filter in the owner and nowhere else`).

## PART 2 — FOR AI / DEVELOPERS

- **Root cause.** `src/hooks/workspaceStore/restoreOrchestrator.ts` called `deps.notify(verification)`
  inside the `try`, then threw; the `catch` called `deps.reportPersistenceFailure(plan.action, err)`
  in the same synchronous continuation. `reportPersistenceFailure` in `src/hooks/useWorkspaceStore.ts`
  ran `setStatusMessage(null)` before setting `errorMessage`, so React committed only the cleared
  status and the alert.
- **Fix.** `restoreOrchestrator.ts` builds the verification sentence once as `verification`
  (`Restore verification failed (expected … animals / … photos, found …).`) and appends the
  with-safety or plain suffix, keeping both variants' words identical. `useWorkspaceStore.ts`
  `reportPersistenceFailure` now clears `statusMessage` only when the error message does not match
  `/^Restore.*verification failed/`; the restore verification errors from both row-count and
  checksum checks match, so the check-result line stays beside the failure banner. Every other
  persistence failure clears the status line as before. The verification line still auto-clears
  after the existing 5 s status timer or when the keeper presses its **Dismiss** button.
- **Tests.** New `src/hooks/__tests__/restoreVerificationNotice.render.test.tsx`. Focused run:
  `npx vitest run src/hooks/__tests__/restoreVerificationNotice.render.test.tsx
  src/hooks/__tests__/restoreOrchestrator.test.ts src/hooks/__tests__/rollingBackupActions.test.ts`
  — 3 files / 22 tests pass.
- **Build and checks.** `npx tsc --noEmit` PASS; `npm run build` PASS (keeper); `npm run
  verify:chunks` PASS; `npm run verify:gates` PASS after regeneration; `npm run
  verify:bundle-budget` PASS in both directions.
- **Browser fault injection.** In the tab, `IDBObjectStore.prototype.put` was wrapped for the
  `pedigree_write_epoch` write so the persisted epoch was raised and the previous 528,384 B OPFS
  `db/pedigree_master.sqlite` image was written back over the restored image; the post-write read
  then synced that older image (same animal count, different values) and checksum verification
  failed, rolling back the safety snapshot. No source seam or build change was used for the fault.
- **Docs.** This page; index rows in `docs/README.md` and `docs/agent/README.md`; a line in
  `docs/agent/LIVE_DOCS.txt`; `bo` wire entry with base and direction for the size numbers.

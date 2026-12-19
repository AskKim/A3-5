SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State page — findings that need a home, 2026-12-18

**Last-Edited Timestamp:** 2026-12-18

## PART 1 — FOR HUMANS

Casey's sweep named five NEEDS findings files that no plan row, state page, decision row,
owner-register row or tag blocker carried. Each file was read on fresh `origin/main` `b1c17aa1c`;
the check covered `docs/plans/`, `docs/agent/state/`, `docs/decisions/decisions.json`,
`src/domain/humanAttentionRegister.ts`, the V3 tag bar, wire/`LANDED`, code and tests. No findings
file, owner-register row, decision row or workflow file was changed. The landing did change one
generated source file: `src/app/adminPlanRunSummary.ts:98` moved `openSteps` from 10 to 13 when
the commit hook regenerated it.

| Findings file | Verdict | Where it lives now / what is needed |
| --- | --- | --- |
| [`WEBKIT_SELECT_AND_VIEWPORT_2026-12-16.md`](https://github.com/AskKim/buffy/blob/main/agent/archive/findings/WEBKIT_SELECT_AND_VIEWPORT_2026-12-16.md) | **HOME** | Rulings are recorded in §4 and the readiness pointer. One new row in [`workorder-after-tag-tidy.yaml`](../../plans/workorder-after-tag-tidy.yaml) carries the two post-tag real-device rechecks (real Safari/iPhone selects; focused field with keyboard open on Android Chrome/iPhone Safari). |
| [`APP_UPDATE_DURING_SAVE_2026-12-17.md`](https://github.com/AskKim/buffy/blob/main/agent/archive/findings/APP_UPDATE_DURING_SAVE_2026-12-17.md) | **CARRIED** | Fixed after the finding as `UPDATE-RELOAD-MID-WRITE-1` in `b6e4f36cf`; automatic updates wait for pending database writes and open dialogs, with tests and a job 39 re-run recorded in the wire. |
| [`ORPHAN_DOCS_AND_RETIRED_WAKE_CARDS_FRESH_EYES_2026-12-17.md`](https://github.com/AskKim/buffy/blob/main/agent/archive/findings/ORPHAN_DOCS_AND_RETIRED_WAKE_CARDS_FRESH_EYES_2026-12-17.md) | **APPROVED AND FIXED** | Three breaks fixed in `6c1315373`. Bea approved correcting the stale `02:17 every six hours` cleanup-time comment, and commit `17a68d333` (merge `797696415`) fixed the two workflow headers and the orphan state page line. The original question is kept below as history. |
| [`PHOTO_NON_IMAGE_AND_HUGE_2026-12-17.md`](https://github.com/AskKim/buffy/blob/main/agent/archive/findings/PHOTO_NON_IMAGE_AND_HUGE_2026-12-17.md) | **HOME** | Done condition met; `PHOTO-GALLERY-DIM-1` is still open. One new row in [`workorder-after-tag-tidy.yaml`](../../plans/workorder-after-tag-tidy.yaml) carries the record-gallery pixel-limit message fix after the tag. |
| [`ADMIN_QUICK_ADD_1_WALK_2026-12-18.md`](https://github.com/AskKim/buffy/blob/main/agent/archive/findings/ADMIN_QUICK_ADD_1_WALK_2026-12-18.md) | **HOME** | Both defects fixed in `68a48a74c` and the walk passes 5/5. One new row in [`workorder-after-tag-tidy.yaml`](../../plans/workorder-after-tag-tidy.yaml) carries the remaining nits `QADD-NIT-1` (internal-sounding reset-toast wording) and `QADD-NIT-2` (open-panel header height 475 vs 463 px at 390). |

### DECISION — approved and fixed (history)

**Status — approved and fixed.** Bea approved the cleanup-time comment correction, and commit
`17a68d333` (merge `797696415`) corrected `.github/workflows/orphan-docs-retired-cards.yml:13`,
`.github/workflows/weekly-doc-sweep.yml:13` and
`docs/agent/state/orphan-docs-retired-cards-2026-12-17.md:19`. The question and wording below are
kept as history; no new plan or owner-register row was needed.

- **Orphan workflow cleanup-time comment.** Question: “Kim or Bea, may I correct the stale
  `02:17 every six hours` cleanup comment in
  `.github/workflows/orphan-docs-retired-cards.yml:13` and
  `.github/workflows/weekly-doc-sweep.yml:13` (and the matching line 19 of
  `docs/agent/state/orphan-docs-retired-cards-2026-12-17.md`) to `minute 17 every six hours
  (00:17, 06:17, 12:17, 18:17 UTC)`? No workflow behaviour changes.”
- **Plan row wording if approved:**
  `- [TODO] .github/workflows/orphan-docs-retired-cards.yml, .github/workflows/weekly-doc-sweep.yml, docs/agent/state/orphan-docs-retired-cards-2026-12-17.md | Fix the stale 02:17 every six hours cleanup comment to minute 17 every six hours (00:17, 06:17, 12:17, 18:17 UTC) after Kim or Bea approves the workflow comment edit; no workflow behaviour change.`
- **Owner-register row wording if it goes there instead:** `id:
  decision-orphan-workflow-cleanup-comment`; `title: 'Approve correcting the stale cleanup-time
  comment'`; `summary: 'The orphan workflow header, the weekly doc sweep header and the orphan
  state page say cleanup-failed-branches.yml runs at 02:17 every six hours; its cron is
  17 */6 * * * (00:17, 06:17, 12:17, 18:17 UTC).'`; `action: 'Say yes to correct those three
  comments or leave them as they are.'`; `doneWhen: 'The stale comment is corrected after
  approval, or the owner says leave it.'`; `tier: 'soft'`.

### HOME rows added now

The three rows below were added to [`workorder-after-tag-tidy.yaml`](../../plans/workorder-after-tag-tidy.yaml)
in this commit; each waits for the V3 tag.

- `- [TODO] PHASE B — WebKit real-device recheck (WEBKIT_SELECT_AND_VIEWPORT_2026-12-16) | After the V3 tag, recheck the two items Bea's 2026-12-16 17:02 ruling left on real devices. First, the pale native selects and faint values on real Safari on macOS or an iPhone. Second, the focused field stays visible when the keyboard opens on Android Chrome and iPhone Safari. Both rulings are Option 1 — keep selects as a WebKit 27.2 desktop rendering limit and keep interactive-widget=resizes-content with index.html and its boot lock untouched. No code is changed now; if a real-device recheck shows a problem, record it and bring the new wording or fix to Bea. This row closes no phone, Safari or Firefox row on TAG_READINESS_2026-12-14.md.`
- `- [TODO] PHASE B — record photo gallery pixel-limit message (PHOTO-GALLERY-DIM-1) | In src/components/AnimalPhotoGallery.tsx the per-file catch keeps only the file name in failedNames, so a 20,000 × 300 PNG shows Could not decode 1 file(s) ... Try exporting HEIC/RAW images as JPG or PNG instead of the Add Rabbit dialog's Image "..." (20000x300 px) exceeds the safe pixel resolution limit (16,384px / 100 MP). Keep the record and photo storage behaviour unchanged; show the optimizer's specific reason in the gallery alert, keep the generic decode hint only for real decode failures, add a red-first test for the huge-dimension PNG gallery message plus the renamed text/PDF cases, and re-check at 390 × 844 and 1280 × 900. This is wording and feedback only; the record, photos and database already stay intact.`
- `- [TODO] PHASE B — Admin Quick Add open nits (QADD-NIT-1, QADD-NIT-2) | Leave these nits after the tag. First, QADD-NIT-1 — the Add/Clear reset toast Local database connection reset (N animals & P photos intact). still uses internal-sounding wording after the 1 animal singular fix; a plain keeper sentence needs Bea's read on the words before any change. Second, QADD-NIT-2 — at 390 × 844 the open Admin Quick Add panel makes the Add Rabbit Record modal header 475 px tall (panel 330 px, was 463 px before the 68a48a74c header fix), pushing the form below the fold with no overflow; if a smaller header is tried, keep the three-column header row and close at the right edge at 390 and 1280 and re-run verify:chunks and verify:bundle-budget.`

## PART 2 — FOR AI / DEVELOPERS

**Basis.** Fresh `origin/main` `b1c17aa1c` on 2026-12-18. Read the five findings files, the
relevant plans, state pages, `docs/decisions/decisions.json`,
`src/domain/humanAttentionRegister.ts`, `docs/agent/V3_TAG.md`, `docs/agent/TAG_READINESS_2026-12-14.md`,
wire files and `docs/LANDED.md`, plus the named code and tests. `rg` over `docs/plans/*.yaml`,
`docs/decisions/decisions.json` and `humanAttentionRegister.ts` found no row for the WebKit
rechecks, `PHOTO-GALLERY-DIM-1`, `QADD-NIT-1`/`QADD-NIT-2` or the orphan cleanup-time comment.

### 1. `WEBKIT_SELECT_AND_VIEWPORT_2026-12-16.md` — HOME

- Rulings: [`WEBKIT_SELECT_AND_VIEWPORT_2026-12-16.md`](https://github.com/AskKim/buffy/blob/main/agent/archive/findings/WEBKIT_SELECT_AND_VIEWPORT_2026-12-16.md):242
  records Bea's 2026-12-16 17:02 CST Option 1 ruling for both selects and the viewport key;
  `:266-274` names what was left to recheck on a real device after the tag; `:387` records the two
  wording fixes landed. The readiness pointer is at
  [`TAG_READINESS_2026-12-14.md`](../TAG_READINESS_2026-12-14.md):380, resting on the phone/Safari
  coverage line at `:378-379`.
- The desktop walk state page
  [`browser-engines-firefox-webkit-2026-12-16.md`](./browser-engines-firefox-webkit-2026-12-16.md):16-19
  says it is not a phone result and does not close any phone row; `:180-186` records the WebKit
  console message and pale native selects. It has no recheck row.
- No `decisions.json` row, no owner-register row for these two rechecks (the closest rows are the
  browser-floor gap at `humanAttentionRegister.ts:296-310` and the iPhone 15 device proof at
  `:1097-1104`, both different), and no plan row on fresh main.
- **Home:** first `[TODO] PHASE B — WebKit real-device recheck` row added to
  [`workorder-after-tag-tidy.yaml`](../../plans/workorder-after-tag-tidy.yaml) (waits for the V3
  tag; closes no tag row).

### 2. `APP_UPDATE_DURING_SAVE_2026-12-17.md` — CARRIED

- The finding itself
  [`APP_UPDATE_DURING_SAVE_2026-12-17.md`](https://github.com/AskKim/buffy/blob/main/agent/archive/findings/APP_UPDATE_DURING_SAVE_2026-12-17.md):12
  records the done condition NOT met on `3c91f9423`; `:32` names the missing automatic-path write
  and dialog guard; `:40,45,49` record `doneConditionMet: false` and no defect id.
- A fix landed the same day: `b6e4f36cf` (2026-12-17T11:26:40Z) `Fix automatic PWA update during
  saves and dialogs`, changing `src/storage/pwaUpdateManager.ts`, `src/storage/databaseChange.ts`,
  `src/storage/databaseStore.ts`, `src/sw.ts` and the tests. The defect id is
  `UPDATE-RELOAD-MID-WRITE-1`.
- Current code in `src/storage/pwaUpdateManager.ts`: `isAutoUpdateIdle()` requires no pending
  database write, no blocking dialog and no active form editor; `applyPwaUpdateNow({ requireIdle: true })`
  is the automatic call; `ensureIdleWatchers()` subscribes to database write state; the
  `controllerchange` listener defers a reload until idle; and `applyPwaUpdateNow` re-checks idle
  before swapping. `databaseChange.ts:30-77` exposes `isDatabaseWritePending` and
  `beginDatabaseWrite`; `databaseStore.ts` wraps writes in it.
- Tests: `src/storage/__tests__/pwaUpdateAutoApply.test.ts:150-213` is the
  `UPDATE-RELOAD-MID-WRITE-1` suite (pending write, open dialog, manual Apply at once). Focused
  test passed in this job.
- The fixed-build proof is in the wire: `docs/agent/team/wire/chats.md:1100` (fresh `origin/main` `be33c34c0`) records job 39's
  five-scenario harness re-run on the fixed production keeper build: the 3,000 ms slowed
  workspace-name close ended +3,028 ms and `controllerchange` +3,100 ms, save survived; the slowed
  Add Rabbit close ended +3,077 ms and `controllerchange` +3,247 ms, 294 animals and the rabbit
  survived; 9/9 checks and `doneConditionMet true`. No plan, decision or register row needed.

### 3. `ORPHAN_DOCS_AND_RETIRED_WAKE_CARDS_FRESH_EYES_2026-12-17.md` — APPROVED AND FIXED

- Three breaks in the orphan rule page were fixed in `6c1315373`; the findings page records that
  at `:24-38`. The original open pointer is at `:40-46`, and the findings page records Bea's
  approval and the fix at `:48-54`; the old note is repeated at `:126-130` (the ref moved from
  `:122` when the fix-status block was added). Bea approved the cleanup-comment correction, and
  commit `17a68d333` (merge `797696415`) corrected the orphan workflow header
  `.github/workflows/orphan-docs-retired-cards.yml:13`, the weekly doc sweep header
  `.github/workflows/weekly-doc-sweep.yml:13` and state page
  [`orphan-docs-retired-cards-2026-12-17.md`](./orphan-docs-retired-cards-2026-12-17.md):19 to
  minute 17 every six hours (00:17, 06:17, 12:17, 18:17 UTC). The actual cron at
  `.github/workflows/cleanup-failed-branches.yml:31` is `"17 */6 * * *"` (00:17, 06:17, 12:17
  and 18:17 UTC).
- No `decisions.json` row, owner-register row or plan row carries this comment correction; Bea
  approved it and `17a68d333` (merge `797696415`) fixed it directly, so no open decision remains.
  The question and plan/register row wording in PART 1 are kept as history. No workflow, state
  page or findings file was edited in the original triage commit; the comment fix landed in
  `17a68d333`.

### 4. `PHOTO_NON_IMAGE_AND_HUGE_2026-12-17.md` — HOME

- The done condition is met; `PHOTO-GALLERY-DIM-1` is recorded as a minor wording/feedback defect
  at [`PHOTO_NON_IMAGE_AND_HUGE_2026-12-17.md`](https://github.com/AskKim/buffy/blob/main/agent/archive/findings/PHOTO_NON_IMAGE_AND_HUGE_2026-12-17.md):18,
  `:50` and `:57`, with the code path at `:68`. The record, photos and database stay intact.
- Current code still has the cause: `src/components/AnimalPhotoGallery.tsx:356` declares
  `failedNames`; `:365-367` catches the optimizer error and pushes only `files[i].name`; `:387-389`
  shows `Could not decode ${failedNames.length} file(s): ... Try exporting HEIC/RAW images as JPG
  or PNG.` The Add Rabbit dialog keeps the optimizer's specific pixel-limit message. No commit
  matching `PHOTO-GALLERY-DIM-1` was found, and the recent history of `AnimalPhotoGallery.tsx`
  contains no fix for it. The `coverage-backlog-animalphotogallery-2026-12-18.md` state page is a
  coverage sweep only.
- No plan, `decisions.json`, owner-register or state-page row carried it. **Home:** second
  `[TODO] PHASE B — record photo gallery pixel-limit message (PHOTO-GALLERY-DIM-1)` row added to
  [`workorder-after-tag-tidy.yaml`](../../plans/workorder-after-tag-tidy.yaml), including a
  red-first test and 390/1280 re-check after the tag.

### 5. `ADMIN_QUICK_ADD_1_WALK_2026-12-18.md` — HOME

- Both pre-tag defects, `QADD-HEADER-1` and `QADD-CUSTOM-1`, are fixed in `68a48a74c`; the re-walk
  passes all five checks
  ([`ADMIN_QUICK_ADD_1_WALK_2026-12-18.md`](https://github.com/AskKim/buffy/blob/main/agent/archive/findings/ADMIN_QUICK_ADD_1_WALK_2026-12-18.md):39,
  `:78-81`, `:113`). Two open nits remain: `QADD-NIT-1` (singular fixed, but the reset toast still
  says `Local database connection reset (N animals & P photos intact).`, which is internal-sounding)
  and `QADD-NIT-2` (at 390 × 844 the open panel makes the modal header 475 px tall, panel 330 px,
  versus 463 px before the header fix; controls fit with no overflow but the form is pushed below
  the fold). The finding says after tag is fine for both.
- The feature state page
  [`admin-quick-add-1-2026-12-18.md`](./admin-quick-add-1-2026-12-18.md):81-84 still says the
  real browser/phone walk is left and records no nit row; it was not edited here. No plan,
  `decisions.json` or owner-register row carried the nits; the wire entries only record the walk.
  **Home:** third `[TODO] PHASE B — Admin Quick Add open nits (QADD-NIT-1, QADD-NIT-2)` row added
  to [`workorder-after-tag-tidy.yaml`](../../plans/workorder-after-tag-tidy.yaml); it needs Bea's
  read if the toast wording changes and keeps the header/close geometry checks.

## Housekeeping

- Changed on main in this docs commit: this state page, one README row in
  [`docs/README.md`](../../README.md) and one in [`docs/agent/README.md`](../README.md), three
  `[TODO]` rows in [`docs/plans/workorder-after-tag-tidy.yaml`](../../plans/workorder-after-tag-tidy.yaml),
  one wire entry in `docs/agent/team/wire/chats.md` plus its regenerated index, the regenerated
  `src/app/adminPlanRunSummary.ts:98` (`openSteps` 10 to 13, regenerated by the commit hook), and
  the regenerated `docs/agent/state/REMAINING_WORK.md` from `npm run plans:index -- --write`.
- Not changed: the five findings files, source behaviour and test files (the only source change
  is the hook-regenerated `openSteps` count in `src/app/adminPlanRunSummary.ts:98`),
  `src/domain/humanAttentionRegister.ts`, `docs/decisions/decisions.json`, and every workflow
  file.
- No scratch files left.

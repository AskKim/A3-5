SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State — HANDOFF-9 and HANDOFF-10 stale open animal form (2026-12-21)

**Last-Edited Timestamp:** 2026-12-21
**Job:** Fix defects `HANDOFF-9` and `HANDOFF-10` from `docs/agent/findings/HANDOFF-TWO-DEVICES-2026-12-21.md` on fresh `origin/main` in `AskKim/A3-5`.
**Base:** fresh `origin/main` `e33a4e62c` in `AskKim/A3-5`.

## PART 1 — FOR HUMANS

An animal edit form opened in one tab kept an old copy of the animal. If a second tab saved,
offloaded or restored the workspace, the first tab's later save wrote the old copy back.

- **`HANDOFF-9`:** tab A held an unsaved Maple Kit edit while tab B marked the rabbit Sold and
  offloaded it. Tab A's save brought `Maple Unsaved A` back into the Active herd while the offloaded
  `Maple Kit · Sold` copy stayed. All Records then read 4 instead of 3.
- **`HANDOFF-10`:** tab A held an unsaved Willow Doe edit while tab B restored a full backup. Tab A's
  save wrote `Willow Unsaved A` over the restored workspace.

**What changed.** An editor save now compares the animal copy the form opened on with the animal now
stored. The save is refused when the stored row changed status or archive state, changed its
offload state, was removed by an offload, or when the workspace restore stamp changed after the form
opened. The form stays open with the typed entries, shows one sentence:

`This animal changed in another tab. Reload it to see the saved copy.`

and offers `Reload This Animal`. For this stale state the overwrite choice is not offered, so a
stale save cannot put back an offloaded rabbit or overwrite a fresh restore. After a reload from a
restore, the form records the current restore stamp so the next save can land normally.

The existing two-tab field merge and same-field conflict check is kept for ordinary concurrent edits.
The offload and restore screens say nothing new before the fact. No cloud sync was added.

**Tests.** The red-first tests are in
`src/hooks/__tests__/handoffTwoDevicesStaleSave.test.ts`. Both rows failed on the old code (the stale
save resolved and wrote the row), and pass after the fix:

- `HANDOFF-9`: the stale save is refused, the offloaded copy stays `Maple Kit · Sold`, and All
  Records stays at 3.
- `HANDOFF-10`: the stale save is refused and the restored Willow Doe stays.
- A save from a form opened after the restore still lands.

The render tests cover the one-sentence alert, the `Reload This Animal` button, and carrying the
restore stamp into the save draft. Focused suites passed (6 files, 96 tests), `npx tsc --noEmit`
passed, and `npm run -s verify:gates` and `npm run -s verify:landing-tree` passed. No browser walk
was part of this job; the alert was checked by render test only.

## PART 2 — FOR AI / DEVELOPERS

- **Save guard:** `src/hooks/workspaceStore/useAnimalsCrud.ts` `saveAnimalAction` keeps the existing
  `_concurrentBase` merge guard and adds a reload-only refusal when an editor base exists and the
  stored row is missing, `status`/`archived`/offload fields differ from the base, or
  `latestSnapshot.settings.lastRestoreMeta?.restoredAtIso` differs from
  `_concurrentBase._openedAtRestoreIso`.
- **Error contract:** `src/domain/animalConflicts.ts` adds `OpenedAnimalBase` (an `Animal` plus the
  internal `_openedAtRestoreIso` stamp), `STALE_ANIMAL_SAVE_MESSAGE`, and
  `ConcurrentEditConflictError.reloadOnly` with `remoteAnimal: Animal | null`. Field conflicts keep
  the old merge/overwrite path; reload-only conflicts render one sentence and only `Reload This
  Animal`.
- **Editor wiring:** `src/components/AnimalEditorModal.tsx` captures `workspaceRestoreAtIso` when the
  form opens (or when the keeper reloads another tab's copy) and sends it on `_concurrentBase`.
  `src/components/herd/HerdOverlays.tsx` passes `settings.lastRestoreMeta?.restoredAtIso`. If the
  animal was offloaded, the reload button closes the stale form; the herd and All Records already
  show the refreshed state.
- **Tests:** `src/hooks/__tests__/handoffTwoDevicesStaleSave.test.ts` (new, red-first) and reload
  alert/stamp checks in `src/components/__tests__/animalEditor.deep.render.test.tsx`.
- **No gate, ceiling, prompt, workflow, live deploy, `AskKim/Pedigree` or offload/restore screen copy
  change.** The state page is indexed in `docs/README.md`, `docs/agent/README.md` and
  `docs/agent/LIVE_DOCS.txt`.

SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State — F4 photo gallery waits on the save ports and their promises (2026-12-17)

**Last-Edited Timestamp:** 2026-12-17

## PART 1 — FOR HUMANS

- **Chat and plan.** Row F4 of `workorder-test-signals-and-fixtures` by chat `c76e7d3` on branch
  `wo/f4-animal-photo-gallery-save-port-signal`, cut from fresh `origin/main` `694b032b1`.
- **What F4 really is.** The row said "waits on text where a photo is stored; wait on the stored
  photo blob." That premise is wrong for this component. `AnimalPhotoGallery` holds no store and
  writes no photo blob: the parent passes `onAddPhotos`, the gallery calls
  `onAddPhotos(optimizedBatch)` as its save port, and the parent stores the photo row and blob. In
  this test `onAddPhotos` is a `vi.fn()` mock, so there is no stored blob to wait on. The gallery
  awaits that port call before it shows the decode error or the primary prompt. Its caption,
  primary and delete writes are also port calls (`onUpdateCaption`, `onSetPrimary`,
  `onDeletePhoto`) whose promises drive `Saved`, the alert and the confirmation close.
- **What changed.** The test now has a `deferAnswer` helper. Each write test waits on the port's
  recorded call and checks the returned promise is the deferred promise, resolves or rejects it,
  awaits it, then reads the rendered text. That covers the decode error, the save-failure alert,
  the primary prompt, the caption `Saved` badge, the caption refusal alert, the primary refusal
  alert, the closed delete confirmation and the delete refusal alert. The double-picker, optimised
  batch and dropped-image tests already waited on the `onAddPhotos` port call. No assertion was
  loosened and no timeout was raised.
- **Proof.** With the `await onAddPhotos(optimizedBatch);` line temporarily removed from
  `AnimalPhotoGallery.tsx`, 6 tests failed at the port wait (`expected "vi.fn()" to be called at
  least once` / `expected "vi.fn()" to be called 1 times, but got 0 times`) with the default 1 s
  `waitFor` timeout. Restored, and with the `await onUpdateCaption(`, `await onSetPrimary(` and
  `await onDeletePhoto(` calls temporarily removed, 6 tests failed at those port waits. Restored,
  the focused file passed 23 of 23 in 2.03 s (828 ms tests) with no timeout above the default 1 s.
- **Files touched.** `src/components/__tests__/animalPhotoGalleryEdges.render.test.tsx` (test
  commit `2f7824fa3`), `docs/plans/workorder-test-signals-and-fixtures.yaml` (row F4 marked
  `[DONE]` and rewritten to the real signal), this state page, `docs/README.md`,
  `docs/agent/README.md`, `docs/agent/team/LANDED.md`, `docs/agent/team/wire/chats.md` and the
  rebuilt `docs/agent/team/wire/INDEX.md`.
- **What waits on whom.** Nothing. The Merge Train lands it.
- **Never touched.** `docs/agent/known-red-tests.json`, prompts files, the scorecard, deploy files,
  budgets, ceilings, `npm run verify:*` thresholds, `AskKim/Pedigree`, `export/`, `import/`,
  `upload/` and `old/`.

## PART 2 — FOR AI / DEVELOPERS

**Base and branch.** `wo/f4-animal-photo-gallery-save-port-signal` from fresh `origin/main`
`694b032b1`.

**Signal used.** `deferAnswer<T>()` returns `{ promise, resolve, reject }`. Each changed test
passes a mock port returning `answer.promise`, waits with `waitFor` for the port call, checks
`mock.results[0]?.value === answer.promise`, settles the deferred promise and awaits the port answer
(`resolves` or `rejects`) before reading the rendered status, alert or closed confirmation.
`AnimalPhotoGallery` calls `await onAddPhotos(optimizedBatch)`, `await onUpdateCaption(...)`,
`await onSetPrimary(photoId)` and `await onDeletePhoto(photoId)`.

**Remaining text waits.** Pre-write validation and guard tests (non-image batch, batch over 50,
oversized photo, empty state, missing-image explanation, viewer keys, delete confirmation focus)
wait on alert, dialog or card text where no port call happens. The lazy full-size read tests wait
on the read port `onLoadFullPhoto`, and the decoded-cap / release tests already wait on
`onLoadFullPhoto` and `onReleaseFullPhoto` calls.

**Checks.** Focused file 23/23 passed; red-first proofs recorded above; `npx tsc --noEmit`,
`npm run verify:gates`, `npm run verify:landing-tree`, `npm run audit:docs -- --check` and
`npm run verify:agent-doc-links` PASS.

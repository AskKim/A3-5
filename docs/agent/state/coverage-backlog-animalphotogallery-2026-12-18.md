SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State page — backlog AnimalPhotoGallery coverage (2026-12-18)

**Last-Edited Timestamp:** 2026-12-18

## PART 1 — FOR HUMANS

`src/components/AnimalPhotoGallery.tsx` is the backlog file taken after
`src/storage/sqliteRowWriters.ts` in `docs/plans/workorder-coverage-repo-sweep-3.yaml`, behind
`src/storage/photoHydration.ts` and `src/components/PrintPreviewModal.tsx` in the list. It was
measured on a fresh `origin/main` (`ecce9bc0d`) before any new test: 20 statements and 43 branch
arms were dark on the focused gallery suites. The new proof file
`src/components/__tests__/animalPhotoGalleryBacklog.render.test.tsx` has 21 tests, and they bring
the reachable arms to 100% of functions, with six defensive statements and 16 defensive branch arms
left recorded as unreachable in `docs/agent/rules/COVERAGE.md`. No production code changed.

**Changed (tests and docs only, no source change):**

- The module under test is never mocked. The switches sit at the optimizer port,
  `URL.revokeObjectURL` and DOM events, in the style of the gallery suites beside it.
- The new suite covers the `inspectRequest` effect, the empty drop and picker-change guards, a
  batch where every file fails to decode, a first single photo with no primary prompt, the upload,
  caption, primary, delete and hydration fallback messages, the caption Saved pulse timer and its
  refresh, deleting a hydrated photo, focus returning to Add Photos after the last delete, zero-byte
  metadata, the synced placeholder with no file name, the thumbnail and alt fallbacks, the delete
  confirmation non-Escape key, the lightbox backdrop close, and the deferred hydration cancellation
  and late-rejection paths after leaving the profile.
- The dark arms that stay are unreachable guards or catches: duplicate hydrated-URL and loading-id
  fallbacks, a private upload catch no honest File reaches, the caption handler's missing-photo
  guard, the optimizing-label fallback, and the falsy arms of modulo photo-index guards.

**Measured pair:** `npx vitest run src/components/__tests__ --coverage --coverage.include=src/components/AnimalPhotoGallery.tsx --coverage.reportOnFailure=true`

- Before on `ecce9bc0d` (234 files, 2,740 tests; one unrelated `syncConflictHarnessPanel.render.test.tsx` timeout):
  statements 93.05 (268/288), branches 81.14 (185/228), functions 96.77 (60/62), lines 93.86
  (245/261).
- After on fresh `origin/main` `937602c4a` (236 files, 2,792 tests, all passed): statements 97.91
  (282/288), branches 92.98 (212/228), functions 100.00 (62/62), lines 98.46 (257/261).

**Stays dark:** statements at 238, 240, 398-400 and 409; branch arms at 238, 239, 273, 306, 310,
323, 401 (two arms), 402, 403, 409, 526, 639, 650, 898 and 909. All are recorded in
`docs/agent/rules/COVERAGE.md` under the backlog AnimalPhotoGallery residual arms.

## PART 2 — FOR AI / DEVELOPERS

- **Backlog item:** `docs/plans/workorder-coverage-repo-sweep-3.yaml` → backlog file
  `src/components/AnimalPhotoGallery.tsx`, behind `src/storage/photoHydration.ts` and
  `src/components/PrintPreviewModal.tsx` in the list. This run leaves the work-order rows and claims
  alone, as the request says; no work-order row was marked.
- **Test file:** `src/components/__tests__/animalPhotoGalleryBacklog.render.test.tsx` (21 tests).
  No mock of `AnimalPhotoGallery.tsx`; the only seams are the image optimizer port,
  `URL.revokeObjectURL` and DOM events.
- **COVERAGE.md:** residual-arms section added after the backlog sqliteRowWriters section; no other
  row touched.
- **Landing:** through the Merge Train on queue branch `queue-1797608149276-72f1b0eca`; landing merge
  `1efd5d6db`.
- **No other changes:** no source, gate, floor, budget, ceiling, prompt, deploy file, scorecard,
  `known-red-tests.json`, `AskKim/Pedigree`, `export/`, `import/`, `upload/` or `old/` file changed.

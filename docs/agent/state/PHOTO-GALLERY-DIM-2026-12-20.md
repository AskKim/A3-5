SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State page — photo gallery pixel-limit refusal (PHOTO-GALLERY-DIM-1), 2026-12-20

**Last-Edited Timestamp:** 2026-12-20
**Defect id:** `PHOTO-GALLERY-DIM-1`
**Job:** next row from Bea, 2026-12-20 18:06 CST; gallery error copy only
**Base:** fresh `origin/main` `d62e597c13` (fetched `cc6ec31d0`, which contains it)

## PART 1 — FOR HUMANS

On an animal record, adding a 20,000 × 300 PNG showed the decode hint, which tells the keeper to
export a JPG. The optimizer already knew the real reason: the image is too wide.

| | Alert words |
| --- | --- |
| Old alert words | `Could not decode 1 file(s): huge.png. Try exporting HEIC/RAW images as JPG or PNG.` |
| New alert words | `Image "huge.png" (20000x300 px) exceeds the safe pixel resolution limit (16,384px / 100 MP).` |

The gallery now keeps the optimizer's own reason for a pixel-limit refusal. Real decode failures
(a renamed text file, a PDF, unusable bytes) still show
`Could not decode N file(s): <names>. Try exporting HEIC/RAW images as JPG or PNG.` A mixed batch
shows both parts in one alert, the pixel reasons first. No record, photo storage, pixel limit,
layout, component, colour, `src/App.tsx` or boot lock changed. To keep the unchanged dev preview
precache ceiling (4957 KiB), the same gallery file also shares its photo-step helper, savings
percent, synced-metadata name and error-text helper (behavior unchanged).

**Browser look.** On the local dev server, a 20,000 × 300 PNG picked on an animal record's Add Photos
control showed the new alert at 390 × 844 and at 1280 × 900, with no console error. At 390 × 844
the alert sits in one terracotta box under `Animal Photos (0)` and the `Add Photos` button, above the
empty drop zone. At 1280 × 900 it sits in one line under the `Animal Photos (0)` heading, above the
drop zone. Both show the exact sentence in the new-words row.

## PART 2 — FOR AI / DEVELOPERS

- **Fix:** `src/components/AnimalPhotoGallery.tsx` — the per-file `catch` now keeps
  `err.message` in `failedReasons` when it contains `safe pixel resolution`
  (the refusal raised at `src/storage/webImageOptimizer.ts:315`); other failures still go to
  `failedNames`. The alert joins `failedReasons` (first three) and the existing decode sentence
  (first three names) when either list is non-empty. The same file now shares `nudgePhoto`,
  `activeSavingsPct`, `activeMetaName` and `errorText` so the dev preview precache stays under its
  unchanged ceiling with zero ceiling change.
- **Test:** `src/components/__tests__/animalPhotoGalleryBacklog.render.test.tsx` — two cases tagged
  `PHOTO-GALLERY-DIM-1`: the huge-dimension PNG keeps the optimizer's pixel reason and hides the
  HEIC/RAW hint (failed on current `main` before the fix: 1 failed, 1 passed); a renamed text file
  (`notes.png`) and a PDF (`manual.pdf`) still read as decode failures (guard).
- **Unchanged:** photo record shape, photo storage, pixel limits, `src/App.tsx`, boot lock,
  dependencies, layout, component structure and colours.
- **Checks:** gallery and optimizer tests, `npm run lint`, `npm run verify:gates`,
  `npm run verify:bundle-budget` (no ceiling raised), `git diff --check`; results in the landing
  report and the wire entry.

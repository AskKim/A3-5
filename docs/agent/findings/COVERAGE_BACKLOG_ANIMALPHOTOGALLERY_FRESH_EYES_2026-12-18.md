SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Coverage backlog AnimalPhotoGallery state page fresh-eyes read — 2026-12-18

**Last-Edited Timestamp:** 2026-12-18

## PART 1 — FOR HUMANS

This is a read-only check of
[`docs/agent/state/coverage-backlog-animalphotogallery-2026-12-18.md`](../state/coverage-backlog-animalphotogallery-2026-12-18.md)
on fresh `origin/main` `b55040d48` (`b55040d4868b5ca3a9034d01c288d42392272fdb`). All 57 lines
(46 non-blank, 3,713 bytes) were read word for word. The test file, `COVERAGE.md` section, plan
list, named commits, suite counts, coverage output, dark-arm list and wire entry were checked
against the tree. The source page was not edited; no code or copy changed.

**Result: 5 breaks.**

| # | What the page says | What is true now | Proof |
| --- | --- | --- | --- |
| 1 | Lines 10-11 and 47-48: `src/components/AnimalPhotoGallery.tsx` is the "next unlisted backlog file after `src/storage/sqliteRowWriters.ts`". | The plan's next-action list order is `sqliteRowWriters`, `photoHydration`, `PrintPreviewModal`, `AnimalPhotoGallery`; the next after `sqliteRowWriters` is `photoHydration`, not `AnimalPhotoGallery`. The same order is in `ecce9bc0d`. `photoHydration` and `PrintPreviewModal` landed in `5e2a75a6d` and `a3638f7e0` before this state page's commit `14120cf59`. | `docs/plans/workorder-coverage-repo-sweep-3.yaml:116`; `git show ecce9bc0d:docs/plans/workorder-coverage-repo-sweep-3.yaml | grep -o 'Backlog this order does not carry[^"]*'`; commits `5e2a75a6d`, `a3638f7e0` and `14120cf59` are ancestors of `origin/main`. |
| 2 | Lines 20-21 and 51-52: the test's switches and seams include the diagnostic port. | The test imports no diagnostics port and overrides no diagnostics seam. It imports only the image optimizer port and uses `URL.revokeObjectURL` and DOM events. `diagnostic` appears only in the test file's comment at line 17. | `src/components/__tests__/animalPhotoGalleryBacklog.render.test.tsx:17,23-27`: imports are `imageOptimizer`, `sampleData`, `models` and `AnimalPhotoGallery`; `grep -n -i diagnostic` finds only line 17. |
| 3 | Lines 35-39: the measured pair was 234 files / 2,740 tests before with one `syncConflictHarnessPanel` timeout, and 235 files / 2,761 tests after. | The page's counts matched its baseline `ecce9bc0d` (234 component test files). On fresh `main` `b55040d48`, the same command gives 236 files, 2,785 tests and 1 failed test in `moduleGating.render.test.tsx` (`shows exactly one back control on Settings: its own Back to All Species, never a shell Back`). The coverage percentages still match (97.91 / 92.98 / 100.00 / 98.46). | `npx vitest run src/components/__tests__ --coverage --coverage.include=src/components/AnimalPhotoGallery.tsx --coverage.reportOnFailure=true` output on fresh `b55040d48`; `git ls-tree -r --name-only origin/main src/components/__tests__ | grep -E '\.test\.tsx?$' | wc -l` = 236. |
| 4 | Lines 41-42: 16 branch arms stay dark at "238, 239, 273, 306, 310, 323, 401, 409, 526, 639, 650, 898 and 909". | The 16 dark branch arms are at 238, 239, 273, 306, 310, 323, 401 (two arms), 402, 403, 409, 526, 639, 650, 898 and 909. The list omits 402 and 403 and counts 401 once. | Coverage JSON from the six gallery suites that import the component: 16 dark branch arms; `src/components/AnimalPhotoGallery.tsx:401-403` is the `err instanceof Error && err.message ? ... : ...` ternary in the outer catch. |
| 5 | Line 55: "see the wire entry for the queue branch and landing check." | The wire entry names branch `freebuff/animal-photo-gallery-coverage` and says it "lands through the Merge Train". It names no queue branch and no landing check. The actual landing was queue branch `queue-1797608149276-72f1b0eca`, merged as `1efd5d6db`. | `docs/agent/team/wire/chats.md:25-30`; `git show -s --format='%h %s' 1efd5d6db`; `git merge-base --is-ancestor 14120cf59 1efd5d6db` exit 0; `git merge-base --is-ancestor 1efd5d6db origin/main` exit 0. |

**Fix status (2026-12-18, re-checked on fresh `origin/main` `937602c4a`).**

- Row 1 — fixed: the state page now names `AnimalPhotoGallery.tsx` as the backlog file taken after `sqliteRowWriters.ts`, behind `photoHydration` and `PrintPreviewModal` in the plan list.
- Row 2 — fixed: both seam lists now name the image optimizer port, `URL.revokeObjectURL` and DOM events only.
- Row 3 — fixed: the same command on fresh `937602c4a` passed 236 files / 2,792 tests with no failure; the state page now dates the before count to `ecce9bc0d` and uses the current after count. The earlier `moduleGating.render.test.tsx` failure did not recur.
- Row 4 — fixed: the branch-arm list now names 401 (two arms), 402, 403, 409, 526, 639, 650, 898 and 909.
- Row 5 — fixed: the landing line now names queue branch `queue-1797608149276-72f1b0eca` and landing merge `1efd5d6db`.

### What matched

- The test file `src/components/__tests__/animalPhotoGalleryBacklog.render.test.tsx` exists and
  passes alone: 21 tests. The component is never mocked. It covers the `inspectRequest` effect, the
  empty drop and picker-change guards, the all-failed decode batch, the first single photo with no
  primary prompt, the upload/caption/primary/delete/hydration fallback messages, the caption Saved
  pulse and refresh, deleting a hydrated photo, focus returning to Add Photos after the last
  delete, zero-byte metadata, the synced placeholder with no file name, the thumbnail and alt
  fallbacks, the delete confirmation non-Escape key, the lightbox backdrop close, and the deferred
  hydration cancellation and late-rejection paths after unmount.
- The coverage percentages match the current command: statements 97.91 (282/288), branches 92.98
  (212/228), functions 100.00 (62/62), lines 98.46 (257/261). The before pair's arithmetic is
  consistent: 268/288 statements leaves 20 dark, 185/228 branches leaves 43 dark.
- The six dark statements are at 238, 240, 398-400 and 409, matching the coverage JSON from the six
  gallery suites. The dark prose list of guards and catches matches those lines.
- Commit `14120cf59` (`Cover reachable AnimalPhotoGallery arms with 21 new tests`) is on `origin/main`
  through merge `1efd5d6db`; it changes the test file and docs only, with no production source,
  gate, floor, budget, ceiling, prompt, deploy, scorecard, `known-red-tests.json`, `AskKim/Pedigree`,
  `export/`, `import/`, `upload/` or `old/` file.
- `docs/agent/rules/COVERAGE.md` has the backlog AnimalPhotoGallery residual-arms section after the
  sqliteRowWriters section, and commit `14120cf59` adds that section without touching another row.
  The plan rows and claims were not changed by commit `14120cf59`, matching the page.
- `ecce9bc0d` is an ancestor of `origin/main`; `14120cf59` is on `origin/main` through merge
  `1efd5d6db`, and `AnimalPhotoGallery.tsx` has no source change after `ecce9bc0d`.

## PART 2 — FOR AI / DEVELOPERS

**Basis.** Fresh `origin/main`
`b55040d4868b5ca3a9034d01c288d42392272fdb` (`b55040d48`), fetched at the start of the read. Target
page: 57 lines, 46 non-blank, 3,713 bytes, added in `14120cf59`. Source page not edited; only this
findings page and the two README rows were added.

**Commands and probes.**

| Check | Result |
| --- | --- |
| `npx vitest run src/components/__tests__/animalPhotoGalleryBacklog.render.test.tsx` | exit 0 — 1 file, 21 tests passed |
| `npx vitest run src/components/__tests__ --coverage --coverage.include=src/components/AnimalPhotoGallery.tsx --coverage.reportOnFailure=true` | exit 1 — 236 files, 2,785 tests (1 failed: `moduleGating.render.test.tsx`); coverage 97.91 (282/288), 92.98 (212/228), 100.00 (62/62), 98.46 (257/261) |
| Six gallery suites with `--coverage.reporter=json` | 6 files, 140 tests passed; 6 dark statements at 238, 240, 398-400, 409; 16 dark branch arms at 238, 239, 273, 306, 310, 323, 401 twice, 402, 403, 409, 526, 639, 650, 898, 909 |
| `git show --name-only --format="" 14120cf59` | test file plus 7 docs files; no production source or forbidden path |
| `git show 14120cf59 -- docs/agent/rules/COVERAGE.md` | adds the AnimalPhotoGallery residual section after sqliteRowWriters, 20 added lines and 0 deleted lines |
| Plan probe | `docs/plans/workorder-coverage-repo-sweep-3.yaml:116` lists `sqliteRowWriters`, `photoHydration`, `PrintPreviewModal`, `AnimalPhotoGallery`; `ecce9bc0d` has the same order |
| Wire and landing probe | `docs/agent/team/wire/chats.md:25-30` names `freebuff/animal-photo-gallery-coverage`, not queue branch `queue-1797608149276-72f1b0eca` or merge `1efd5d6db` |
| Source change probe | `git log ecce9bc0d..origin/main -- src/components/AnimalPhotoGallery.tsx` shows no post-baseline source edit |

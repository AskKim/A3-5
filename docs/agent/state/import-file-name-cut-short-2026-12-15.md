SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State page — staged file names readable at 390 px, 2026-12-16

**Last-Edited Timestamp:** 2026-12-16
**Chat:** Freebuff (this chat)
**Branch:** `fix/import-file-name-2026-12-15`
**Base:** fresh `origin/main` at `79eaaa8bf` (fetched 2026-12-16 after the branch started on `10664298f`)
**Page updated:** [`../TAG_READINESS_2026-12-14.md`](../TAG_READINESS_2026-12-14.md), row 2 only
**Screenshots:** [`../../screenshots/import-file-name-2026-12-15/`](../../screenshots/import-file-name-2026-12-15/)

## PART 1 — FOR HUMANS

At 390 px wide the staged-file row used `truncate`, so two files whose names share a long prefix were
cut to the same short start (`imp622-good-h...`) and a keeper could not tell the two files apart. The
row now wraps the full file name onto a second line and keeps the full name in the row's `title`.

### Choice of fix

Two options were measured:

- **Wrap the name** — chosen. The full name stays visible at 390 px (three lines, 48 px high), the
  row is 65 px high (more than the 44 px tap target), the Merge button is still 44 px high and
  reachable, and there is no horizontal overflow. At 1280 px the name still reads on one line
  (16 px high, row 47 px).
- **Keep one line and show the tail** — not chosen. It kept the row at 47 px at 390 px and 47 px at
  1280 px and left Merge reachable, but it hides the start of the name and shows only the last 15
  characters. Wrap keeps the whole name readable without pushing Merge off screen or shrinking the
  tap target.

The empty-file notice and refusal wording, the all-empty refusal, and the single-good-file behaviour
were not changed. Every existing test in the two importer render suites still passes.

### Failing-first run

Test added first in `src/components/__tests__/externalImporterPanel.deep.render.test.tsx`:
`keeps two similar staged file names readable instead of cutting them short`, using
`imp622-good-herd-2026-12-15.csv` and `imp622-good-herd-2026-12-16.csv`.

```
npx vitest run src/components/__tests__/externalImporterPanel.deep.render.test.tsx -t "similar staged file names"
```

Before the source change this failed at the row check with:

```
AssertionError: expected null to be 'imp622-good-herd-2026-12-15.csv'
```

The failure was the missing full-name `title` on the rendered row, not a class-name check.

### Passing run

```
npx vitest run src/components/__tests__/externalImporterPanel.deep.render.test.tsx src/components/__tests__/externalImporterPanel.render.test.tsx
```

**38 passed (38 tests)** — 31 in the deep render file (including the new test and the existing
empty-file and single-good-file tests) and 7 in the render file. A focused run of the new test also
passed **1 passed (30 skipped)**.

### Measured in the built keeper app

Fresh main `79eaaa8bf`, `npm run build` (`dist/build.json` entry `assets/index-Ew9HW6mD.js`,
378,259 B, `dev: false`), served locally on port 3025. Two files sharing the prefix
`imp622-good-herd-2026-12-1` were staged at each width. Console and page errors were `[]` at both
widths.

| Width | Document width | Row height | Name block | Remove | Merge | Result |
| --- | --- | --- | --- | --- | --- | --- |
| 390 × 844 | `scrollWidth` 390 = `clientWidth` 390, no horizontal overflow | row 1 **65 px**, row 2 64 px | **107 × 48 px**, three lines, `scrollHeight` 48 = `clientHeight` 48 | 30 × 30 px | **44 px** high, reachable (`Merge 2 Animals Into This App`) | Full name visible on both rows; `title` carries the full name |
| 1280 × 900 | `scrollWidth` 1280 = `clientWidth` 1280, no horizontal overflow | row 1 **47 px**, row 2 46 px | **211 × 16 px**, one line, `scrollHeight` 16 = `clientHeight` 16 | 30 × 30 px | **44 px** high, reachable (`Merge 2 Animals Into This App`) | One line, unchanged from the old layout; `title` carries the full name |

The 390 px row is 65 px high against 47 px before the change (+18 px) because the full name wraps to
three lines. It stays above the 44 px tap target.

### Screenshots

All four are under
[`docs/screenshots/import-file-name-2026-12-15/`](../../screenshots/import-file-name-2026-12-15/):

- [`import-file-name-390-staged-rows.png`](../../screenshots/import-file-name-2026-12-15/import-file-name-390-staged-rows.png) — both wrapped names at 390 × 844.
- [`import-file-name-390-merge-offered.png`](../../screenshots/import-file-name-2026-12-15/import-file-name-390-merge-offered.png) — Merge button still offered at 390 × 844.
- [`import-file-name-1280-staged-rows.png`](../../screenshots/import-file-name-2026-12-15/import-file-name-1280-staged-rows.png) — both names on one line at 1280 × 900.
- [`import-file-name-1280-merge-offered.png`](../../screenshots/import-file-name-2026-12-15/import-file-name-1280-merge-offered.png) — Merge button offered at 1280 × 900.

## PART 2 — FOR AI / DEVELOPERS

- **Source change:** `src/components/external-importer/ArchiveStagingSection.tsx:166-168` changed
  the staged file name span from `className="font-medium truncate"` to
  `className="font-medium min-w-0 break-words" title={arch.fileName}`.
- **Test:** `src/components/__tests__/externalImporterPanel.deep.render.test.tsx:396-410` asserts
  each staged file's full name is its `title`; the test fails on the old `truncate` row because no
  `title` exists.
- **Build:** `npm run build` on fresh main `79eaaa8bf` (`git merge origin/main` first); keeper build
  `assets/index-Ew9HW6mD.js`, 378,259 B.
- **Checks run:** `npx tsc --noEmit` PASS; `npm run verify:gates` PASS; `npm run verify:chunks`
  PASS; `npm run verify:bundle-budget` PASS; `npm run verify:contrast` PASS;
  `npm run verify:human-register` PASS; `npm run audit:docs -- --check` PASS; `git diff --check`
  PASS. `npm run verify:import-name-wrap` is named in the job note but does not exist in fresh
  `origin/main` `79eaaa8bf` (`package.json` has no such script), so the focused and full importer
  render tests were run directly instead.
- **Boot lock:** `src/main.tsx`, `src/App.tsx` and `index.html` did not change; no boot relock was
  run.
- **Landing:** `npm run land` cannot push from this cloud shell; the branch is pushed with the
  connected GitHub push and queued through the Merge Train.

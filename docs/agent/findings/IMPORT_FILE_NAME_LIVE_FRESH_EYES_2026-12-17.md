SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Import file name live preview state page fresh-eyes read — 2026-12-17

**Last-Edited Timestamp:** 2026-12-17

## PART 1 — FOR HUMANS

This is a read-only check of
[`docs/agent/state/import-file-name-live-2026-12-16.md`](../state/import-file-name-live-2026-12-16.md)
on fresh `origin/main` `1113b2c70` (`1113b2c7007729cf117fb547584f96e6d6cbf4f7`), fetched on
2026-12-17. All 93 lines (78 non-blank; 7,280 bytes) were read in one pass; no part was skipped.
Every path, file name, row count, measurement, commit, build stamp, selector, UI label, scope claim
and pointer was checked against the current tree, git history, the four screenshots, the existing
README rows and the live preview. The reusable look/measure shape in `AskKim/buffy`
`agent/IDLE_WORK_SHAPES.md` was read (HTTP 200, 13,510 bytes). The source page was not edited;
docs only. No code, copy, gate, script, test or workflow file changed.

**Result: 1 break.**

**Fix status (recorded 2026-12-17):** the break is fixed docs-only on the source page in commit
`52e429fa5`; the row below records its fix status and commit.

| Lines | What the page says | What the tree shows | Fix in one sentence | Fix status |
| --- | --- | --- | --- | --- |
| 85-89 | "**Files touched:** `docs/agent/state/import-file-name-live-2026-12-16.md`, rows in `docs/README.md` and `docs/agent/README.md`, and 4 PNGs under `docs/screenshots/import-file-name-live-2026-12-16/`." | Commit `05d3b595b` changes 8 files: the state page, the two README rows, the four PNGs, and `docs/agent/team/LANDED.md` (+2 lines, adding the `IMPORT-FILE-NAME-LIVE-2026-12-16` landing bullet at line 53). Landing merge `b9932f8e4` also carries that file. The page's Files touched list omits it. | Add `docs/agent/team/LANDED.md` to Files touched and note its landing entry; keep "no wire entry signed" because no wire file changed. | Fixed, docs only — `52e429fa5`. |

### What matched

- **Shape and history:** SPDX header, title, `Last-Edited Timestamp: 2026-12-16`, branch
  `docs/import-file-name-live-2026-12-16`, base `7938bb84a`, both PART headings, 93 lines (78
  non-blank, 7,280 bytes), blob `941d1f8b7baa17a619c35bcd1f23033dff573f1f`. Its only commit is
  `05d3b595b` (2026-12-16T16:03:53Z), whose parent is exactly `7938bb84a`. The job branch merged
  fresh main in `d38afa100` and landed in merge `b9932f8e4` (2026-12-16T16:04:59Z) through queue
  `queue-1797437061221-d38afa1`; the landing merge changes the same 8 files.
- **Index rows and links:** `docs/README.md:224` and `docs/agent/README.md:123` hold the existing
  rows for the page, both describing the same live-preview proof and four screenshots. The
  screenshots folder link and all four screenshot links resolve.
- **Build and fix history:** commit `09369cbbe` is
  `fix(import): wrap staged file names so same-prefix files stay readable`; its diff adds
  `className="font-medium min-w-0 break-words" title={arch.fileName}` at
  `src/components/external-importer/ArchiveStagingSection.tsx:166-168` at that commit.
  `git merge-base --is-ancestor 09369cbbe ddfc3b6f` and `... 6653d009` both returned true. The
  page's app version `0.1.0-alpha.3` matches `package.json`.
- **Live preview is historical and has moved on:** the current live `build.json` returns
  `assets/index-9n4lG_2v.js`, commit `1f07c980`, built `2026-12-17T18:08:50.048Z`; the page's
  `assets/index-BCQOBTtQ.js`, commit `ddfc3b6f`, built `2026-12-16T15:50:03.764Z` is a dated
  reading, not a claim about today's deploy. The earlier `assets/index-UPI9HEnw.js`, commit
  `6653d009`, is also a real commit that contains `09369cbbe`.
- **Screenshots and readings:** all four PNGs exist under
  `docs/screenshots/import-file-name-live-2026-12-16/` with the exact sizes implied by their names
  and `file`: 390 × 844 for the two 390 files and 1280 × 900 for the two 1280 files. Visual review
  of all four confirms `Staged Files (2):`, both file names with 274 B and 186 B, `Animals &
  Ancestors` 3, Rabbit species, the sample names and ear IDs (`Juniper`, `Clover`, `IMP-101`,
  `IMP-102`, `Willow`, `IMP-103`), wrapped names at 390, one-line names at 1280, Remove controls,
  and the `Merge 3 Animals Into This App` button. Exact pixel sizes, timings and click reachability
  are recorded browser readings and were not replayed from the tree; no claim contradicts the
  screenshots or code.
- **UI and selectors:** `ArchiveStagingSection.tsx:59` has `Select CSV / JSON / .ZIP File(s)`,
  `:228` renders `Staged Files ({stagedArchives.length}):`, `:234` has the row classes
  `flex items-center justify-between`, and `:244` has the name classes
  `font-medium min-w-0 break-words` with `title={arch.fileName}`. The Getting Started labels used
  in the flow (`Use My Workspace`, `Use Rabbit`, `Import my records`, `Finish and open Import`)
  and the `External Platform Importer`, `Animals & Ancestors`, `Isolated Species Detected`, and
  merge-button strings exist in the current components. Current line numbers moved after
  `09369cbbe`; the cited 166-168 lines match that commit.
- **Scope and next step:** commit `05d3b595b` changed docs and screenshots only, with no app code,
  test, gate, deploy file, workflow, prompt, budget, ceiling, decision row, keeper data or wire
  entry; the missing file is the `LANDED.md` omission above. `docs/plans/workorder-after-tag-tidy.yaml`
  exists with all rows still `[TODO]`, and `git ls-remote --tags origin` shows no
  `0.1.0-alpha.3` or V3 tag, so the after-tag tidy and tag claim match.

### Notes (not counted as breaks)

- **Current checks:** all five commands named on the page exist in `package.json`.
  `npm run check:doc-claims` currently exits 1 on two unrelated path claims in
  `docs/agent/rules/COVERAGE.md` for absent `docs/agent/COVERAGE_DARK_LINES.md`; the source page
  says the checks ran on its branch and its `LANDED.md` entry records PASS at landing, so this is
  a current-tree issue outside this page, not a break in the page.
- **Same commit, two builds:** `docs/agent/state/release-walk-at-tip-2026-12-16.md:25-28,206-209`
  records a local build on `ddfc3b6f` with base `/` and entry `assets/index-BUTE0TMs.js` built
  15:48:58.473Z, while this page records the live `/A3-5/` preview entry
  `assets/index-BCQOBTtQ.js` built 15:50:03.764Z. Both can be true for different base paths; no
  break.
- **Existing README rows:** both existing source-page rows repeat the live readings and do not
  mention the `LANDED.md` row; this read-only job did not edit them, matching the earlier
  fresh-eyes read convention.

## PART 2 — FOR AI / DEVELOPERS

**Basis.** Fresh `origin/main` `1113b2c7007729cf117fb547584f96e6d6cbf4f7` (`1113b2c70`), fetched
2026-12-17. Source page 93 lines (78 non-blank, 7,280 bytes), blob
`941d1f8b7baa17a619c35bcd1f23033dff573f1f`; only commit `05d3b595b`
(2026-12-16T16:03:53Z), parent `7938bb84a78c1b059ef8e96c7ae638cf10021466`. Read-only on the source
page. Changed files for this job: this findings page and one row in each of `docs/README.md` and
`docs/agent/README.md`. No source page, code, copy, gate, script, test or workflow changed.

**Evidence read.** `docs/agent/state/import-file-name-live-2026-12-16.md`; commits `05d3b595b`,
`d38afa100`, `b9932f8e4`, `7938bb84a`, `09369cbbe`, `ddfc3b6f`, `6653d009`, `1f07c980`;
`docs/agent/team/LANDED.md`; `docs/README.md`; `docs/agent/README.md`;
`docs/screenshots/import-file-name-live-2026-12-16/*.png`; `src/components/external-importer/ArchiveStagingSection.tsx`;
`src/components/external-importer/ImportCommitSection.tsx`;
`src/components/external-importer/ImportPreviewSection.tsx`;
`src/components/external-importer/ExternalImporterHeader.tsx`;
`src/components/GettingStartedScreen.tsx`; `docs/plans/workorder-after-tag-tidy.yaml`;
`docs/agent/state/release-walk-at-tip-2026-12-16.md`; `docs/agent/rules/COVERAGE.md`;
`package.json`; live `https://askkim.github.io/A3-5/build.json` and `index.html`; the reusable
shape at `https://raw.githubusercontent.com/AskKim/buffy/main/agent/IDLE_WORK_SHAPES.md`.

**Commands and probes.**

| Check | Result |
| --- | --- |
| Work shape fetch | `https://raw.githubusercontent.com/AskKim/buffy/main/agent/IDLE_WORK_SHAPES.md` HTTP 200, 13,510 bytes (123 lines) |
| `wc -l -c`, non-blank count, `git hash-object` on source page | 93 lines, 78 non-blank, 7,280 bytes, blob `941d1f8b7baa17a619c35bcd1f23033dff573f1f` |
| `git log --follow --format='%H %cI %s'` on source page | only `05d3b595b` (2026-12-16T16:03:53Z), parent `7938bb84a` |
| `git show --name-status 05d3b595b` | 8 files: `docs/README.md`, `docs/agent/README.md`, source page, `docs/agent/team/LANDED.md`, 4 PNGs |
| Landing chain | `d38afa100` merges main into branch; `b9932f8e4` merges `queue-1797437061221-d38afa1` into main; both descendants; landing diff 8 files |
| Fix commit probe | `09369cbbe` subject matches; at that commit `ArchiveStagingSection.tsx:166-168` has `min-w-0 break-words` and `title={arch.fileName}`; ancestor checks for `ddfc3b6f` and `6653d009` true |
| Live preview probe | `build.json` HTTP 200: `assets/index-9n4lG_2v.js`, `0.1.0-alpha.3`, `builtAt: 2026-12-17T18:08:50.048Z`, `commit: 1f07c980`, `dev: false`; `index.html` has that entry and `/boot/guard.js` |
| Screenshot probe | 4 PNGs exist; `file` gives 390 × 844 for `live-390-*` and 1280 × 900 for `live-1280-*`; visual read of all four matches names, byte counts, review counts, Rabbit label, wrapped/one-line names and Merge button |
| Selector and label probe | `ArchiveStagingSection.tsx:59,228,234,244`; Getting Started labels in `GettingStartedScreen.tsx:614,661`; `External Platform Importer` at `ExternalImporterHeader.tsx:28`; `Isolated Species Detected` at `ImportPreviewSection.tsx:152`; `Animals & Ancestors` and merge-button strings in importer components/tests |
| Existing README rows | `docs/README.md:224`; `docs/agent/README.md:123` |
| Next-step probes | `workorder-after-tag-tidy.yaml` has all rows `[TODO]`; `git ls-remote --tags origin` has no tags (no `0.1.0-alpha.3`/V3 tag) |
| Current check probe | `npm run check:doc-claims` exits 1 on two `docs/agent/rules/COVERAGE.md` path claims for absent `docs/agent/COVERAGE_DARK_LINES.md`; unrelated to this source page; scripts `audit:docs`, `verify:agent-doc-links`, `verify:gates` exist in `package.json` |
| Standing checks on this findings branch | `npm run audit:docs -- --check`, `npm run verify:agent-doc-links`, `git diff --check`; results in the landing report |

**Line-by-line coverage.**

| Lines | Checked | Result |
| --- | --- | --- |
| 1-10 | SPDX, title, Last-Edited, Chat, Branch, Base, Screenshots link | Header, branch, base commit and screenshot folder link match; no break |
| 12-28 | PASS result, live bundle/commit/build/version, fix ancestry, timing and earlier build | Historical readings supported by commit history, screenshots and current live probe moving on; no contradiction |
| 30-40 | Fresh origin, Getting Started flow, two invented files, review labels and Merge button | UI strings and screenshots match; no fixture path claimed; no break |
| 42-63 | Readings table and four screenshot links | Dimensions, visible filenames/sizes/counts/labels and wrapping match screenshots; pixel readings are historical, not replayed; no break |
| 63-74 | Live URL/build, fix ancestry, browser/protocol method, no local build | Build/commit facts and fix diff match; browser protocol method is historical, not replayed; no break |
| 75-84 | Walk timestamps, earlier build, measurement method and selectors | Historical times not replayed; selectors and classes exist in the component; no break |
| 85-89 | Files touched and scope exclusions | Break 1: omits `docs/agent/team/LANDED.md`; scope exclusions and no-wire claim match |
| 90-93 | Checks and next exact step | All named commands exist; after-tag tidy all TODO and no V3 tag; no break |

**Checks for this findings page.** `npm run audit:docs -- --check`,
`npm run verify:agent-doc-links` and `git diff --check` run on this branch before landing; results
are in the landing report. Only this findings page and the two README rows were added; the source
state page, code, copy, gates, scripts and workflows were not edited.

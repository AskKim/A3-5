SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State page — staged file names proved on the live preview, 2026-12-16

**Last-Edited Timestamp:** 2026-12-17
**Chat:** Freebuff (this chat)
**Branch:** `docs/import-file-name-live-2026-12-16`
**Base:** fresh `origin/main` at `7938bb84a` (fetched 2026-12-16)
**Screenshots:** [`../../screenshots/import-file-name-live-2026-12-16/`](../../screenshots/import-file-name-live-2026-12-16/)

## PART 1 — FOR HUMANS

**Result: PASS on the live preview at 390 × 844 and 1280 × 900.**

The live app at `https://askkim.github.io/A3-5/` loaded keeper bundle
**`assets/index-BCQOBTtQ.js`**, commit **`ddfc3b6f`**, built
**2026-12-16T15:50:03.764Z** (`dev: false`, app version `0.1.0-alpha.3`). Today's file-name
fix `09369cbbe` is an ancestor of that build. The final fresh-profile walks opened at
**2026-12-16T15:54:03.818Z** (390) and **2026-12-16T15:54:31.940Z** (1280), and the page
loaded `/A3-5/assets/index-BCQOBTtQ.js`. The preview was not stale for these readings.

Note on timing: an earlier fresh open at 2026-12-16T15:38:43.936Z returned
`assets/index-UPI9HEnw.js`, commit `6653d009`, built `2026-12-16T15:32:56.371Z` (which also
includes `09369cbbe`). The live preview changed to `assets/index-BCQOBTtQ.js` at
15:50:03Z while the first walk was running, so the browser origin was cleared again and both
fresh-profile walks were repeated on `ddfc3b6f`; the screenshots and readings below are from
that final build.

### What was staged

- Fresh browser origin: `Storage.clearDataForOrigin` for `https://askkim.github.io` (all
  storage), `Network.clearBrowserCache`, then a fresh Getting Started flow:
  `Use My Workspace` → `Use Rabbit` → `Import my records` → `Finish and open Import`.
- In section 2B, `External Platform Importer`, pressed `Select CSV / JSON / .ZIP File(s)` and
  staged two invented files together: `imp622-good-herd-2026-12-15.csv` (274 B, 2 rows:
  Juniper `IMP-101`, Clover `IMP-102`) and `imp622-good-herd-2026-12-16.csv` (186 B, 1 row:
  Willow `IMP-103`), all Rabbit.
- Review showed `Staged Files (2):`, `Animals & Ancestors` `3`, and the commit button
  `Merge 3 Animals Into This App`.

### Readings

| Width | Viewport and document width | Staged row height | Name block | Name wrap and full name | Remove | Merge | Result |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 390 × 844 | `innerWidth` 390; `documentElement.clientWidth` 380 = `scrollWidth` 380; `body.scrollWidth` 380. No horizontal overflow (10 px classic scrollbar gutter) | Row 1 **65 px**, row 2 **64 px** (both 304 px wide) | **98.2 × 48 px**; three line rects 88.9, 90.0 and 35.4 px wide | Three wrapped lines; `scrollWidth` 98 = `clientWidth` 98, `scrollHeight` 48 = `clientHeight` 48; computed `overflow: visible`, `text-overflow: clip`, `overflow-wrap: break-word`; no `...`; `title` holds the full name | 30 × 30 px, enabled, visible; centre hit-test true on both rows when scrolled into view | **306 × 44 px**, enabled, in viewport at y 494.8, centre hit-test true | PASS |
| 1280 × 900 | `innerWidth` 1280; `documentElement.clientWidth` 1270 = `scrollWidth` 1270; `body.scrollWidth` 1270. No horizontal overflow (10 px classic scrollbar gutter) | Row 1 **47 px**, row 2 **46 px** (both 1170 px wide) | **214.3 × 16 px** (row 1), **213.9 × 16 px** (row 2) | One line each (line rects 214.3 × 15 and 213.9 × 15); `scrollWidth` 214 = `clientWidth` 214, `scrollHeight` 16 = `clientHeight` 16; computed `overflow: visible`, `text-overflow: clip`, `overflow-wrap: break-word`; full name shown; `title` holds the full name | 30 × 30 px, enabled, visible; centre hit-test true on both rows | **1172 × 44 px**, enabled, in viewport at y 616.2, centre hit-test true | PASS |

At 390 the same-prefix names wrap onto three lines instead of ending in `...`; both rows stay
inside the page width and both Remove buttons and the 44 px Merge button are reachable after
scrolling. At 1280 both names stay on one line and are fully shown. The page has no horizontal
overflow at either width.

### Screenshots

- [`live-390-staged-rows.png`](../../screenshots/import-file-name-live-2026-12-16/live-390-staged-rows.png) — both wrapped names and Remove buttons at 390 × 844.
- [`live-390-merge-offered.png`](../../screenshots/import-file-name-live-2026-12-16/live-390-merge-offered.png) — `Merge 3 Animals Into This App` at 390 × 844.
- [`live-1280-staged-rows.png`](../../screenshots/import-file-name-live-2026-12-16/live-1280-staged-rows.png) — both names on one line at 1280 × 900.
- [`live-1280-merge-offered.png`](../../screenshots/import-file-name-live-2026-12-16/live-1280-merge-offered.png) — `Merge 3 Animals Into This App` at 1280 × 900.

## PART 2 — FOR AI / DEVELOPERS

- **Live URL and build:** `https://askkim.github.io/A3-5/`; `build.json` served on
  2026-12-16 after the preview refresh: `entry: assets/index-BCQOBTtQ.js`,
  `appVersion: 0.1.0-alpha.3`, `builtAt: 2026-12-16T15:50:03.764Z`, `commit: ddfc3b6f`,
  `dev: false`; script tags `/A3-5/assets/index-BCQOBTtQ.js` and `/A3-5/boot/guard.js`.
- **Fix ancestry:** `git merge-base --is-ancestor 09369cbbe ddfc3b6f` returned true; the fix is
  `09369cbbe fix(import): wrap staged file names so same-prefix files stay readable`, touching
  `src/components/external-importer/ArchiveStagingSection.tsx:166-168` (`min-w-0 break-words`
  and `title={arch.fileName}`).
- **Browser:** cloud full browser tab, fresh origin storage/cache, desktop scrollbar visible
  (hence `clientWidth` 380 at a 390 px viewport and 1270 at a 1280 px viewport; `scrollWidth`
  equals `clientWidth` at both widths). Playwright attached to the live tab; files staged through
  the real `Select CSV / JSON / .ZIP File(s)` file chooser. No local build was used.
- **Walk timestamps:** 390 request started 2026-12-16T15:54:00.810Z, opened 15:54:03.818Z;
  1280 request started 15:54:29.507Z, opened 15:54:31.940Z. The earlier 15:38:43.936Z snapshot
  returned `assets/index-UPI9HEnw.js`, commit `6653d009`, `builtAt` 15:32:56.371Z; the
  preview updated at 15:50:03.764Z and the final walks above were repeated after clearing the
  origin.
- **Measurement method:** `getBoundingClientRect()` on the chain
  `span.font-medium.min-w-0.break-words` → row `div.flex.items-center.justify-between`;
  `Range.getClientRects()` for line count; computed styles for overflow/ellipsis; centre
  `document.elementFromPoint()` for reachability of Remove and Merge; document/body
  `clientWidth` and `scrollWidth` for horizontal overflow.
- **Files touched:** `docs/agent/state/import-file-name-live-2026-12-16.md`, rows in
  `docs/README.md` and `docs/agent/README.md`, 4 PNGs under
  `docs/screenshots/import-file-name-live-2026-12-16/`, and `docs/agent/team/LANDED.md`
  (landing entry `IMPORT-FILE-NAME-LIVE-2026-12-16`). No app code, wording, test, gate,
  deploy file, workflow, prompt, budget, ceiling, decision row or keeper data changed; no wire
  entry signed.
- **Checks:** `npm run audit:docs -- --check`, `npm run verify:agent-doc-links`,
  `npm run check:doc-claims`, `npm run verify:gates` and `git diff --check` run on this branch.
- **Next exact step:** none for this walk; the live preview proved the row at both widths. The
  after-tag tidy work order stays unstarted and the V3 tag remains Kim's call.

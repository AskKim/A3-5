SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State — CSV review one-button fresh-eyes check, 2026-12-16

**Last-Edited Timestamp:** 2026-12-16
**Chat:** Freebuff (this chat)
**Branch:** `check/csv-review-one-button-fresh-eyes-2026-12-16`
**Base:** fresh `origin/main` `a7e9620e5172bd5423483816ebc165d02d082ba0` (`a7e9620e5`)
**Ruling checked:** Bea's 13:02 ruling, Option 1, one commit button
**Fix commit on main:** `daaadbb15d7b391744a15fa26e86f142c8a4ffc1` (`daaadbb15`)
**Verdict page checked (not edited):** [`../TAG_READINESS_2026-12-14.md`](https://github.com/AskKim/buffy/blob/main/agent/archive/state/TAG_READINESS_2026-12-14.md)

## PART 1 — FOR HUMANS

**Result: PASS at 390 × 844 and 1280 × 900. All six CSV review states match Bea's 13:02 ruling. No wording differs. One new test is timing-sensitive when run alone; the full CSV/importer suite passed.**

This was a separate walk on a fresh build. It did not rely on `csv-review-one-button-2026-12-16.md` or its screenshots for the setup, readings or proof.

### Build

| Item | Value |
| --- | --- |
| Fresh `origin/main` at fetch and build | `a7e9620e5172bd5423483816ebc165d02d082ba0` (`a7e9620e5`) |
| Keeper build | `npm run build` passed; `dist/build.json`: `entry: assets/index-C5gby4tb.js`, `appVersion: 0.1.0-alpha.3`, `builtAt: 2026-12-16T20:07:19.182Z`, `commit: a7e9620e`, `dev: false` |
| Bundle name and bytes | `assets/index-C5gby4tb.js`, `378394` bytes |
| Walk | fresh browser context per width; fresh empty Rabbit workspace; fresh `dist/` served from local Vite preview; service workers blocked |

### Ruling check

| Ruling item | Fresh walk result |
| --- | --- |
| One commit button | Yes, in all six states at both widths. |
| `Merge N Animals Into This App` with conflict suffix | Yes. Other-program `Merge 2 Animals Into This App`; own-add `Merge 3 Animals Into This App`; mixed `Merge 4 Animals Into This App`; blank-fill `Merge 3 Animals Into This App`; all-matched `Merge 3 Animals Into This App`; conflict `Merge 4 Animals (1 Conflict Choices Applied) Into This App`. |
| Warning `No new animals will be added: all N animals in this file already match animals in this workspace.` | Yes on blank-fill (`all 3 animals`), all-matched (`all 3 animals`) and conflict (`all 4 animals`). Not shown on other-program, own-add or mixed. |
| Heading `Herd Records Spreadsheet Review` | Yes on all five own-export states. Other-program shows `External Platform Importer`. |
| Badge `This app's own CSV` | Yes on all five own-export states. Other-program shows `Other platforms · CSV · JSON`. |
| No `Blank fields on matched animals will be filled.` line | Yes, absent in all six states at both widths. |
| No `Import N Animals From This Export` button | Yes, absent in all six states at both widths. |
| No `one press` wording | Yes, absent in all six states at both widths. |
| No `Nothing new will be added` wording | Yes, absent in all six states at both widths. |
| Other-programs summary and 2B lines hidden for the app's own file | Yes, hidden in all five own-export states. Shown in the other-program state. |

### State 1 — Other-program new animals (2 new)

- **File:** `other-program.csv`, 7 columns (`Name, Species, Ear Tag, Sex, Weight, Breed, Notes`), 2 rows: `Clover` (`OP-201`) and `Bramble` (`OP-202`).
- **Heading:** `External Platform Importer`
- **Badge:** `Other platforms · CSV · JSON`
- **Other-programs summary:** shown: `Imports other programs’ spreadsheets — Kintracs / ZooEasy / Hutch / Everbreed / CattleMax multi-generation CSV/TSV/pipe files (UTF-8, UTF-16, or Windows-1252) — and generic JSON pedigrees. For the app’s own Herd Records Spreadsheet (.CSV), use Import Herd Roster (.CSV) in 2A above.`
- **2B lines:** shown: `2B · Other Platform Spreadsheets & JSON` and `Other programs’ spreadsheets and JSON pedigrees. The app’s own Herd Records Spreadsheet (.CSV) is imported in 2A above.`
- **Warning:** none.
- **Own-export sentence:** not shown.
- **Buttons:** `Open species list` (aria-label), `Add Another File (#2)`, `Download Starter CSV Template`, `Clear Staged Files`, `Remove other-program.csv` (aria-label), `Review Active / Archived (2 animals)`, `Inspect CSV file & detected columns (1 table)`, `Merge 2 Animals Into This App`.
- **Commit buttons:** 1 — `Merge 2 Animals Into This App`.
- **Receipt:** `Import receipt — Spreadsheet & JSON Pedigree Importer` / `Came in: 2 animal rows from a 2-row file.` / `Already in your herd: 0 matched existing animals.` / `New animals added: 2.` / `Left out: 0 rows — every row had an animal name or ear tag.` / `Close Receipt`.

### State 2 — App's own export, new animals (3 new)

- **File:** `own-add.csv`, 41 headers from `exportAnimalsCsv`, 3 rows: `Juniper` (`SB-101`), `Maple` (`SB-102`), `Willow` (`SB-103`).
- **Heading:** `Herd Records Spreadsheet Review`
- **Badge:** `This app's own CSV`
- **Other-programs summary:** hidden.
- **2B lines:** hidden.
- **Warning:** none.
- **Own-export sentence:** `This file is the app's own herd roster export. Use Merge 3 Animals Into This App below; the column list is still here if you want to check it.`
- **Buttons:** `Open species list` (aria-label), `Add Another File (#2)`, `Download Starter CSV Template`, `Clear Staged Files`, `Remove own-add.csv` (aria-label), `View 41 columns`, `Review Active / Archived (3 animals)`, `Inspect CSV file & detected columns (1 table)`, `Merge 3 Animals Into This App`.
- **Commit buttons:** 1 — `Merge 3 Animals Into This App`.
- **Receipt:** `Import receipt — Spreadsheet & JSON Pedigree Importer` / `Came in: 3 animal rows from a 3-row file.` / `Already in your herd: 0 matched existing animals.` / `New animals added: 3.` / `Left out: 0 rows — every row had an animal name or ear tag.` / `Close Receipt`.

### State 3 — Mixed add and update (3 matched + 1 new)

- **Files:** base `own-mixed-base.csv` (3 animals) imported and committed first; target `own-mixed.csv` (4 rows, adds `Hazel` `SB-104`).
- **Heading:** `Herd Records Spreadsheet Review`
- **Badge:** `This app's own CSV`
- **Other-programs summary:** hidden.
- **2B lines:** hidden.
- **Warning:** none.
- **Matched line:** `Matched 3 existing animals already in this workspace with zero data contradictions — importing will add 1 new animal and fill any blank fields, pedigree links, logs, and photos on the matched animals.`
- **Own-export sentence:** `This file is the app's own herd roster export. Use Merge 4 Animals Into This App below; the column list is still here if you want to check it.`
- **Buttons:** `Open species list` (aria-label), `Add Another File (#2)`, `Download Starter CSV Template`, `Clear Staged Files`, `Remove own-mixed.csv` (aria-label), `View 41 columns`, `Review Active / Archived (4 animals)`, `Inspect CSV file & detected columns (1 table)`, `Merge 4 Animals Into This App`.
- **Commit buttons:** 1 — `Merge 4 Animals Into This App`.
- **Receipt:** `Import receipt — Spreadsheet & JSON Pedigree Importer` / `Came in: 4 animal rows from a 4-row file.` / `Already in your herd: 3 matched existing animals.` / `New animal added: 1.` / `Left out: 0 rows — every row had an animal name or ear tag.` / `Close Receipt`.

### State 4 — Blank-fill update (3 matched, 0 new)

- **Files:** base `own-fill-base.csv` (3 animals with blank cage, breeder, owner, notes and registration) imported and committed first; target `own-fill-update.csv` (same 3 animals with those fields filled).
- **Heading:** `Herd Records Spreadsheet Review`
- **Badge:** `This app's own CSV`
- **Other-programs summary:** hidden.
- **2B lines:** hidden.
- **Warning:** `No new animals will be added: all 3 animals in this file already match animals in this workspace.`
- **Matched line:** none.
- **Blank-fields line:** absent.
- **Own-export sentence:** `This file is the app's own herd roster export. Use Merge 3 Animals Into This App below; the column list is still here if you want to check it.`
- **Buttons:** `Open species list` (aria-label), `Add Another File (#2)`, `Download Starter CSV Template`, `Clear Staged Files`, `Remove own-fill-update.csv` (aria-label), `View 41 columns`, `Review Active / Archived (3 animals)`, `Inspect CSV file & detected columns (1 table)`, `Merge 3 Animals Into This App`.
- **Commit buttons:** 1 — `Merge 3 Animals Into This App`.
- **Receipt:** `Import receipt — Spreadsheet & JSON Pedigree Importer` / `Came in: 3 animal rows from a 3-row file.` / `Already in your herd: 3 matched existing animals.` / `New animals added: 0.` / `Left out: 0 rows — every row had an animal name or ear tag.` / `Close Receipt`.

### State 5 — All matched, no change (3 matched)

- **Files:** base `own-all-matched.csv` (3 animals) imported and committed first; target `own-all-matched-again.csv` (identical 3 rows).
- **Heading:** `Herd Records Spreadsheet Review`
- **Badge:** `This app's own CSV`
- **Other-programs summary:** hidden.
- **2B lines:** hidden.
- **Warning:** `No new animals will be added: all 3 animals in this file already match animals in this workspace.`
- **Matched line:** none.
- **Own-export sentence:** `This file is the app's own herd roster export. Use Merge 3 Animals Into This App below; the column list is still here if you want to check it.`
- **Buttons:** `Open species list` (aria-label), `Add Another File (#2)`, `Download Starter CSV Template`, `Clear Staged Files`, `Remove own-all-matched-again.csv` (aria-label), `View 41 columns`, `Review Active / Archived (3 animals)`, `Inspect CSV file & detected columns (1 table)`, `Merge 3 Animals Into This App`.
- **Commit buttons:** 1 — `Merge 3 Animals Into This App`.
- **Receipt:** `Import receipt — Spreadsheet & JSON Pedigree Importer` / `Came in: 3 animal rows from a 3-row file.` / `Already in your herd: 3 matched existing animals.` / `New animals added: 0.` / `Left out: 0 rows — every row had an animal name or ear tag.` / `Close Receipt`.

### State 6 — Changed-value conflict (4 matched, 1 animal · 2 fields)

- **Files:** base `own-conflict-base.csv` (4 animals; `Hazel` `SB-104` weight `8 lb 4 oz` / `3742` g, cage `Barn A`) imported and committed first; target `own-conflict-update.csv` (`Hazel` weight `8 lb 10 oz` / `3912` g, cage `Barn B`).
- **Heading:** `Herd Records Spreadsheet Review`
- **Badge:** `This app's own CSV`
- **Other-programs summary:** hidden.
- **2B lines:** hidden.
- **Conflict heading:** `Preexisting Animal Contradictions Detected (1 animal · 2 fields)`
- **Warning:** `No new animals will be added: all 4 animals in this file already match animals in this workspace.`
- **Matched line:** none.
- **Own-export sentence:** `This file is the app's own herd roster export. Use Merge 4 Animals Into This App below; the column list is still here if you want to check it.`
- **Buttons:** `Open species list` (aria-label), `Add Another File (#2)`, `Download Starter CSV Template`, `Clear Staged Files`, `Remove own-conflict-update.csv` (aria-label), `View 41 columns`, `Review Active / Archived (4 animals)`, `Keep All Current`, `Use All Incoming`, `Hazel (SB-104) Rabbit · Matched by ID · 2 conflicts`, `All Current`, `All Incoming`, `Current in App 8 lb 4 oz`, `Incoming Import 8 lb 10 oz`, `Current in App Barn A`, `Incoming Import Barn B`, `Inspect CSV file & detected columns (1 table)`, `Merge 4 Animals (1 Conflict Choices Applied) Into This App`.
- **Commit buttons:** 1 — `Merge 4 Animals (1 Conflict Choices Applied) Into This App`.
- **Receipt:** `Import receipt — Spreadsheet & JSON Pedigree Importer` / `Came in: 4 animal rows from a 4-row file.` / `Already in your herd: 4 matched existing animals.` / `New animals added: 0.` / `Left out: 0 rows — every row had an animal name or ear tag.` / `Close Receipt`.

### Errors

- `pageErrors: []` at both widths in all six states.
- The only console error at each width was the preview-host-injected Cloudflare beacon blocked by the app's CSP:
  `Loading the script 'https://static.cloudflareinsights.com/beacon.min.js/vce701823e78c4301a35b7e07294d87301792088814092' violates the following Content Security Policy directive: "script-src 'self' ... 'wasm-unsafe-eval'".`
  The matching `requestfailed` was that same URL with `csp`. No app console error or failed app request was seen.

### Tests

- Read the new tests in `src/components/__tests__/externalImporterPanel.deep.render.test.tsx`, `src/components/__tests__/hubImportsPanel.render.test.tsx` and `src/domain/__tests__/csvSelfExportRoundTrip.test.ts`. They assert the own-file heading and badge, the own-export sentence pointing to the bottom Merge button, no `From This Export`, no `one press`, exactly one commit button, the conflict suffix, the exact `No new animals will be added` warning, no `Nothing new will be added`, and the hidden other-programs summary and 2B lines.
- Ran 52 CSV/importer test files: `Test Files 52 passed (52)`, `Tests 580 passed (580)`. This includes `externalImporterPanel.deep.render.test.tsx` (32 tests), `hubImportsPanel.render.test.tsx` (8 tests) and `csvSelfExportRoundTrip.test.ts` (12 tests).
- **Timing-sensitive test:** `hubImportsPanel.render.test.tsx` failed twice when run alone at line 208, `expect(screen.queryByText(/2B · Other Platform Spreadsheets/i)).toBeNull()`, because the 2B heading was still present when the assertion ran. A temporary copy with `await waitFor(() => expect(screen.queryByText(/2B · Other Platform Spreadsheets/i)).toBeNull())` passed, and the same test passed in the full 52-file run. The browser walk confirms the 2B heading is hidden for the app's own file. This is a test timing issue, not a wording mismatch.

### Screenshots

All 36 PNGs are under `docs/screenshots/csv-review-one-button-fresh-eyes-2026-12-16/`:

| State | 390 × 844 | 1280 × 900 |
| --- | --- | --- |
| Other-program new | [`top`](../../screenshots/csv-review-one-button-fresh-eyes-2026-12-16/390-other-add-top.png), [`button`](../../screenshots/csv-review-one-button-fresh-eyes-2026-12-16/390-other-add-button.png), [`receipt`](../../screenshots/csv-review-one-button-fresh-eyes-2026-12-16/390-other-add-receipt.png) | [`top`](../../screenshots/csv-review-one-button-fresh-eyes-2026-12-16/1280-other-add-top.png), [`button`](../../screenshots/csv-review-one-button-fresh-eyes-2026-12-16/1280-other-add-button.png), [`receipt`](../../screenshots/csv-review-one-button-fresh-eyes-2026-12-16/1280-other-add-receipt.png) |
| Own export new | [`top`](../../screenshots/csv-review-one-button-fresh-eyes-2026-12-16/390-own-add-top.png), [`button`](../../screenshots/csv-review-one-button-fresh-eyes-2026-12-16/390-own-add-button.png), [`receipt`](../../screenshots/csv-review-one-button-fresh-eyes-2026-12-16/390-own-add-receipt.png) | [`top`](../../screenshots/csv-review-one-button-fresh-eyes-2026-12-16/1280-own-add-top.png), [`button`](../../screenshots/csv-review-one-button-fresh-eyes-2026-12-16/1280-own-add-button.png), [`receipt`](../../screenshots/csv-review-one-button-fresh-eyes-2026-12-16/1280-own-add-receipt.png) |
| Mixed add and update | [`top`](../../screenshots/csv-review-one-button-fresh-eyes-2026-12-16/390-mixed-update-top.png), [`button`](../../screenshots/csv-review-one-button-fresh-eyes-2026-12-16/390-mixed-update-button.png), [`receipt`](../../screenshots/csv-review-one-button-fresh-eyes-2026-12-16/390-mixed-update-receipt.png) | [`top`](../../screenshots/csv-review-one-button-fresh-eyes-2026-12-16/1280-mixed-update-top.png), [`button`](../../screenshots/csv-review-one-button-fresh-eyes-2026-12-16/1280-mixed-update-button.png), [`receipt`](../../screenshots/csv-review-one-button-fresh-eyes-2026-12-16/1280-mixed-update-receipt.png) |
| Blank-fill update | [`top`](../../screenshots/csv-review-one-button-fresh-eyes-2026-12-16/390-fill-update-top.png), [`button`](../../screenshots/csv-review-one-button-fresh-eyes-2026-12-16/390-fill-update-button.png), [`receipt`](../../screenshots/csv-review-one-button-fresh-eyes-2026-12-16/390-fill-update-receipt.png) | [`top`](../../screenshots/csv-review-one-button-fresh-eyes-2026-12-16/1280-fill-update-top.png), [`button`](../../screenshots/csv-review-one-button-fresh-eyes-2026-12-16/1280-fill-update-button.png), [`receipt`](../../screenshots/csv-review-one-button-fresh-eyes-2026-12-16/1280-fill-update-receipt.png) |
| All matched | [`top`](../../screenshots/csv-review-one-button-fresh-eyes-2026-12-16/390-all-matched-top.png), [`button`](../../screenshots/csv-review-one-button-fresh-eyes-2026-12-16/390-all-matched-button.png), [`receipt`](../../screenshots/csv-review-one-button-fresh-eyes-2026-12-16/390-all-matched-receipt.png) | [`top`](../../screenshots/csv-review-one-button-fresh-eyes-2026-12-16/1280-all-matched-top.png), [`button`](../../screenshots/csv-review-one-button-fresh-eyes-2026-12-16/1280-all-matched-button.png), [`receipt`](../../screenshots/csv-review-one-button-fresh-eyes-2026-12-16/1280-all-matched-receipt.png) |
| Changed-value conflict | [`top`](../../screenshots/csv-review-one-button-fresh-eyes-2026-12-16/390-conflict-update-top.png), [`button`](../../screenshots/csv-review-one-button-fresh-eyes-2026-12-16/390-conflict-update-button.png), [`receipt`](../../screenshots/csv-review-one-button-fresh-eyes-2026-12-16/390-conflict-update-receipt.png) | [`top`](../../screenshots/csv-review-one-button-fresh-eyes-2026-12-16/1280-conflict-update-top.png), [`button`](../../screenshots/csv-review-one-button-fresh-eyes-2026-12-16/1280-conflict-update-button.png), [`receipt`](../../screenshots/csv-review-one-button-fresh-eyes-2026-12-16/1280-conflict-update-receipt.png) |

### Files touched and scope

This page, 36 screenshots under `docs/screenshots/csv-review-one-button-fresh-eyes-2026-12-16/`, and the two README index rows. `docs/agent/TAG_READINESS_2026-12-14.md` was not edited and no verdict was changed. No app code, test, wording, decision row or wire entry was changed.

## PART 2 — FOR AI / DEVELOPERS

- **Build and base:** branch cut from fresh `origin/main` `a7e9620e5172bd5423483816ebc165d02d082ba0` (`a7e9620e5`). `npm run build` exited 0. `dist/build.json`:
  `{"entry":"assets/index-C5gby4tb.js","appVersion":"0.1.0-alpha.3","builtAt":"2026-12-16T20:07:19.182Z","commit":"a7e9620e","dev":false}`;
  `stat` reported `378394` bytes for `dist/assets/index-C5gby4tb.js`. The fresh `dist/` was served by local Vite preview on port 3016.
- **Walk method:** Playwright Chromium via the cloud browser, one fresh `browser.newContext({ viewport, storageState: { cookies, origins: [] } })` per width. The storage state carried only the preview auth cookie, so app storage started empty. Onboarding was `Use My Workspace` → `Use Rabbit` → `Import my records` → `Finish and open Import`, giving an empty Rabbit workspace. Own-export files were picked through the 2A `Import Herd Roster (.CSV)` input (`input[type=file]` index 3); the other-program file was picked through the 2B `Select CSV / JSON / .ZIP File(s)` input (index 4). For mixed, blank-fill, all-matched and conflict, the base own-export CSV was imported and committed, the receipt was closed, then the target file was staged. Invented CSVs were generated with `exportAnimalsCsv` for the own-export states; the other-program CSV was a 7-column file. Temporary files were removed before commit.
- **Exact values:** recorded in PART 1 for each state. All six states had one commit button; no `Import N Animals From This Export`, no `one press`, no `Nothing new will be added`, and no `Blank fields on matched animals will be filled.` line. All five own-export states hid the other-programs summary and both 2B lines; the other-program state showed them.
- **Errors (both widths, all states):** `pageErrors: []`; `consoleErrors` had one CSP violation from the preview host's injected `https://static.cloudflareinsights.com/beacon.min.js/vce701823e78c4301a35b7e07294d87301792088814092`; `requestfailed` had that same URL with `csp`. No app console error or failed app request was seen.
- **CSV/importer tests:** `npx vitest run` on 52 CSV/importer test files passed: `Test Files 52 passed (52)`, `Tests 580 passed (580)`. The new tests read: `externalImporterPanel.deep.render.test.tsx` (32 tests), `hubImportsPanel.render.test.tsx` (8 tests), `csvSelfExportRoundTrip.test.ts` (12 tests). Isolated `npx vitest run src/components/__tests__/hubImportsPanel.render.test.tsx -t "hides the 2B lines"` failed twice at line 208 because the 2B heading was still present when the assertion ran; a temporary copy with `await waitFor(() => expect(screen.queryByText(/2B · Other Platform Spreadsheets/i)).toBeNull())` passed, and the same test passed in the full 52-file run. The browser walk confirms the 2B heading is hidden for the app's own file.
- **Checks:** `npm run audit:docs -- --check`, `npm run verify:agent-doc-links`, `npm run check:doc-claims`, `npm run verify:gates` and `git diff --check` all passed.
- **Files touched:** `docs/agent/state/csv-review-one-button-fresh-eyes-2026-12-16.md`, 36 PNGs under `docs/screenshots/csv-review-one-button-fresh-eyes-2026-12-16/`, and rows in `docs/README.md` and `docs/agent/README.md`. No app code, test, gate, deploy file, decision row, verdict or `TAG_READINESS` file changed; no wire entry signed.
- **Next exact step:** none.

SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Import row-fold conflict words — 2026-12-23

**Last-Edited Timestamp:** 2026-12-23
**Job:** `IMPORT-ROW-FOLD-CONFLICT-WORDS-1` from `AskKim/staging` `plans/workorder-import-row-fold-conflict-words.yaml` at staging commit `018ad5b6b`; claim `claims/freebuff-b817bfa267a888f20c373f7a.md` at staging commit `7440fe3cf72f2a3a2922e3ea290ef4acdfc97ec4`. Follows the worst failure in `docs/agent/state/ERROR-MESSAGES-2026-12-23.md`.
**Base:** fresh `AskKim/A3-5` `origin/main` `1c05cc5cd`; code commit `959983416` (`ImportReviewSection.tsx`, with `KNOWLEDGE_BASE.md` refreshed by the commit hook).
**Build walked:** keeper build from that tree, `dist/build.json`: entry `assets/index-CTT7sZGZ.js`, `builtAt` `2026-12-23T01:46:42.721Z`, `commit` `95998341`, `appVersion` `0.1.0-alpha.4`, `dev: false`; PWA precache `125 entries` / `4650.59 KiB`. Served at loopback `http://127.0.0.1:3031/`. Landed by merge `58dc51172`; this build is the pre-merge tree.
**Browser:** Playwright headless Chromium, fresh browser context for every case at every width. 390 × 844: Android phone UA, touch on, mobile on, DPR 2. 1280 × 900: desktop viewport, DPR 1. Each run started on the built app, finished Getting Started on an empty Rabbit workspace, and recorded 0 console errors and 0 page errors.

## PART 1 — FOR HUMANS

**Short answer:** the duplicate-row card now says the two rows in the file disagree and never says the app holds those values. A real clash with a saved animal still says `Preexisting Animal Contradictions Detected` and `Current in App`.

**Where `preview.conflicts` is built:** `src/domain/importers/pedigreeImportEngine.ts:993` (`const conflicts: AnimalImportConflict[] = []`). A saved-animal clash is pushed at `:1003-1012`; a row-to-row fold conflict joins the same list at `:1017`. `mergePedigreeImportPreviews` builds `conflictsByAnimal` at `:1168-1178` and returns `conflicts: Array.from(conflictsByAnimal.values())` at `:1206`.

**Can a conflict record tell a file-row fold from a saved-animal clash?** Yes. `AnimalImportConflict.rowFold?: boolean` already exists at `src/domain/importers/conflictResolver.ts:83`; `rowFoldConflict` sets it to `true` at `:449`, and saved-animal conflicts pushed at `pedigreeImportEngine.ts:1003-1012` leave it absent. No model change was needed.

**What changed:** `src/components/external-importer/ImportReviewSection.tsx` only. When every conflict in the card is a row fold (`allConflictsAreRowFolds`, line 71), the title, helper, top bulk buttons and per-animal bulk buttons use the file-row words. Each row-fold card uses `First Row in File` / `Second Row in File` for its two sides; saved-animal cards keep `Current in App` / `Incoming Import`. `Combine Both` is unchanged where it exists. A card that has any saved-animal clash keeps the saved-animal title, helper and top bulk buttons; row-fold cards inside it still use the file-row side labels and per-animal buttons.

**Fold words shown (walked):**
- Title: `Two Rows in This File Disagree (1 row pair)` (the count is the number of row-fold pairs; plural is `row pairs`).
- Helper: `Two rows in this file hold different values for the same animal. Pick the row you want to keep for each field below.`
- Top bulk buttons: `Keep First Row` / `Use Second Row`.
- Per-animal bulk buttons: `All First Row` / `All Second Row`.
- Side labels: `First Row in File` / `Second Row in File`.

**Saved-animal clash words (unchanged):** `Preexisting Animal Contradictions Detected (1 animal · 1 field)`, `These animals already exist in this app with different values. Click the value you want to keep for each contradicting field below (or apply a bulk rule).`, `Keep All Current`, `Use All Incoming`, `All Current`, `All Incoming`, `Current in App`, `Incoming Import`.

**Copy read:** the fold copy is recorded here and in the `chats` wire entry for Bea's read before landing. Bea's read is still open; do not wait on it before landing, as with the other keeper-visible words rows.

**Fixtures and setup:**
- `fold.csv`: header `Name,Ear Tag,Sex,Birth Date,Breed,Notes`; two rows for `Breed Choice` (`BC-1`, Doe, 2024-01-01) with breed `New Zealand` in the first row and `Californian` in the second, on an empty Rabbit workspace.
- `clash.csv`: one row for `Clash Choice` (`CC-1`, Doe, 2024-01-01) with breed `Californian`. Before importing, one saved rabbit `Clash Choice` / `CC-1` with breed `New Zealand` was added through `Add Rabbit` → `Save Rabbit`, so the import is a real saved-animal clash.

### Walk table

| Screenshot | Width | Case | What showed |
| --- | --- | --- | --- |
| `fold-conflict-390.png` | 390 × 844 | Two rows in one file, empty workspace | `Two Rows in This File Disagree (1 row pair)`, the fold helper, `Keep First Row` / `Use Second Row`, `All First Row` / `All Second Row`, `Breed`, `FIRST ROW IN FILE` `New Zealand`, `SECOND ROW IN FILE` `Californian`; no `Preexisting`, `Current in App` or `Incoming Import` words; merge button enabled; 0 console/page errors |
| `fold-conflict-1280.png` | 1280 × 900 | Same fold at desktop width | Same fold words and values in the two-column card; 0 console/page errors |
| `saved-clash-390.png` | 390 × 844 | Saved rabbit clash, one row in file | `Preexisting Animal Contradictions Detected (1 animal · 1 field)`, the saved-animal helper, `Keep All Current` / `Use All Incoming`, `All Current` / `All Incoming`, `Breed`, `CURRENT IN APP` `New Zealand`, `INCOMING IMPORT` `Californian`; no fold words; merge button enabled; 0 console/page errors |
| `saved-clash-1280.png` | 1280 × 900 | Same saved clash at desktop width | Same saved-clash words and values; 0 console/page errors |

All four files are in `docs/agent/state/import-row-fold-conflict-words-2026-12-23/`.

![Fold-case conflict card, 390](./import-row-fold-conflict-words-2026-12-23/fold-conflict-390.png)
![Fold-case conflict card, 1280](./import-row-fold-conflict-words-2026-12-23/fold-conflict-1280.png)
![Saved-animal clash card, 390](./import-row-fold-conflict-words-2026-12-23/saved-clash-390.png)
![Saved-animal clash card, 1280](./import-row-fold-conflict-words-2026-12-23/saved-clash-1280.png)

## PART 2 — FOR AI / DEVELOPERS

- **Source anchors:** `src/domain/importers/pedigreeImportEngine.ts:993`, `:1003-1012`, `:1017`, `:1168-1178`, `:1206`; `src/domain/importers/conflictResolver.ts:73-84` (`rowFold?: boolean` at `:83`) and `rowFoldConflict` at `:429-451` (`rowFold: true` at `:449`); `src/components/external-importer/ImportReviewSection.tsx:71` (`allConflictsAreRowFolds`), `:415-431` (title and helper), `:437-441` (top bulk labels), `:503-507` (per-animal bulk labels), `:552-557` (side labels).
- **Observed file inputs:** Import/Export 2B external importer input is index 4 (`.csv,.tsv,.txt,.json,.zip`). Walk fixtures were written outside the repo and removed with the scratch folder.
- **Checks to run before landing:** focused `npx vitest run src/components/__tests__/externalImporterPanel.deep.render.test.tsx` (35/35 pass), `npx tsc --noEmit` (exit 0), `npm run build` (exit 0), `npm run verify:gates` PASS, `npm run verify:landing-tree` PASS, `npm run verify:wire` PASS, `npm run verify:wire-index` PASS, `npm run verify:agent-doc-links` PASS, `npm run audit:docs -- --check` PASS, `npm run preflight:lint` PASS, `git diff --check` PASS. Browser: fold and saved clash at 390 × 844 and 1280 × 900 = 4/4 with 0 console or page errors. Full test suite and `verify:coverage` were not run.
- **Not touched:** no new screen or setting, no dependency, no cap, ceiling, gate, boot lock or deploy file, no prompt or `AGENTS.md` edit, no `AskKim/Pedigree` edit, no new automated test, no model change. App code change limited to `ImportReviewSection.tsx`; docs changes limited to this page, its four screenshots, the three docs index rows (`docs/README.md`, `docs/agent/README.md`, `docs/agent/LIVE_DOCS.txt`) and the `chats` wire entry.

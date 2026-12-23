SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Save twice fast — Add, breeding, weight, import and delete (shape 33) — 2026-12-22

**Last-Edited Timestamp:** 2026-12-22
**Job:** `SHAPE-33-DOUBLE-SAVE-1`, idle shape 33 from `AskKim/buffy` `agent/IDLE_WORK_SHAPES.md`: "Save twice fast; submit the same form twice. Done when no duplicate row appears, or the duplicate is a defect with its check." Look-only job: no app code, test or ceiling changed.
**Base:** fresh `AskKim/A3-5` `origin/main` `441c3c9d78e52eb47d9186f3b34a9a58b32a0961`.
**Keeper build walked:** local `npm run build` (base `/`), entry `assets/index-DeBcePwy.js`, `builtAt` `2026-12-22T17:43:24.881Z`, `commit` `441c3c9d`, `appVersion` `0.1.0-alpha.4`, `dev` `false`, PWA precache 125 entries / 4638.06 KiB, served on loopback `http://127.0.0.1:3001/`. The walk ran on commit `441c3c9d` before merge `46aad3621`.
**Browser:** Playwright 1.65.2, headless Chromium 159. At 390 × 844: Android phone UA, touch on, mobile on, DPR 2. At 1280 × 900: desktop viewport.
**Workspace:** fresh profile per width, seeded through Getting Started with `Add your first animal` (empty Rabbit workspace), then three animals added through Add Rabbit: **Bramble DS-1 (Buck), Clover DS-2 (Doe), Delete Me DL-1 (Doe)**. Baseline Herd `Active (3)`, `Archived (0)`; Import/Export `All Records 3 animals · 0 breedings`.
**Screenshots:** `docs/agent/state/SHAPE-33-DOUBLE-SAVE-2026-12-22/` (12 files).
**Result:** **MET.** No duplicate row appeared for any of the five actions at either width. Each second tap hit either a disabled busy button or the next screen after the first save had finished. No defect id raised.

## PART 1 — FOR HUMANS

### The five actions

| Action | Second tap at 390 × 844 | Second tap at 1280 × 900 | Duplicate row? | Refusal words | Counts before → after (same both widths) |
| --- | --- | --- | --- | --- | --- |
| Add Animal, double tap on `Save Rabbit` (Quick Tap Rabbit, QT-1, Buck) | Gap 16 ms. First tap changed the button to `Saving Rabbit...`, disabled. Second tap hit the same disabled button. | Gap 6 ms. Same disabled `Saving Rabbit...` button. | **No.** QT-1 rows 0 → 1. | None. Busy button only. | Herd `Active (3) → (4)`; Hub `3 → 4 animals · 0 breedings`. Toast `Quick Tap Rabbit (QT-1) saved.` |
| Breeding entry, double tap on `Log Rabbit Breeding` (Bramble × Clover) | Gap 7 ms. First tap saved and cleared the pair; second tap hit the `Import Litter Records Spreadsheet (CSV)` panel, not the button. | Gap 7 ms. First tap saved and cleared the pair; second tap hit the form background, not the button. | **No.** Breeding rows 0 → 1. | None. | Ledger `(0) → (1)`, `Showing 1–1 of 1 breeding records`; Hub `4 animals · 0 → 1 breeding`; tasks `1 → 7`. Toast `Logged Clover × Bramble and scheduled 6 tasks.` |
| Weight entry, double tap on `Save Entry` (Clover, Weight Check, 5.5 lb) | Gap 6 ms. First tap showed `Saving...`, disabled; by the second tap the form had closed and the tap hit the journal section. | Gap 7 ms. First tap showed `Saving...`, disabled; second tap hit the same disabled button. | **No.** Journal `0 → 1 entry`, one `Weight Check` row. | None. Busy button only. | Clover journal `0 → 1 entry`; Herd row Clover shows `5 lb 5 oz`; animals stay 4. Toast `Weight Check logged.` |
| Import, double tap on `Merge 1 Animal Into This App` (same CSV file) | Gap 24 ms. First tap started the import; second tap hit the preview body, not a confirm button. | Gap 10 ms. First tap started the import; second tap hit the preview body, not a confirm button. | **No.** IM-1 rows 0 → 1. | None. | Hub `4 → 5 animals · 1 breeding`; tasks 7; Herd `Active 4 → 5`. Status and receipt words below. |
| Delete, double tap on confirm `Delete its details` (Delete Me, DL-1) | Gap 9 ms. First tap changed the button to `Deleting...`, disabled. Second tap hit the same disabled button. | Gap 6 ms. Same disabled `Deleting...` button. | **No.** One delete; Delete Me active rows 1 → 0. | None. Busy button only. | Herd `Active 5 → 4`, `Archived 0 → 1`; Hub still `5 animals · 1 breeding` (the deleted marker counts there). |

**No console or page errors** appeared in either walk. The total row counts matched the actions: after all five, Herd `Active (4)` holds Bramble, Clover, Import One and Quick Tap Rabbit; `Archived (1)` holds Delete Me; Import/Export reads `5 animals · 1 breeding`, `1 species · 7 tasks`.

### Exact words the keeper saw

- **Add Animal:** busy button `Saving Rabbit...`; success toast `Quick Tap Rabbit (QT-1) saved.`; saved row `Quick Tap Rabbit` `QT-1` `Buck · Active`.
- **Breeding:** success notice `Logged Clover × Bramble and scheduled 6 tasks.`; ledger heading `Rabbit Breeding & Kindling Ledger (1)`; one row `Clover × Bramble · Bred · Inbreeding (COI) 0.00%`, `Bred Dec 22, 2026 · Due Jan 22, 2027`.
- **Weight:** busy button `Saving...`; success toast `Weight Check logged.`; journal heading `Weights & Care Journal (1 entry)` with one row `Weight Check 5 lb 5 oz` and `Dec 22, 2026 · Weight Check`.
- **Import:** busy state showed the preview body; completion status:
  `Spreadsheet or backup file import complete: 1 new animal (0 parent links), 1 weight saved on the animals, 0 breedings, 0 care journal entries. In "double-save-import.csv", 1 birth date could be day or month first and was read month first. Check the birth dates in Edit.`
  Then `Import worked: 1 animal and 1 weight added from Spreadsheet or backup file.` and the receipt:
  `Import receipt — Spreadsheet or backup file` · `Came in: 1 animal row from a 1-row file.` · `Already in your herd: 0 matched existing animals.` · `New animal added: 1.` · `Left out: 0 rows — every row had an animal name or ear tag.`
- **Delete:** busy button `Deleting...`; result notice:
  `Delete Me moved to Deleted. Cleared with it: none. Still linked to its marker: none. Restore to Active brings the row back, but cleared details stay cleared. Backups: Hub → System Backup.`

### One extra test on import

The import confirm uses a React busy state, not the synchronous submit lock the four forms use. In a separate 1280 run, two `element.click()` calls on `Merge 1 Animal Into This App` in the same JavaScript task ran the commit twice: the first added `1 new animal`, the second reported `0 new animals (0 parent links), 0 weights saved` and `Import worked. Every row in this file already exists in your herd.` The final herd held **1** Import One row (`IM-1`). No duplicate row appeared, so this is not a shape 33 defect. A normal fast double click (`dblclick` delay 0) and two mouse clicks back-to-back each produced one completion and one row.

### Screenshots

All files are in `docs/agent/state/SHAPE-33-DOUBLE-SAVE-2026-12-22/`.

| File | Shows |
| --- | --- |
| `01-baseline-herd-390.webp`, `01-baseline-herd-1280.webp` | Baseline herd with 3 animals: Bramble DS-1, Clover DS-2, Delete Me DL-1. |
| `02-add-animal-390.webp`, `02-add-animal-1280.webp` | After double tap on Save Rabbit: Herd `Active (4)`, toast `Quick Tap Rabbit (QT-1) saved.`, one QT-1 row. |
| `03-breeding-390.webp`, `03-breeding-1280.webp` | After double tap on Log Rabbit Breeding: ledger `(1)`, one Clover × Bramble row, notice `Logged Clover × Bramble and scheduled 6 tasks.` |
| `04-weight-390.webp`, `04-weight-1280.webp` | After double tap on Save Entry: `Weights & Care Journal (1 entry)`, one `Weight Check 5 lb 5 oz` row. |
| `05-import-390.webp`, `05-import-1280.webp` | After double tap on Merge 1 Animal Into This App: import complete status, `All Records 5 animals · 1 breeding`. |
| `06-delete-390.webp`, `06-delete-1280.webp` | After double tap on confirm Delete its details: `Delete Me moved to Deleted...` notice. |

![390 × 844: after double tap on Save Rabbit, one Quick Tap Rabbit row and Active (4)](./SHAPE-33-DOUBLE-SAVE-2026-12-22/02-add-animal-390.webp)

![1280 × 900: after double tap on Save Rabbit, four animals with one QT-1 row](./SHAPE-33-DOUBLE-SAVE-2026-12-22/02-add-animal-1280.webp)

![390 × 844: after double tap on Log Rabbit Breeding, one breeding row](./SHAPE-33-DOUBLE-SAVE-2026-12-22/03-breeding-390.webp)

![1280 × 900: after double tap on Save Entry, one weight row](./SHAPE-33-DOUBLE-SAVE-2026-12-22/04-weight-1280.webp)

![390 × 844: after double tap on import confirm, one import completion and 5 animals](./SHAPE-33-DOUBLE-SAVE-2026-12-22/05-import-390.webp)

![1280 × 900: after double tap on delete confirm, the deleted notice](./SHAPE-33-DOUBLE-SAVE-2026-12-22/06-delete-1280.webp)

### Not checked

- Add Animal duplicate ear-number warning and its `Save anyway` answer; breeding quick-add parent names; weight edit/delete; import via the 41-column `Import Herd (.CSV)` door or native JSON/ZIP backup confirm; bulk delete; other species or larger herds.
- A save slow enough to keep the busy button on screen across a human-paced double tap (roughly 100 ms or more). Here every first save finished in under about 20 ms at both widths.

## PART 2 — FOR AI / DEVELOPERS

- **No app code, tests, ceilings or deploy files changed.** This is a look-only shape 33 job; only this page, its 12 screenshots, the docs rows and the wire entry changed.
- **Build and serving:** `npm run build` on `HEAD` `441c3c9d7` (fresh `origin/main`), `dist/build.json` entry `assets/index-DeBcePwy.js`, `builtAt` `2026-12-22T17:43:24.881Z`, `commit` `441c3c9d`, `dev: false`; served by `npx vite preview --port 3001 --host 127.0.0.1`.
- **Seeding:** fresh Chromium context per width; Getting Started → farm `Double Save Farm` → `Keep Rabbit` → `Add your first animal` → `Finish setup`; three Add Rabbit saves (`Bramble`/`DS-1`/Buck, `Clover`/`DS-2`/Doe, `Delete Me`/`DL-1`/Doe) through `[role=dialog] input[id$="-name"]`, `input[id$="-tattoo"]`, sex button, `Save Rabbit`.
- **Double tap/click method:** scroll the control into view, take its centre point, tap (`touchscreen.tap` at 390) or click (`mouse.click` at 1280) once, read the element at that point, tap/click once more at the same point, then read again. The logged gap between taps was 6–24 ms. `elementFromPoint` recorded the tag, text, `disabled` and `aria-busy` of the control now under the point, dialog count, and visible alert/status text. Screens after each action were read by navigating to `/herd/`, `/breeding/`, `/import-export/` or the animal page.
- **Lock and guard anchors:**
  - `packages/engine/src/utils/useAsyncSubmitLock.ts` `createAsyncLockController.run`: synchronous `locked` flag before any React render, `try/finally` release, optional post-settle cooldown.
  - Add Animal: `src/components/AnimalEditorModal.tsx:348` `submitLock = useAsyncSubmitLock({ postSettleCooldownMs: 250 })`; Save button `:2073-2086` disabled and labelled `Saving Rabbit...` while submitting.
  - Breeding: `src/components/breeding/useBreedingBindings.tsx` `breedingSubmitLock = useAsyncSubmitLock({ postSettleCooldownMs: 300 })`; `handleLogSubmit` runs inside `runLocked` and on success clears sire, dam, date, status and quick names; `PairingLoggerSection.tsx:542` disables the submit button on `isSubmitting` or `!canSubmitBreeding`.
  - Weight: `src/components/HerdScreen.tsx:961` `careLogSubmitLock = useAsyncSubmitLock({ postSettleCooldownMs: 250 })`; `submitCareLog` `:1135-1138` runs inside `runLocked`; `src/components/herd/HerdCareJournal.tsx` Save Entry button disabled with `Saving...` while submitting.
  - Import: `src/components/external-importer/useExternalImporterBindings.tsx:827-829` `handleCommit` returns early when `!preview || isImporting`, then `setIsImporting(true)`; `src/components/external-importer/ImportCommitSection.tsx:120` disables the button while importing. This is React state, not the synchronous ref lock; see the same-task probe above. The importer itself matched the row as already present on the second run, so no duplicate row was written.
  - Delete: `src/components/AnimalEditorModal.tsx:2002-2006` `onDeleteAnyway` runs inside `submitLock.runLocked`; `src/components/animalEditor/DeleteAnimalDialog.tsx` renders `Deleting...` and disables both confirm controls while `busy`.
- **Import file:** `/tmp/d1a487/double-save-import.csv`, one data row `Import One,IM-1,Doe,03/04/2023,8.5,,,once`, staged through `Choose files to import` (2B spreadsheet/CSV reader) on the built app.
- **Not touched:** no app source, no test, no ceiling, no `AskKim/Pedigree` change.

### Checks on the final branch tip

- `npm run build` PASS (keeper build walked: entry `assets/index-DeBcePwy.js`, precache 125 entries / 4638.06 KiB).
- Markdown-only gates: `npm run verify:gates` PASS; `npm run preflight:lint` PASS; `node prompts/preflight/uni/scripts/gen-preflight.mjs --check` PASS; `npm run verify:landing-tree` PASS; `npm run verify:wire` PASS; `npm run verify:wire-index` PASS; `npm run verify:agent-doc-links` PASS; `npm run audit:docs -- --check` PASS; `git diff --check` PASS.
- Browser walks: 5 actions × 2 widths = 10/10 checks produced one row and no duplicate; 0 console/page errors after seeding.
- Full test suite and `verify:coverage`: not run (docs-only change, CI-owned outer gate).

**Next job:** none for this shape; no duplicate row appeared and no defect id was raised.

SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State page — the 12-animal tick sheet, 2026-12-14

**Last-Edited Timestamp:** 2026-12-14

## PART 1 — FOR HUMANS

The keeper ticks animals in the herd and asks for a print sheet. She gets one portrait page with a
tick box at the start of each line, the animal as she names it, its number, its date of birth, a blank
about twelve characters wide for the show class and one short ruled line for a note. Twelve animals
fit on a sheet. The page goes through the app's own print preview, so `Print / Save PDF` and the
browser's dialog are the same doors every other printed page uses.

It is a small, finished proof of concept, not a feature with options. The field list sits in one
constant so "let the keeper choose which fields show" is a later edit in one place.

## PART 2 — FOR AI / DEVELOPERS

### The chat and the work

- **Chat:** `f47e041d6fe2508d68439799`, branch `freebuff/f47e041d6fe2508d68439799`.
- **Job:** a printable tick sheet for the animals the keeper selects, 12 to a portrait sheet, built
  through the existing print and PDF path, landed through the merge train.
- **Where it lives:** the herd screen, not the print and report area. The herd already has the
  multi-select and the shared print preview; the report area would need a second animal picker. The
  bulk action bar gains one button, `Tick Sheet (12)`, and the sheet rides `setPreviewDoc`.

### The naming setting, found not invented

`settings.calendarImport.identifierField` is the app's one keeper-controlled setting for how an
animal is named (`Animal name`, `Number / tattoo`, `Full name and number`; Settings → Calendar &
Alarms → "Entries name animals by"). The tick sheet reads it: `name` prints the name, `tattoo` prints
the number, `full` prints `name (number)`. The number column is separate and always prints, which is
the keeper's rule that a field must not vanish. There is no barn-name field in the animal record and
no second naming setting; the printed task list always uses `animal.name`.

### Files touched

- `src/domain/stockSheetPrint.ts` — new pure builder: 12 rows, Letter portrait, 10 mm margin, the
  `workspace-print-*` meta tags and the `pedigree-frame` hook; `STOCK_SHEET_COLUMNS` is the one field
  list, with `number` marked required.
- `src/domain/__tests__/stockSheetPrint.test.ts` — 12 rows and 12 tick boxes, the naming setting, the
  number always printed, the 12-character class blank, the 13th animal held back with a plain count.
- `src/components/herd/HerdBulkActionBar.tsx` — the `Tick Sheet (12)` button and its prop.
- `src/components/HerdScreen.tsx` — `openStockSheetPreview`, which reuses the selection resolver and
  `setPreviewDoc`, so no new modal, state or route.
- `src/components/__tests__/herdBulkActionBar.test.tsx` — the new button's check.
- `MODULES.md`, `src/domain/README.md`, `EXTRACTION_INVENTORY.md` — the rows a new domain file needs.
- `docs/README.md`, `docs/agent/README.md` — one index row each for this page.
- `docs/agent/state/stock-sheet-12.md` — this page.

### What is done, in flight, and what waits

- **Done:** the builder, the wiring, the unit test, the browser proof of one page at 12 animals, the
  typecheck, the gates and the build. Landed through the merge train: commit `b94753439`, merged as
  `227f9a380`, and `main` reached `b797a17ca` with the train's own render commit on top.
- **In flight:** nothing.
- **Waits on whom:** nothing.

### The next exact step

If this page is picked up cold: read `src/domain/stockSheetPrint.ts`, then
`openStockSheetPreview` in `src/components/HerdScreen.tsx`. Add a field by adding it to
`STOCK_SHEET_COLUMNS` and its renderer in one edit.

### Checks run

- `npx tsc --noEmit` — clean.
- `npx vitest run src/domain/__tests__/stockSheetPrint.test.ts src/components/__tests__/herdBulkActionBar.test.tsx src/components/__tests__/componentsRoutesAndPanelsTailResiduals.test.tsx` — 29 passed.
- `npm run verify:gates` — PASS, every gate in the half green.
- `npm run build` — built.
- **Twelve on one page, proved:** a headless-Chromium run of the real builder through the print
  preview's own stage-and-fit step measured the sheet at 740 × 878 px in a 740 × 980 px printable
  box, zoomed it to 0.97, and counted **1 page** in the browser's PDF, with 12 rows, 12 tick boxes,
  12 show-class blanks and 12 note rules. `verify:coverage` is CI-owned and was not run here.

### What was seen in the browser

- Dev server on 3005, fresh workspace, Rabbit sample herd, Herd screen. Ticking the sample rows and
  pressing **Tick Sheet (12)** opened the shared preview titled `Rabbit Tick Sheet` with
  `Print / Save PDF`, `Download .HTM` and the zoom rail; the page said `Meadowbrook Rabbitry`,
  `Rabbit — Tick Sheet`, `Printed Dec 14, 2026` and `11 animals` (eleven rows were ticked in that
  walk), and each line carried the tick box, the bold name, the monospace number, `Jul 30, 2025`-style
  dates, a dotted class blank and a dotted note rule. No console errors.
- 1280 × 900 and 390 × 844: the toolbar wraps at phone width and the page itself does not scroll
  sideways (`scrollWidth` 390 against `innerWidth` 390); the fixed-width sheet keeps its own
  horizontal scroll inside the preview, exactly as the task list sheet does.

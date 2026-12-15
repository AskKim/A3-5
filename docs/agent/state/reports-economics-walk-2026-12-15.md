SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State — Reports and Economics keeper walk, 2026-12-15

**Last-Edited Timestamp:** 2026-12-15

## PART 1 — FOR HUMANS

I walked Reports and then Economics as a keeper at 390 × 844 and 1280 × 900 on a local
production build with the hidden-audit routes shipped. The workspace was a fresh Rabbit
workspace, `Reports Walk Rabbitry`. Reports was turned on first through Settings → Admin → Hide
Module Helper, then filled with 3 rabbits (Atlas, Ruby and kit Pebble), 1 breeding/kindling,
3 care logs, 4 ledger entries, 1 processed harvest and 1 mileage run; Economics was turned on
next through the same helper. Findings are in
[`docs/agent/findings/KEEPER_WALK_REPORTS_ECONOMICS_2026-12-15.md`](../findings/KEEPER_WALK_REPORTS_ECONOMICS_2026-12-15.md).

**Six defects are fixed in code commit `1b1aa2da0`:**

- Reports CSV download errors now show a dismissible `role="alert"` message instead of failing
  silently (`71`, `73`).
- Economics `RECEIPT PHOTOS` now respects the Date From/To window (`75`, `77`).
- Reports footer now says `CSV & Print match this search` when a row search narrows the table
  (`72`, `78`).
- My Owned Stock no longer emits `Shows Recorded` while Shows is hidden (domain test only; no
  show record was seeded in the workspace).
- Economics title/subtitle no longer name 4-H/FFA books while both youth modules are hidden
  (`74`, `76`).
- Reports header shows `Unit: lbs / oz` instead of the raw `lbs_oz` (`70`, `72`).

**Open findings left for Kim** (details and code anchors in the findings page):

- Reports catalogue still lists reports for hidden modules (`economics`, `crm`, youth books,
  calendar), and some descriptions name hidden show data.
- The ledger entry modal still shows `Link 4-H / FFA Project Book (optional)` while youth modules
  are hidden, and its options are not filtered by the youth switches.
- A failed Mileage `Export Tax CSV` shows the generic background-task alert instead of an inline
  action notice.
- A processed harvest still displays a later `Scheduled` date than its `Harvested` date.
- The Rabbit hub card still names `Economics & 4-H Ledger` / `0 4-H` while youth modules are
  hidden.
- Reports empty states use one generic sentence; ProjectsTab still names both 4-H and FFA when
  only one organisation is on.

**What passed:** empty and populated Reports and Economics at both widths; controls fit and the
page has no sideways scroll at 390 or 1280 (Report tables scroll horizontally inside their own
panel at 390); report figures for Roster, Breeding History, Litter Survival, Medicine, Economics
& P&L and Meat & Pelt match the stored records; Economics totals are revenue $180.00, expenses
$155.75, net $24.25, margin 13.5%, receipt photos 1; processing and mileage totals match; print
preview and row search work; entry, processing and mileage modals open and close. A real phone,
screen reader, another browser and another species were not checked; nor was a successful tax
CSV save dialog.

**Screenshots:** 70 PNGs under
[`docs/agent/state/reports-economics-walk-2026-12-15/`](./reports-economics-walk-2026-12-15/),
named in the findings page (`00`–`61` during the walk, `70`–`78` after fixes).

**Checks:** focused tests red first exit 1 (4 files, 6 failed / 29 passed), fixed focused run
exit 0 (8 files, 65 passed); `npx tsc --noEmit` exit 0; `npm run build` exit 0 (precache 128
entries / 4418.22 KiB); `npm run verify:chunks` exit 0 (108 chunks, 621 static edges, 0 cycles,
largest code chunk 372 KiB on `index-2hQFU0jH.js`, precache 128 entries / 4421 KiB, boot 25
chunks / 1205 KiB); `npm run verify:gates` exit 0 after `npm run knowledge:write`.

Merged onto `origin/main` `16b14adab` in merge commit `6a29c6ab9`, keeping main's versions of
`src/storage/__tests__/photoHydrationAndWorker.test.ts` and
`src/components/__tests__/componentsRoutesAndPanelsTailResiduals.test.tsx`. The merged-tip smoke
heading test now expects `Rabbit Economics & Yields` in `a0efb37fa`. Full `bun run test` passed:
745 files, 8029 tests, exit 0.

## PART 2 — FOR AI / DEVELOPERS

### The six state fields

- **Chat and plan:** chat `f03247d0c587ce65aa177294`, branch
  `freebuff/f03247d0c587ce65aa177294`; AR keeper walk (no plan file). Started from `origin/main`
  `41338ace97f98b1da52b00a17739d1afd8c0c48b`; code fix `1b1aa2da0`.
- **Done:** walked Reports then Economics at 390 × 844 and 1280 × 900 on a local hidden-audit
  production build (`PEDIGREE_HIDDEN_AUDIT=1 npm run build`, served by `vite preview` on port
  3010), enabled both modules through Settings → Admin → Hide Module Helper, seeded the Rabbit
  workspace through the UI, fixed six defects red-first with focused tests, browser-checked the
  screen fixes at both widths, captured 70 screenshots, wrote the dated findings page and this
  state page, indexed both in `docs/README.md`, appended the `bo` wire entry, merged
  `origin/main` `16b14adab` in `6a29c6ab9`, and aligned the smoke heading test in `a0efb37fa`.
- **In flight:** none; the merged branch is ready to land through the Merge Train on green
  `origin/main` `16b14adab`.
- **Waits on whom:** Kim's decision on the seven owner register rows (hidden-module Reports
  catalogue, ledger modal project-book field, mileage failure copy, processed-harvest Scheduled
  line, hub 4-H naming, generic Reports empty copy, one-organisation ProjectsTab wording).
  Nothing blocks landing.
- **Files touched:** `src/components/ReportsScreen.tsx`,
  `src/components/economics/EconomicsHeaderBar.tsx`, `src/domain/economicsLedger.ts`,
  `src/domain/reportGenerators.ts`, tests in
  `src/components/__tests__/reportsJournalBench.render.test.tsx`,
  `src/components/__tests__/economicsHiddenYouthCopy.render.test.tsx`,
  `src/domain/__tests__/economicsLedger.test.ts`,
  `src/domain/__tests__/reportGenerators.test.ts`,
  `src/components/__tests__/screensSmoke.render.test.tsx`, regenerated `KNOWLEDGE_BASE.md`,
  `docs/agent/findings/KEEPER_WALK_REPORTS_ECONOMICS_2026-12-15.md`,
  `docs/agent/state/reports-economics-walk-2026-12-15.md`, `docs/README.md`,
  `docs/agent/state/reports-economics-walk-2026-12-15/*.png` (70 files), and the `bo` wire file
  and index. No prompt, scorecard, deploy file, budget, keep-off list, or AskKim/Pedigree file
  was touched.
- **Next exact step:** land the merged branch with `npm run land`; no further code change is
  pending.

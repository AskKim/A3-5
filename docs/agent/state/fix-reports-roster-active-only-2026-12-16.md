SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State — the Reports roster names its Active scope and hidden animals

**Last-Edited Timestamp:** 2026-12-16
**Chat:** Freebuff (this chat)
**Branch:** `fix/reports-roster-active-only`
**Base:** fresh `origin/main` `c865f7b4c` (fetched 2026-12-16)
**Findings page:** `COUNTS_AFTER_STRESS_2026-12-16.md` — retired 2026-12-18; carried by docs/agent/state/job-12-counts-after-stress-2026-12-16.md, docs/agent/state/fix-reports-roster-active-only-2026-12-16.md and decision 2026-12-16-counts-name-what-they-leave-out
**Decision register:** no row names the Reports roster; the report's own words say active.

## PART 1 — FOR HUMANS

In a Rabbit workspace with 2 active rabbits and 1 retired, the Reports roster header read
`Rabbit Only · Inventory · Filter: All · 2 rows`. The rows were right (2 active rabbits, Keeper
Three missing), but `Filter: All` read as "every animal" and nothing said why the retired rabbit
was left out. The Herd screen in the same workspace says `Active (2)`, `Archived (1)` and
`Active hides 1 retired.`

### Which side was wrong

The words. The roster is meant to list active animals only:

- The report catalog's own description is `Full roster summary of active rabbit animals (adult &
  non-adult, male & female)` (`src/domain/reportCatalog.ts:80`).
- The roster's own summary metric is `Active Rabbit` (`rosterReports.ts:74`), and `rosterReport`
  filters `isAnimalActive(a) && matchesFilter(a)`.
- The findings page says the misleading words are Reports' `Filter: All`, which names only the Sex
  & Age filter.
- The decision register (`docs/decisions/decisions.json`, 92 rows) has no row for the Reports
  roster; no row asks the roster to list every animal.

Every row stays as it is today and no filter control is added.

### The new words

The header line for that workspace now reads:

`Rabbit Only · Inventory · Sex & Age: All · Active (2) · Active hides 1 retired. · 2 rows`

- `Filter: All` becomes `Sex & Age: All`, the same words as the `Sex & Age Filter` control on the
  screen, so `All` cannot be read as every animal.
- `Active (2)` and `Active hides 1 retired.` are the Herd screen's own words, placed beside the
  row count. The roster builds the sentence with the Herd screen's own rule (retired, archived,
  cull-pending, sold, deceased), inside its own report module; the Herd screen is unchanged.
- When Active hides nothing, only `Active (N)` prints. The printed report header uses the same
  scope words and `Sex & Age:` label.

### First queue quarantined, then repaired

The first queue (`queue-1797414403257-eebf6d6`) was quarantined by `verify:bundle-budget`:
`dev preview (base /A3-5/): boot closure size: 1218KiB exceeds the 1217KiB budget`. The shared
sentence builder had been placed in `src/domain/models/helpers.ts`, which is in the boot closure,
and it added 343 B to the `offThreadWorkerClient` chunk (boot 1216.76 KiB → 1217.09 KiB). The
builder moved into `rosterReports.ts` (a lazy report chunk, not in boot) and the Herd screen went
back to its own inline copy, so boot returned to its recorded ceiling and both directions pass.

### Red first, then green

- The new render test `names the roster as Active (2) hiding 1 retired instead of claiming
  Filter: All` in `src/components/__tests__/reportsJournalBench.render.test.tsx` failed on the
  base tree: `AssertionError: expected 'ReportsRabbit Only · 28 reports · Uni…' not to match
  /Filter:\s*All/` — `1 failed | 15 passed (16)`.
- After the fix the focused run passed: `1 passed | 15 skipped (16)`, and the seven focused test
  files passed `165 passed (165)`.

### What I saw in the browser

Audit build `assets/index-DSr4ukmH.js`, commit `aa16f449`, `dev: false`, served on the chat preview
host with the Reports, Economics and Admin module overrides set, Rabbit sample herd (293 animals).
The Reports roster header read:

`Rabbit Only · Inventory · Sex & Age: All · Active (11) · Active hides 282 retired. · 11 rows`

- At 1280 × 900 the line fits on one line; screenshot
  [`1280-reports-roster-active.png`](./fix-reports-roster-active-only-2026-12-16/1280-reports-roster-active.png).
- At 390 × 844 the same words wrap onto two lines without clipping or sideways scroll (scroll width
  380 of 390); screenshot
  [`390-reports-roster-active.png`](./fix-reports-roster-active-only-2026-12-16/390-reports-roster-active.png).
- `Active (11)` and `Active hides 282 retired.` match the Herd screen's words from the
  2026-12-15 one-thing-two-names walk. `Filter: All` is gone. Console showed only the preview
  proxy's manifest 403 and the blocked Cloudflare beacon; no app error.

### Checks

- `npx tsc --noEmit` — exit 0.
- Focused Vitest: `reportsJournalBench.render.test.tsx`, `reportModules.test.ts`,
  `reportGenerators.test.ts`, `herdRegistry.render.test.tsx`, `herdSelectors.test.ts`,
  `reportsVirtualRows.a11y.test.tsx`, `componentsScreenResiduals.test.tsx` — 7 files, 165 tests
  passed.
- `npm run verify:gates` — PASS.
- `npm run build` — exit 0; `npm run verify:chunks` — PASS (107 chunks, 629 static edges, largest
  code chunk 371 KiB, boot 25 chunks / 1212 KiB); `npm run verify:hidden-omission` — exit 0.
- `npm run verify:bundle-budget` — PASS in both directions: dev preview (base `/A3-5/`) and
  keeper (base `/`). No budget or ceiling number was changed.
- `npm run verify:reflow-browser` — not run; the changed header was looked at at 390 and 1280
  instead.
- No ceiling, budget, prompt, scorecard, deploy file, keep-off list or AskKim/Pedigree file
  touched.

### Files touched

- `src/domain/reportGenerators/reports/rosterReports.ts`, `reportContext.ts`, `reportTypes.ts`,
  `reportGenerators.ts` — roster `scopeNote` on the report built in the report module.
- `src/components/ReportsScreen.tsx` — `Sex & Age:` label and the scope note beside the count.
- `src/domain/reportGenerators/exportFormats.ts` — printed header matches.
- `src/components/__tests__/reportsJournalBench.render.test.tsx` — red-first render test.
- `src/components/HerdScreen.tsx` and `src/domain/models/helpers.ts` — not changed in the final
  diff; the boot-closure experiment was reverted after the budget quarantine.
- `docs/agent/state/fix-reports-roster-active-only-2026-12-16.md`, `docs/README.md`,
  `docs/agent/team/wire/bo.md`, `docs/agent/team/wire/INDEX.md`,
  `docs/agent/state/fix-reports-roster-active-only-2026-12-16/` (two screenshots).

## PART 2 — FOR AI / DEVELOPERS

- Base `c865f7b4c`; branch `fix/reports-roster-active-only`.
- Red test commit `e14bee780`; fix commit `aa16f449d`.
- `ReportBody` and `GeneratedReport` gain optional `scopeNote?: string`. Only `rosterReport` sets
  it: `Active (${activeCount})` joined with its local `describeAnimalsHiddenFromActive`
  (`rosterReports.ts`, same rule and words as `HerdScreen.hiddenFromActiveLabel`).
  Active count is the species' active animals before the Sex & Age filter, matching the Herd
  status scope; the row count stays `rows.length` after the filter.
- `exportFormats.ts` prints `scopeNote` between `Species:` and `Sex & Age:`; the old `Filter:` word
  is gone from both the screen and the printed report.
- The final source diff leaves `HerdScreen.tsx` and `models/helpers.ts` untouched; the first
  attempt's shared helper in `helpers.ts` added 343 B to the boot closure and was repaired as
  above.
- Needs Bo or Kim: whether to log a decision row in `docs/decisions/decisions.json` for the
  Reports roster wording (none exists today).

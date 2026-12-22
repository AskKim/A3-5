SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# VERIFY-SCRIPTS-GROUP-1 — grouped small verify scripts — 2026-12-21

**Last-Edited Timestamp:** 2026-12-21
**Job:** `VERIFY-SCRIPTS-GROUP-1`, from `AskKim/staging` `plans/workorder-post-tag-structural-deferred.yaml`, worked under Kim's 2026-12-15 permission and Bea's waiver of the post-tag gate.
**Base:** fresh `origin/main` `458682476` from `AskKim/A3-5`.

## PART 1 — FOR HUMANS

`package.json` had **75** `verify:*` scripts before this change (129 npm scripts in all). It now has **67** `verify:*` scripts (121 npm scripts in all). Twelve small one-check scripts were grouped into four new commands, and two of them joined the existing `verify:naming` step. Every check that ran before still runs; no check was dropped.

### Grouped scripts

| New or changed command | Runs these checks in order |
| --- | --- |
| `npm run verify:docs` | `tsx scripts/verify-structure.ts`, `tsx scripts/verify-licence.ts`, `tsx scripts/verify-rule-duplication.ts` |
| `npm run verify:static` | `tsx scripts/verify-contrast.ts`, `tsx scripts/verify-facades.ts` |
| `npm run verify:import-copy` (retired) | `vitest run src/domain/__tests__/pedigreeCellMeta.test.ts`, `vitest run src/components/__tests__/importRestorePlainSentences.test.tsx`, `vitest run src/domain/__tests__/csvNoNameColumnSentence.test.ts` |
| `npm run verify:naming` (existing name, wider body) | `tsx scripts/verify-naming.ts`, `tsx scripts/verify-cold-store.ts`, `tsx scripts/verify-engine-name.ts` |
| `npm run verify:print-pages` | `tsx scripts/verify-blank-print-pages.ts`, `tsx scripts/verify-task-list-print-pages.ts` |

### Old scripts and where their checks run now

| Old `verify:*` script | Now runs in |
| --- | --- |
| `verify:structure` | `verify:docs` |
| `verify:licence` | `verify:docs` |
| `verify:rule-duplication` | `verify:docs` |
| `verify:contrast` | `verify:static` |
| `verify:facades` | `verify:static` |
| `verify:import-field-label` | `verify:import-copy` |
| `verify:import-plain-sentences` | `verify:import-copy` |
| `verify:import-empty-review` | `verify:import-copy` |
| `verify:cold-store` | `verify:naming` |
| `verify:engine-name` | `verify:naming` |
| `verify:blank-print-pages` | `verify:print-pages` |
| `verify:task-list-print-pages` | `verify:print-pages` |

The other **63** `verify:*` scripts keep the same name and command. Every check is accounted for: `verify:engine, verify:boot-shims, verify:framework-manifest, verify:workflows-catalog, verify:knowledge-base, verify:modules, verify:module-hidability, verify:keep-off, verify:fixtures, verify:active-adapter, verify:inventory, verify:readmes, verify:dual-audience, verify:layers, verify:extraction, verify:android, verify:windows-installer, verify:versions, verify:changelog-modules, verify:naming, verify:gates, verify:test-baseline, verify:fast, verify:chunks, verify:bundle-budget, verify:hidden-omission, verify:build, verify:hidden-builds, verify:contract, verify:decisions, verify:agent-config, verify:agent-doc-links, verify:sweep-parity, verify:a11y-keyboard, verify:a11y-targets, verify:browser-floor, verify:reflow, verify:reflow-browser, verify:click-through, verify:sweep-hygiene, verify:pages-publication, verify:dev-preview-admin, verify:silent-catches, verify:memory, verify:live-docs, verify:poll-list, verify:done-plan-paths, verify:wire, verify:wire-index, verify:ask, verify:field-owners, verify:ask-index, verify:agent-index, verify:wake-cards, verify:landing-tree, verify:coverage, verify:site-identity, verify:indexability, verify:human-register, verify:merge-integrity, verify:landing-merge, verify:audit-budget, verify:hidden-boot`.

### Gate list and CI

`scripts/gates.json` went from **57** to **52** entries. Eight entries (`verify:structure`, `verify:licence`, `verify:rule-duplication`, `verify:contrast`, `verify:facades`, `verify:import-field-label`, `verify:import-plain-sentences`, `verify:import-empty-review`) were merged into three grouped entries (`verify:docs`, `verify:static`, `verify:import-copy`). The same three groups replace their old steps in `.github/workflows/ci.yml`. Every underlying check still runs, and `npm run verify:sweep-parity` passes. No check was added to or removed from the gate coverage.

### Proof on fresh `main` `458682476`

Old scripts run one by one before the edit (all exit 0):

- `verify:structure` PASS — 63 files in `.github/`, `.github/workflows/` and `.github/instructions/` named and existing.
- `verify:licence` PASS — `LICENSE` AGPL-3.0-or-later, `LICENSE-APACHE` and `NOTICE` Apache-2.0, CI still checks both.
- `verify:rule-duplication` PASS — 52 rule sources, 1,154 blocks, no repeated block.
- `verify:contrast` PASS — 66 pairs across light and dark, lowest 3.11:1.
- `verify:facades` PASS — 312 component files reach the store through the facades.
- `verify:import-field-label` PASS — 4 tests.
- `verify:import-plain-sentences` PASS — 15 tests.
- `verify:import-empty-review` PASS — 2 tests.
- `verify:cold-store` PASS — no archive word names the cold store in 2,098 tracked files.
- `verify:engine-name` PASS — no path carries `core` in 2,831 tracked files.
- `verify:naming` PASS — naming check plus the two checks above in one run.
- `verify:blank-print-pages` PASS — 8 of 8 templates print on one page with no repeated block.
- `verify:task-list-print-pages` PASS — short list one page; twenty chores break onto two sheets with no row cut or split writing line.

Grouped scripts on the same tree after the edit (all exit 0):

- `npm run verify:docs` — the three PASS lines for `verify:structure`, `verify:licence` and `verify:rule-duplication`.
- `npm run verify:static` — the two PASS lines for `verify:contrast` and `verify:facades`.
- `npm run verify:import-copy` (retired) — three Vitest runs: 4 passed, 15 passed, 2 passed.
- `npm run verify:naming` — the PASS lines for `verify:naming`, `cold-store-glossary` and `verify:engine-name`.
- `npm run verify:print-pages` — the blank-pedigree PASS line (8 of 8) and the task-list print PASS line.

## PART 2 — FOR AI / DEVELOPERS

- **Files changed:** `package.json`, `scripts/gates.json`, `.github/workflows/ci.yml`, `scripts/README.md`, `.github/README.md`, `docs/knowledge/05-engine-features-app.md`, `scripts/verify-licence.ts`, `scripts/verify-rule-duplication.ts`, `scripts/verify-blank-print-pages.ts`, `scripts/verify-task-list-print-pages.ts`, `src/domain/coldStoreGlossary.ts`, `src/domain/engineNamePolicy.ts`, `src/domain/__tests__/verifyStructure.test.ts`, `KNOWLEDGE_BASE.md`, this page, the doc index rows, `docs/agent/LIVE_DOCS.txt` and the wire entry. `scripts/verify-readmes`-visible source files remain all named. No dependency, ceiling, bundle-budget config, gate coverage, boot lock, prompt, `release.yml`, `deploy-pages.yml`, `AskKim/Pedigree` or `AskKim/staging` edit.
- **New and changed script bodies in `package.json`:**
  - `"verify:docs": "tsx scripts/verify-structure.ts && tsx scripts/verify-licence.ts && tsx scripts/verify-rule-duplication.ts"`
  - `"verify:static": "tsx scripts/verify-contrast.ts && tsx scripts/verify-facades.ts"`
  - `"verify:import-copy": "vitest run src/domain/__tests__/pedigreeCellMeta.test.ts && vitest run src/components/__tests__/importRestorePlainSentences.test.tsx && vitest run src/domain/__tests__/csvNoNameColumnSentence.test.ts"`
  - `"verify:naming": "tsx scripts/verify-naming.ts && tsx scripts/verify-cold-store.ts && tsx scripts/verify-engine-name.ts"`
  - `"verify:print-pages": "tsx scripts/verify-blank-print-pages.ts && tsx scripts/verify-task-list-print-pages.ts"`
- **Removed entries:** `verify:structure`, `verify:licence`, `verify:rule-duplication`, `verify:contrast`, `verify:facades`, `verify:import-field-label`, `verify:import-plain-sentences`, `verify:import-empty-review`, `verify:cold-store`, `verify:engine-name`, `verify:blank-print-pages`, `verify:task-list-print-pages` (12 removed, 4 new names added; 75 -> 67 `verify:*` scripts, 129 -> 121 npm scripts total).
- **Gate list merge:** `scripts/gates.json` 57 -> 52 entries: removed the eight merged gate entries and added `verify:docs`, `verify:static`, `verify:import-copy`. No other order or entry changed. `verify:naming` stays one entry and runs its two extra checks inside the same step; `verify:print-pages` is opt-in like the two print checks were (needs Chromium, not in gates or CI).
- **CI workflow:** removed the steps/lines for the eight merged entries; added one `verify:docs` step, one `verify:import-copy` step and one `verify:static` step. Step counts and all commands pass `verify:sweep-parity` (54 chain gates, 60 CI commands, 20 sweep names).
- **Docs and comments:** `scripts/README.md` adds one row per grouped command and marks the old rows `(in npm run verify:...)`; `.github/README.md` names the files inside the naming step; `docs/knowledge/05-engine-features-app.md` points at `verify:static` for facades; the two domain headers, the two print script headers, `verify-licence.ts`, `verify-rule-duplication.ts` and the structure test comment cite the grouped command. `check:doc-claims` passes with 0 claims.
- **Checks run:** `npx tsc --noEmit` PASS; `npm run verify:docs`, `verify:static`, `verify:import-copy`, `verify:naming`, `verify:print-pages` PASS; `npm run audit:docs -- --check` 0 findings; `npm run check:doc-claims` PASS; `npm run verify:sweep-parity` PASS; `npm run verify:decisions` PASS; `npm run verify:agent-config` PASS; `npm run knowledge:write`; `npm run regen:agent-config`; `npm run preflight:lint` PASS (the preflight manifest excluded gate entry now names `verify:print-pages`); `node prompts/preflight/uni/scripts/gen-preflight.mjs`; `npm run verify:landing-tree`; `npm run verify:gates` PASS; `npm run verify:bundle-budget` PASS (unchanged ceilings).
- **Not run:** `npm run verify:coverage` (CI-owned outer half), the full test suite, `npm run verify:reflow-browser` (no UI or CSS change), and `AskKim/staging` edits (none made; staging is read-only from A3-5).

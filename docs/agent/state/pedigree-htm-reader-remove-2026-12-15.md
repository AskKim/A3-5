SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Evans `.HTM` pedigree reader removal — 2026-12-15

**Last-Edited Timestamp:** 2026-12-15
**Job:** PEDIGREE-HTM-READER-REMOVE-1
**Branch:** `refactor/pedigree-htm-reader-remove-2026-12-15`
**Base:** fresh `origin/main` at `3c367f33b`; merged fresh `origin/main` at `91ac9ebb3` before landing (includes `6e1876e66` judge fixture date pin)
**Result:** PASS — the hidden Evans `.HTM` reader is deleted from source, build wiring, tests, fixtures and active docs. The CSV/TSV/pipe/JSON path still runs through `pedigreeImportEngine.ts` and `csvPedigreeImporter.ts`. No wire entry was signed.

## PART 1 — FOR HUMANS

### Why it went

Bea ruled that the hidden Evans `.HTM` reader be removed, not renamed: it was hidden, had only ever
run on an invented sample, and no real Evans `.HTM` file exists anywhere. Real Evans exports are
`.XPEDX` flat files. A `.XPEDX` reader and exporter remain post-V3 work and are not claimed here.

### What went

- `src/domain/importers/evansPedigreeImporter.ts` — the reader itself.
- `src/domain/importers/pedigreeImportRouting.ts` — its only job was splitting mixed Evans chart drops
  and merging their previews; the remaining spreadsheet/JSON path calls the registry importer directly.
  The worker and client call sites now use `getPlatformImporterById(platformId).parse(...)` directly.
- `evans-importer` from `src/app/moduleHiderIds.ts` (id, status, comments, build stub); from
  `scripts/verify-hidden-builds.ts`; and from the hidden omission plan/tests.
- The Evans rows from `src/app/adminModuleReference.ts`, `moduleChangelog.ts`, `moduleCrosstalk.ts`,
  `src/components/ImportExportHubScreen.tsx`, `ArchiveStagingSection.tsx`,
  `useExternalImporterBindings.tsx` and `src/domain/milestones.ts`.
- `docs/fixtures/import-samples/evans-copper-cp-1.htm`, the invented chart sample.
- Chart-only tests: `src/domain/__tests__/evansFieldLabelNotName.test.ts`,
  `evansSubjectName.test.ts`, `truncatedChartImport.test.ts`, `pedigreeImportRouting.test.ts` and
  `src/app/__tests__/evansKeeperImport.test.ts`.
- Chart-only repro files in `out/`: `import-audit-evans-no-name.htm`, `import-audit-truncated-chart.htm`,
  and the chart cases in `out/import-audit-repro.ts` and `out/import-audit-evidence.txt`. The repro
  script's CSV and backup cases stay.
- No `evans-importer` id appears in `dist`; no Evans stub remains in the omission plan.

### What stayed and why

- **`src/domain/importers/pedigreeImportEngine.ts`** stays. CSV, TSV, pipe and JSON use its shared
  import state, species resolution, parent links, ancestor-cell parser, preview builder and merge
  helper. Only comments and the generic mixed-merge warning wording changed; no CSV/JSON behaviour
  changed.
- **`src/domain/importers/csvPedigreeImporter.ts`** stays as the spreadsheet/JSON reader. Comments
  and warnings now say `.HTM/.HTML pedigree charts` are skipped, and the unsupported-file warning no
  longer recommends exporting `.HTM`.
- **`src/domain/importers/universalPedigreeImporter.ts`** stays as the compatibility front door,
  exporting only `UniversalPedigreeImporter` and its types. **`registry.ts`** now has two importers:
  HerdBoss and the universal spreadsheet/JSON importer.
- **`docs/fixtures/import-samples/evans-flat-file-sample.XPEDX`** and the two CSV samples stay.
  `evans-flat-file-sample.XPEDX` is the post-V3 `.XPEDX` sample; the fixture README now says three
  samples and records that the invented `.htm` was removed with the reader.
- Dated historical audit/state pages that mention the old reader or module id stay as history
  (`docs/archive/...`, `docs/agent/reports/WALK_FINDINGS.md`, `AskKim/buffy` `audits/EMPTY_STATES_2026-12-14.md`,
  `docs/agent/state/hide-growth-1.md`, dated lines in `docs/agent/rules/MODULES_AND_OVERLAPS.md`,
  `COVERAGE.md`, `V4_ENGINE_SHAPE_SURVEY.md`, `docs/decisions/decisions.json`, the 2026-12-14 error
  wording audits); active docs and counts that named the reader were corrected. A dated update line
  was added to `HIDDEN_MODULE_SURFACE_SWEEP_2026-12-15.md` because its 47-id count changes to 46
  non-`tasks` ids after this removal.
- `scripts/gates.json`, `.github/workflows/ci.yml`, `scripts/chunk-budget.json` and every other
  ceiling, budget, gate or deploy file are untouched.

### Corrected counts

| Count | Before | After | Where corrected |
| --- | --- | --- | --- |
| Framework module ids | 23 | 22 | `moduleHiderIds.ts`, `milestones.ts` |
| Registered modules | 48 | 47 | `moduleHiderIds.ts`, `verify:module-hidability` output |
| Hidden modules at rest | 29 | 28 | `moduleHiderIds.ts`, `verify:chunks` output |
| Registered importers | 3 | 2 | `registry.ts`, `src/domain/importers/README.md` |
| Automated-tested modules | 47 (unchanged) | 47 (`22` framework + `25` content) | `milestones.ts`, `humanAttentionRegister.ts` |
| Fixture samples | 4 | 3 | `docs/fixtures/import-samples/README.md` |
| Keep-off list | 12 | 11 | `MODULE_KEEP_OFF.md` (row removed because `evans-importer` is no longer a module) |

The `csv-importer` build stub now has `whenAllHidden: ['herdboss']`; the `stub-shapes` hidden build
checks `['healthReference', 'ics-calendar', 'csv-importer', 'herdboss']`; `hiddenOmissionPlan.test.ts`
expects zero Evans stubs.

### Tests deleted and trimmed

- **Deleted chart-only files:** `evansFieldLabelNotName.test.ts`, `evansSubjectName.test.ts`,
  `truncatedChartImport.test.ts`, `pedigreeImportRouting.test.ts`, `evansKeeperImport.test.ts`.
- **Trimmed mixed files:** `hiddenOmissionPlan.test.ts`, `backupExportSurfaces.render.test.tsx`,
  `externalImporterPanel.deep.render.test.tsx`, `hubImportsPanel.render.test.tsx`,
  `domainImporterBacklogResiduals.test.ts`, `domainImportersTailResiduals.test.ts`,
  `pedigreeCellMeta.test.ts`, `resilienceAndUniversalImport.test.ts`,
  `universalPedigreeImporterFlows.test.ts`, `universalPedigreeImporterResiduals.test.ts` and
  `storageBacklogResiduals.test.ts`. CSV/JSON tests and hidden-module tests stay.
- **Gate retarget, with gate config untouched:** `scripts/gates.json` still names
  `verify:import-field-label`, whose old target was the deleted `evansFieldLabelNotName.test.ts`.
  `package.json` now points that script at `src/domain/__tests__/pedigreeCellMeta.test.ts`, and the
  surviving shared-parser field-heading guard (`Ear Tag: CP-1` must not become an animal name) moved
  there. `npm run verify:import-field-label` passes 4 tests.
- **`bun run test`:** 757/757 files passed (8,236 tests) on the merged tip. The first run on
  `3c367f33b` had one pre-existing date-dependent failure in
  `src/components/__tests__/judgeNotebook.render.test.tsx` —
  `filters the show pipeline by search, bid, contract and timeframe` (line 268): its fixture show was
  dated `2026-12-15` and the run was on `2026-12-16`, so the `upcoming` filter hid it. That file was
  untouched here; `origin/main`'s `6e1876e66` pinned the fixture date and the merged run is green.

### Room and bytes freed

Measured with a clean detached worktree of `origin/main` `91ac9ebb3` (the tip merged into the branch
before landing) and the merged branch build, both built with `npm run build` (keeper build, base `/`):

| Measure | Before | After | Change |
| --- | --- | --- | --- |
| Entry chunk | `index-BtU6yeso.js` 379,522 B | `index-VIvjhYHw.js` 379,522 B | 0 B |
| Entry room (limit 372 KiB = 380,928 B) | 1,406 B | 1,406 B | 0 B |
| Total JS assets | 3,631,849 B | 3,623,659 B | **8,190 B freed** |
| Precache | 129 entries / 4,386.61 KiB | 128 entries / 4,378.61 KiB | **1 entry, 8.00 KiB freed** |

The 8,190 B freed came from deleting the `pedigreeImportRouting` chunk (−791 B), shrunk
`archiveAndImport.worker` (−3,871 B), `registry` (−3,073 B), `ImportExportHubScreen` (−215 B),
`domain-foundations` (−172 B) and `offThreadWorkerClient` (−68 B). The entry chunk is unchanged
because the reader was already hidden from it. No budget file was edited.

### Walk at 390 × 844

Local keeper build served at `http://127.0.0.1:3012/import-export/` in headless Chromium, fresh
profile, onboarding completed at 390 × 844. The `Source Platform` select has exactly one option:
`Spreadsheet & JSON Pedigree Importer` (`value: universal-pedigree`). The page body contains no
`Evans` word and no `HTM pedigree charts` sentence. The server was stopped after the walk.

Screenshot: `docs/agent/state/pedigree-htm-reader-remove-2026-12-15/390x844-import-hub-picker.png`.

### Gates

| Check | Result |
| --- | --- |
| `npx tsc --noEmit` | PASS |
| `npm run build` | PASS; entry `index-Cn32Kjoy.js` 379,522 B; 128 precache entries / 4,378.90 KiB |
| `npm run verify:module-hidability` | PASS — 47 registered modules; every module has a way out |
| `npm run verify:hidden-omission` | PASS — 16 hidden screens absent; 128/132 precache entries, 107/112 chunks |
| `npm run verify:hidden-builds` | PASS — 3 hidden builds, 0 problems; audit build under derived ceiling |
| `npm run verify:chunks` | PASS — 107 chunks, 629 static edges, 0 cycles; every budget held |
| `npm run verify:bundle-budget` | PASS — dev preview and keeper both under their ceilings |
| `npm run verify:contrast` | PASS — 66 pair measurements, lowest 3.11:1 |
| `npm run verify:human-register` | PASS — 60 open rows (10 hard, 50 soft), 91 anchors |
| `npm run audit:docs -- --check` | PASS (run after this page and index rows were added) |
| `npm run verify:gates` | PASS (run after this page and index rows were added) |
| `npm run verify:import-field-label` | PASS — 4 tests in `pedigreeCellMeta.test.ts` |
| `npm run verify:readmes` | PASS — 9 layers, 15 folder READMEs |
| `npm run verify:fixtures` | PASS — 3 samples listed with origin |
| `npm run verify:keep-off` | PASS — 11 modules stay hidden |
| `npm run verify:inventory -- --write` | PASS — 355 listed files match catalogue |
| `npm run relock:boot` | PASS — 3 locked files match; `--write` corrected only the stale §0.2 `src/App.tsx` checksum line already behind the registered hash (no boot file or lock registry changed) |

## PART 2 — FOR AI / DEVELOPERS

### Every file touched

**Deleted:** `src/domain/importers/evansPedigreeImporter.ts`,
`src/domain/importers/pedigreeImportRouting.ts`,
`src/domain/__tests__/evansFieldLabelNotName.test.ts`,
`src/domain/__tests__/evansSubjectName.test.ts`,
`src/domain/__tests__/truncatedChartImport.test.ts`,
`src/domain/__tests__/pedigreeImportRouting.test.ts`,
`src/app/__tests__/evansKeeperImport.test.ts`,
`docs/fixtures/import-samples/evans-copper-cp-1.htm`,
`out/import-audit-evans-no-name.htm`, `out/import-audit-truncated-chart.htm`.

**Source modified:** `src/domain/importers/registry.ts`,
`src/domain/importers/universalPedigreeImporter.ts`,
`src/domain/importers/csvPedigreeImporter.ts`,
`src/domain/importers/pedigreeImportEngine.ts`, `src/domain/exporters/registry.ts`,
`src/domain/milestones.ts`, `src/domain/humanAttentionRegister.ts`,
`src/app/moduleHiderIds.ts`, `src/app/adminModuleReference.ts`, `src/app/moduleChangelog.ts`,
`src/app/moduleCrosstalk.ts`, `src/components/ImportExportHubScreen.tsx`,
`src/components/external-importer/ArchiveStagingSection.tsx`,
`src/components/external-importer/useExternalImporterBindings.tsx`,
`src/storage/archiveAndImport.worker.ts`, `src/storage/offThreadWorkerClient.ts`,
`src/engine/codecs/archiveAndCsvUtils.ts`, `src/app/README.md`, `src/domain/importers/README.md`.

**Tests modified:** `src/app/__tests__/hiddenOmissionPlan.test.ts`,
`src/components/__tests__/backupExportSurfaces.render.test.tsx`,
`src/components/__tests__/externalImporterPanel.deep.render.test.tsx`,
`src/components/__tests__/hubImportsPanel.render.test.tsx`,
`src/domain/__tests__/domainImporterBacklogResiduals.test.ts`,
`src/domain/__tests__/domainImportersTailResiduals.test.ts`,
`src/domain/__tests__/pedigreeCellMeta.test.ts`,
`src/domain/__tests__/resilienceAndUniversalImport.test.ts`,
`src/domain/__tests__/universalPedigreeImporterFlows.test.ts`,
`src/domain/__tests__/universalPedigreeImporterResiduals.test.ts`,
`src/storage/__tests__/storageBacklogResiduals.test.ts`.

**Scripts, config and repro modified:** `scripts/verify-hidden-builds.ts`, `scripts/README.md`,
`package.json`, `out/import-audit-repro.ts`, `out/import-audit-evidence.txt`.

**Docs modified:** `CHANGELOG.md`, `EXTRACTION_INVENTORY.md`, `KNOWLEDGE_BASE.md`, `MODULES.md`,
`docs/README.md`, `docs/agent/README.md`, `AskKim/buffy` `V3_SHIPPABLE_SURFACE.md`, `docs/agent/V3_TAG.md`,
`docs/agent/findings/EVANS_NAMING_2026-12-15.md`,
`docs/agent/findings/EVANS_XPEDX_FORMAT.md`,
`docs/agent/findings/HIDDEN_MODULE_SURFACE_SWEEP_2026-12-15.md`,
`docs/agent/findings/PLAN_STALENESS_2026-12-15.md`,
`docs/agent/findings/SITE_FIELD_GUIDE.md`, `docs/agent/rules/AGENT_READING_MAP.md`
(regenerated with `npm run regen:agent-config` after generated doc sizes changed),
`docs/agent/state/MODULE_KEEP_OFF.md`, `docs/agent/team/DECISIONS.md`, `docs/agent/team/STATE_OF_PLAY.md`,
`docs/fixtures/import-samples/README.md`, `docs/knowledge/01-system-overview.md`,
`docs/knowledge/04-domain-engines.md`.

**New:** this page and
`docs/agent/state/pedigree-htm-reader-remove-2026-12-15/390x844-import-hub-picker.png`.

### Deliberately kept

`src/domain/importers/pedigreeImportEngine.ts` (shared CSV/TSV/pipe/JSON engine; comments and
generic merge warning only), `csvPedigreeImporter.ts` (CSV/TSV/pipe/JSON reader), the two-row
`registry.ts`, `universalPedigreeImporter.ts` wrapper, `evans-flat-file-sample.XPEDX`, the two CSV
fixture samples, the trimmed CSV/backup cases in `out/import-audit-repro.ts`, `scripts/gates.json`,
`.github/workflows/ci.yml`, `scripts/chunk-budget.json`, and dated historical reports/state pages.

### Proof commands

- `grep -R -l "evans-importer" dist` → no output.
- `grep -R -n -E "EvansPedigreeImporter|evans-importer|evans-pedigree" scripts src/app/__tests__/hiddenOmissionPlan.test.ts` → no output.
- `git grep -n -E "evansPedigreeImporter|pedigreeImportRouting|evans-importer|evans-copper-cp-1" EXTRACTION_INVENTORY.md KNOWLEDGE_BASE.md MODULES.md` → no output.
- Build byte comparison used a detached worktree of `3c367f33b` with the shared `node_modules`
  symlinked; `.tmp-base-build` was removed after measurement.
- First queue push `queue-1797383023219-2782073` was quarantined as `failed-1797383023219-2782073`
  on conflicts in `docs/README.md` and `docs/agent/README.md`. `origin/main` `91ac9ebb3` was merged
  into the branch (merge commit `cb18a5cc2`); both index rows were kept and the fresh tree passed the
  full suite and gates. No wire entry was written or signed.

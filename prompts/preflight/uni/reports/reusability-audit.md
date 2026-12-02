# Reusability Check | 2026-12-02 | freebuff

## Verdict

FLAG (flagged=6 unresolved=6) — five duplicated implementations and one content-named reusable hook
are open. Nothing was edited: this is a report-only sweep, so each row names the consolidation that
closes it.

Estimated Reusability: 82% — basis: 92 domain-free modules (engine 50, features 21, utils 21) across
1,347 non-test modules; 0 layer violations and 0 source cycles; 5 duplicate families totalling 76
redundant lines; DOM globals confined to adapter files that exist to hold them
(`engine/bridge/*`, `engine/storage/*`, `utils/web*`); 1 content-named hook in a shared layer.

## Inventory

| Check | Command | Exit | Result |
| --- | --- | --- | --- |
| Repo gates (whole tree) | `npm run -s verify:gates` | 0 | every gate gate green, including `verify:layers` |
| Duplicate function bodies ≥8 lines | `node /tmp/dup-funcs.mjs src/{engine,features,utils,domain,storage,hooks,components,app}` | 0 | `files=1347 functions>=8L=1464 duplicateFamilies=5 redundantLines=76` |
| Domain terms in shared layers | `grep -rniE '\b(animals?|breeds?|pedigrees?|herds?|…)` over `src/{engine,features,utils}` | 0 production matches | 10 matches, all in two test files that use domain-shaped fixtures on purpose |
| Content-named files in shared layers | `find src/{engine,features,utils}` name filter | 1 | `src/utils/useSpeciesReset.ts` |
| Canonical escaper check | `grep 'export function' src/engine/primitives/sanitization.ts` | — | `escapeSafeHtml` is the one implementation; the 4 local `escapeHtml` names are one-line delegations, **not** duplication |
| Host globals in shared layers | `grep -rnE '\b(window|document|localStorage|sessionStorage|indexedDB)\.'` | — | 12 files, every one a bridge/storage/`web*` adapter or a DOM hook in `utils/`; no pure primitive touches a host global |
| Singletons and teardown | inspection of `src/engine/*` module state | — | no module-level mutable singleton without a reset path found in the shared layers |

Duplicated line count removed this run: **0** (report-only). Measured redundant surface: **76 lines**
across the five families below.

## Unresolved

| # | Severity | Finding | Owner action that closes it |
| --- | --- | --- | --- |
| R-1 | MED | `src/features/csv-importer/csvParser.ts:formatUtcYmd` re-implements `src/engine/codecs/archiveAndCsvUtils.ts:validateAndFormatYmd` (identical 14-line body). Features may import engine, so the canonical owner already exists. | Delete the feature copy, import `validateAndFormatYmd`; one test proves the guard still rejects a non-date. |
| R-2 | MED | `src/domain/importers/pedigreeOcrParser.ts:normalizeSexLoose` and `src/domain/importers/universalPedigreeImporter.ts:normalizeSexLoose` are identical 21-line functions in sibling importers. | Move to one importer helper module and re-export both call sites. |
| R-3 | MED | `src/components/JournalScreen.tsx:renderInlineTokens` and `src/components/SpeciesMemoScreen.tsx:renderInlineTokens` are identical 19-line token renderers. | One `components` helper (or a `@utils` renderer) imported by both. |
| R-4 | LOW | `src/domain/binder.ts:ensurePrintSafeInkHex` and `src/domain/pedigreePrintStyles.ts:ensurePrintInkHex` are the same 14-line ink guard under two names. | Keep one name in `pedigreePrintStyles`, import it from `binder`. |
| R-5 | LOW | `src/domain/breederShowcase.ts:sanitizeShowcaseFileSlug` and `src/domain/exporters/registry.ts:sanitizeFileSlug` are the same 8-line slug guard. | One slug guard beside the exporter registry. |
| R-6 | MED | `src/utils/useSpeciesReset.ts` is a reusable hook named after this app's subject matter (`speciesName` parameter, 28 references across ten screens). A generic `useKeyedReset(key, reset)` would serve any project. | Rename the file and parameter (`key`), update the 28 references in one pass; the hook's body is already generic. |

Not findings, recorded so the checks are auditable: the four domain `escapeHtml` names all delegate
to `escapeSafeHtml`; the ten domain-word matches in `src/engine/__tests__/jsonStream.test.ts` and
`src/utils/__tests__/webPdfActions.test.ts` are fixture strings (`pedigree-vault-backup`,
`herd-report.pdf`) exercising generic code, not imports of domain logic.

## Files Changed

None — report-only sweep.

SEVERITY: crit=0 high=0 med=4 low=2 info=0

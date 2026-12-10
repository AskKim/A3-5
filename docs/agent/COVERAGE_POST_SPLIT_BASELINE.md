SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Coverage after the engine split: the measured baseline

## PART 1 — FOR HUMANS

The engine is leaving, and it takes its tests with it. This page records what coverage
actually looks like on both sides of that split, so nobody has to guess and nobody spends a
run re-measuring the same tree. There is one surprise in it: removing the engine does **not**
drop the number far, because the engine is covered about as well as the rest of the app. The
thin parts are the screens, the store hooks and the lazy route table, and those all stay.

## PART 2 — FOR AI / DEVELOPERS

**Measured 2026-12-10** on `main` (`1b8e1fee`), with `vitest run --coverage` (v8, 502 test
files, 4,758 passing, 3 skipped, 2 failing — see *Suite health* below). Statement,
branch, function and line percentages in that order.

### Whole repo and both sides of the split

| Set | Statement | Branch | Function | Lines | Statements |
| --- | --- | --- | --- | --- | --- |
| Whole repo (`src/**/*.{ts,tsx}`) | 88.49% | 77.01% | 83.55% | 90.40% | 51,199 |
| Post-split remainder | 88.6% | 77.0% | 82.8% | — | 44,221 |
| Extractable now (`src/engine`, `src/features`, `src/utils`) | 87.6% | — | — | — | 6,978 |

The remainder is `src/**` minus `src/engine/**`, `src/features/**` and `src/utils/**`; it still
contains `src/App.tsx` (50.2% statements) and `src/main.tsx` (0%, boot-locked and not testable
in place). `src/utils/` is measured whole here because the split removes only some of it; the
app-local survivors (`lazyRoute.tsx`, `es2018Shims.ts`, `webFileActions.ts`,
`webPdfActions.ts`) are 78.9%, 79.9%, 88.0% and 91.4% statements.

**Conclusion:** the split moves the global statement figure by about 0.1 point and the function
figure by about 0.75 point. It is not a cliff. The real exposure is thin per-layer margin, not a
collapsing average.

### Per layer (whole repo, before the split)

| Layer | Statements | Branch | Function | Statements counted |
| --- | --- | --- | --- | --- |
| `src/domain/` | 92.8% | 79.1% | 92.5% | 17,581 |
| `src/storage/` | 91.0% | 77.1% | 90.9% | 6,567 |
| `src/native/` | 93.0% | 84.2% | 97.4% | 500 |
| `src/app/` | 88.2% | 75.4% | 87.9% | 821 |
| `src/hooks/` | 87.6% | 72.7% | 80.2% | 4,571 |
| `src/components/` | 83.5% | 75.4% | 77.1% | 13,737 |
| `src/sw.ts` | 98.8% | 97.4% | 100% | 83 |
| `src/engine/` | 88.7% | 79.0% | 92.4% | 4,714 |
| `src/features/` | 83.8% | 70.5% | 94.9% | 881 |
| `src/utils/` | 86.2% | 75.9% | 89.9% | 1,383 |

### `src/components/` by subfolder

| Group | Statements | Branch | Function | Statements counted |
| --- | --- | --- | --- | --- |
| root files (84) | 85.1% | 75.3% | 82.3% | 8,283 |
| `pedigree/` | 93.2% | 82.4% | 90.7% | 797 |
| `external-importer/` | 87.6% | 80.1% | 84.7% | 516 |
| `hub/` | 82.3% | 73.7% | 84.0% | 470 |
| `herd/` | 80.2% | 77.1% | 71.2% | 469 |
| `breeding/` | 91.5% | 70.8% | 89.3% | 445 |
| `feed-ledger/` | 87.3% | 76.4% | 83.9% | 393 |
| `settings-sync/` | 81.0% | 80.0% | 68.0% | 385 |
| `diagnostics/` | 93.9% | 82.7% | 89.3% | 330 |
| `client-crm/` | 88.0% | 73.6% | 89.4% | 275 |
| `economics/` | 55.6% | 66.0% | 50.5% | 248 |
| `speciesDashboard/` | 66.1% | 61.2% | 58.9% | 242 |
| `routes/` (25 lazy descriptors) | 27.4% | 25.0% | 2.1% | 208 |
| `judge/` | 71.3% | 78.0% | 71.3% | 181 |
| `animalEditor/` | 52.5% | 58.6% | 45.5% | 177 |
| `development/` | 87.5% | 80.9% | 88.2% | 128 |
| `print-preview/` | 97.0% | 90.1% | 95.1% | 101 |
| `facility/` | 73.8% | 73.8% | 73.7% | 61 |
| `importExport/` | 82.1% | 82.1% | 66.7% | 28 |

### The biggest genuinely uncovered pots that stay

By uncovered statements, `src/App.tsx` first (162 dark, boot-locked — out of scope). Then:

| File | Statement | Branch | Function | Dark statements |
| --- | --- | --- | --- | --- |
| `src/components/AnimalEditorModal.tsx` | 55.0% | 59.7% | 60.5% | 144 |
| `src/components/ModuleBadgeInspector.tsx` | 64.4% | 59.3% | 68.8% | 78 |
| `src/domain/importers/pedigreeImportCore.ts` | 77.5% | 62.4% | 83.8% | 75 |
| `src/hooks/useWorkspaceStore.ts` | 82.6% | 68.8% | 61.9% | 59 |
| `src/domain/speciesMigration.ts` | 82.7% | 68.7% | 81.6% | 56 |
| `src/storage/webSqliteAdapter.ts` | 91.5% | 81.6% | 83.8% | 56 |
| `src/storage/localSyncFolderHandles.ts` | 89.1% | 80.6% | 86.6% | 54 |
| `src/hooks/workspaceStore/useSpeciesDataActions.ts` | 83.1% | 64.9% | 79.2% | 52 |
| `src/domain/backupArchive.ts` | 89.1% | 77.5% | 70.4% | 51 |
| `src/storage/opfsNamespaceAndCanary.ts` | 89.8% | 83.6% | 89.1% | 51 |
| `src/components/EconomicsLedgerScreen.tsx` | 76.8% | 63.8% | 69.4% | 47 |
| `src/storage/crashLogStore.ts` | 90.0% | 81.7% | 91.7% | 47 |
| `src/components/SchedulerGantt.tsx` | 85.7% | 80.5% | 77.4% | 42 |
| `src/components/GrowthAndSurvivalLab.tsx` | 87.3% | 82.3% | 81.7% | 41 |
| `src/components/SpeciesDashboardScreen.tsx` | 85.8% | 67.8% | 83.1% | 40 |

### Known non-targets: zero-statement files are not gaps

Twenty-odd files under `src/app/ports/`, `src/components/*/types.ts` and
`src/domain/syncOutbox/conflictTypes.ts` measure 0 statements because they are type-only
re-export shims. They cannot gain coverage. Do not write tests for them; record the reason
instead. The same goes for `src/main.tsx` (boot-locked) and everything under `/import/`,
`/export/`, `/upload/` and `/old/` (read-only staging).

### Suite health at this measurement

`src/storage/__tests__/webSqliteAdapterResiduals.test.ts` fails 2 of its tests on this tip
(the `engineName` label and a `ghost` key in the ancestor map). Both failures come from the
same drift: the "JSON-only" boot now gets an ephemeral `sql.js` session, so the adapter takes
its SQL branch. `handoff-coverage-post-split` C1 fixes these two assertions before any
coverage row starts, because a red suite blocks `verify:coverage` and CI.

### How to re-measure

```bash
npx vitest run --coverage --coverage.reportOnFailure \
  --coverage.reporter=json --coverage.reporter=text-summary \
  --coverage.reportsDirectory=.cov-baseline
```

`--coverage.reportOnFailure` is required: without it, a single red test writes no report at all.
Then recompute the post-split remainder (change the `EXTRACT` pattern to match whatever is
actually leaving):

```bash
node -e '
const m=require("./.cov-baseline/coverage-final.json");
const EXTRACT=/^engine\/|^features\/|^utils\//;
let st=0,hit=0,br=0,brh=0,fn=0,fnh=0;
for(const k of Object.keys(m)){
  const rel=k.split("/src/")[1]; if(!rel||EXTRACT.test(rel))continue;
  const s=Object.values(m[k].s), b=Object.values(m[k].b).flat(), f=Object.values(m[k].f);
  st+=s.length; hit+=s.filter(n=>n>0).length;
  br+=b.length; brh+=b.filter(n=>n>0).length;
  fn+=f.length; fnh+=f.filter(n=>n>0).length;
}
console.log("post-split:", st, (100*hit/st).toFixed(2)+"% st", (100*brh/br).toFixed(2)+"% br", (100*fnh/fn).toFixed(2)+"% fn");
'
```

Uncovered line numbers for one file, for a row that needs them:

```bash
node -e '
const m=require("./.cov-baseline/coverage-final.json");
const f="src/components/AnimalEditorModal.tsx";
const x=m[Object.keys(m).find(k=>k.endsWith(f))];
console.log(Object.entries(x.s).filter(([,n])=>n===0).map(([i])=>x.statementMap[i].start.line).sort((a,b)=>a-b).join(","));
'
```

The scripts shard is separate (`npm run coverage:scripts`, include `scripts/**/*.ts`, floor
10/10/10/11, measured 11.97/11.68/11.52/12.35 on 2026-12-05) and does not move the `src/` gate.

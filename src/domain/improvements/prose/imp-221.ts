/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-221, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one frozen-part entry: `loadImprovementsProse()` dynamic-imports the
 * generated `./index.ts` beside this file, so the ledger renders the same words without them
 * riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_221: ImprovementProse = {
  summary: 'Renames the four self-contained engines and their screens: `barnAlerts.ts` → `alerts.ts`, `barnBench.ts` → `bench.ts`, `barnJournal.ts` → `journal.ts`, `barnScheduler.ts` → `scheduler.ts`, `BarnBenchScreen.tsx` → `BenchScreen.tsx`, `BarnJournalScreen.tsx` → `JournalScreen.tsx` and `BarnSchedulerGantt.tsx` → `SchedulerGantt.tsx`, with the six matching test files. Symbols move with them: `BARN_BENCH_*` → `BENCH_*`, `BarnBenchFocusMode` → `BenchFocusMode`, `BarnBenchBatchEntryDraft` → `BenchBatchEntryDraft`, `BarnJournalEntry` → `JournalEntry`, `BarnSchedulerSummary` → `SchedulerSummary`, `BarnGanttLane` / `BarnGanttBarItem` / `BarnGanttTimelineModel` → `Gantt*`, `BarnWorkloadEvaluation` → `WorkloadEvaluation`, and the `barnSchedulerGantt` local identifiers. `src/App.tsx` lost three imports, so `BOOT_ENTRY_LOCK_CHECKSUMS` was regenerated for it. User-facing labels ("Barn Bench", "Barn Journal", "Barn Scheduler Gantt") are deliberately unchanged. Still untouched and now covered by `docs/plans/handoff-barn-store-rename.yaml`: `BarnSettings`, `BarnDatabaseSnapshot`, `BarnTask`, `barnName`, `BarnStore*`, the `--barn-*` CSS tokens and the persisted `barn_settings` / `barn_palette` / `barnName` keys.',
  userIntent: 'With the printable export renamed, the owner asked for every remaining barn-named feature module that is not the store to be clipped too, so the scary application-state rename is the only barn work left. The screen labels stay as they are for now because those are product names, not identifiers.',
  restorePlaybook: [
    'Keep the module, the symbol and the test file on one word per feature: `bench`, `journal`, `scheduler`, `alerts`. A screen that still imports `barnJournal` is the leak this entry removed.',
    'The store layer still owns `BarnSettings`, `BarnTask`, `BarnDatabaseSnapshot`, `barnName`, `BarnStore*` and the persisted `barn_settings` / `barn_palette` keys; do not sweep those from a module rename — they are `handoff-barn-store-rename.yaml`.',
    'Any edit to `src/App.tsx` needs its SHA-256 regenerated in `BOOT_ENTRY_LOCK_CHECKSUMS` in the same change, or the boot-lock test fails.',
  ],
};

/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Clip the Bench, Journal, Scheduler and Alerts Engines Down to Bare Names.
 * PART 2 — FOR AI / DEVELOPERS: IMP-221, retired verbatim from `registry-part-05.ts` into its own
 * module on 2026-12-02 (slice 3 of the file-size handoff). The object and its
 * `prose/imp-221.ts` are unchanged; `IMPROVEMENTS.md` must render identically, and
 * `npm run verify:improvements` is what proves the move was lossless.
 */
import type { ImprovementEntry } from '../types';

export const IMP_221: ImprovementEntry = {
  id: 'IMP-221',
  title: 'Clip the Bench, Journal, Scheduler and Alerts Engines Down to Bare Names',
  category: 'workflow-polish',
  release: 'alpha-3',
  source: 'session',
  decidedOn: '2026-11-29',
  status: 'active',
  files: [
    'src/domain/alerts.ts',
    'src/domain/bench.ts',
    'src/domain/journal.ts',
    'src/domain/scheduler.ts',
    'src/components/BenchScreen.tsx',
    'src/components/JournalScreen.tsx',
    'src/components/SchedulerGantt.tsx',
    'src/domain/__tests__/alerts.test.ts',
    'src/domain/__tests__/bench.test.ts',
    'src/domain/__tests__/journal.test.ts',
    'src/domain/__tests__/scheduler.test.ts',
    'src/components/__tests__/schedulerGantt.render.test.tsx',
    'src/components/__tests__/schedulerGanttLan.render.test.tsx',
    'src/domain/models.ts',
    'src/App.tsx',
    'src/domain/improvementRegistry.ts',
    'src/domain/improvements/registry-part-05.ts',
    'src/domain/README.md',
    'src/components/README.md',
    'EXTRACTION_INVENTORY.md',
    'MODULES.md',
    'IMPROVEMENTS.md',
    'docs/plans/handoff-barn-store-rename.yaml',
  ],
  invariants: [
    {
      filePath: 'src/domain/bench.ts',
      requiredSubstrings: ['BENCH_BCS_PRESETS', 'BenchFocusMode'],
      forbiddenSubstrings: ['BARN_BENCH', 'BarnBench', 'barnBench'],
    },
    {
      filePath: 'src/domain/journal.ts',
      requiredSubstrings: ['JournalEntry'],
      forbiddenSubstrings: ['BarnJournal', 'barnJournal'],
    },
    {
      filePath: 'src/domain/scheduler.ts',
      requiredSubstrings: ['SchedulerSummary', 'GanttLane'],
      forbiddenSubstrings: ['BarnScheduler', 'barnScheduler'],
    },
    {
      filePath: 'src/domain/alerts.ts',
      requiredSubstrings: ['evaluateSpeciesCagesOccupancy'],
      forbiddenSubstrings: ['barnAlerts'],
    },
    {
      filePath: 'src/components/routes/bench.tsx',
      requiredSubstrings: ['BenchScreen'],
      forbiddenSubstrings: ['BarnBenchScreen', 'BarnJournalScreen'],
    },
    {
      filePath: 'src/components/routes/journal.tsx',
      requiredSubstrings: ['JournalScreen'],
      forbiddenSubstrings: ['BarnBenchScreen', 'BarnJournalScreen'],
    },
  ],
};

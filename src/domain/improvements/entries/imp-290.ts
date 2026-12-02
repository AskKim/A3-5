/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Pressure Samples and Verbose Heartbeats Stop Eating the Crash-Log Window.
 * PART 2 — FOR AI / DEVELOPERS: IMP-290, retired verbatim from `registry-part-05.ts` into its own
 * module on 2026-12-02 (slice 4 of the file-size handoff). The object and its
 * `prose/imp-290.ts` are unchanged; `IMPROVEMENTS.md` must render identically, and
 * `npm run verify:improvements` is what proves the move was lossless.
 */
import type { ImprovementEntry } from '../types';

export const IMP_290: ImprovementEntry = {
  id: 'IMP-290',
  title: 'Pressure Samples and Verbose Heartbeats Stop Eating the Crash-Log Window',
  category: 'diagnostics-sync',
  release: 'alpha-3',
  source: 'session',
  decidedOn: '2026-11-30',
  status: 'active',
  files: [
    'src/storage/crashLogger.ts',
    'src/domain/supportBundle.ts',
    'src/components/DiagnosticsAndSupportPanel.tsx',
    'src/components/CrashErrorBoundary.tsx',
    'src/storage/__tests__/crashLoggerRetention.test.ts',
    'src/storage/__tests__/crashLoggerGlobals.test.ts',
    'src/domain/__tests__/supportBundle.test.ts',
    'src/domain/improvements/registry-part-05.ts',
    'scripts/chunk-budget.json',
    'docs/code-spaghetti-audit.md',
    'IMPROVEMENTS.md',
  ],
  invariants: [
    {
      filePath: 'src/storage/crashLogger.ts',
      requiredSubstrings: [
        'PRESSURE_LOG_COOLDOWN_MS',
        'shouldLogPressureSample',
        'MAX_IN_MEMORY_DEBUG_ENTRIES',
        'RETENTION_PRUNE_EVERY_N_WRITES',
        "store.index('timestampMs')",
      ],
      rationale:
        'Removing any one of these puts the heartbeat and the 30-second sampler back in front of real errors in a 500-entry window, or returns the prune to a full-store read.',
    },
    {
      filePath: 'src/domain/supportBundle.ts',
      requiredSubstrings: [
        "mailto:${email ? encodeURIComponent(email) : ''}",
        'none configured',
      ],
      rationale:
        'The draft must keep opening with an empty To field while no support address exists, and must say so in the body.',
    },
  ],
};

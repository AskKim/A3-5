/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-116, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one frozen-part entry: `loadImprovementsProse()` dynamic-imports the
 * generated `./index.ts` beside this file, so the ledger renders the same words without them
 * riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_116: ImprovementProse = {
  summary: 'Milestone 5, third item: `src/utils/perfTiming.ts` provides a bounded recorder that times an async operation, records whether it resolves or rejects, rounds to hundredths and never throws into the caller. `runDestructiveRestore` is wrapped in `restore:destructive`, so every OPFS, rolling and archive restore lands a comparable duration in the process-wide `appPerfTimings` ring without touching the restore logic itself.',
  userIntent: 'Slow restores were reported as “it feels slow”, with no number to compare across barn sizes or releases.',
  restorePlaybook: [
    'Wrap long operations with `appPerfTimings.time(label, fn)`; never let measurement throw into the caller.',
    'Keep the sample ring bounded.',
  ],
};

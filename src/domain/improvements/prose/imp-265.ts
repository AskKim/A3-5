/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-265, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one frozen-part entry: `loadImprovementsProse()` dynamic-imports the
 * generated `./index.ts` beside this file, so the ledger renders the same words without them
 * riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_265: ImprovementProse = {
  summary: 'Adds one exported `parseIsoUtcMs` to `src/domain/models.ts`, the module all three already import, so the refactor adds no static edge: it trims, requires a strict `YYYY-MM-DD`, and returns UTC-midnight milliseconds or `null` for impossible dates. The three local copies are deleted and `modelsDateParsing.test.ts` pins valid, padded, malformed and `2025-02-29` input. Measured: 106 chunks, 628 edges, 25 cycles, largest 687 KiB, precache 7,182 KiB; boot closure 31 chunks / 1,190 KiB, so the boot ceiling moved 1,189 → 1,190 — the shared parser sits in the eager domain chunk while the three deleted copies sat in lazy ones (precache net −1 KiB).',
  userIntent: '`parseIsoUtcMs` existed three times — growth analytics, pedigree analytics and report generators — with three validations; the report copy skipped `.trim()`, so a padded date parsed in analytics but not in reports.',
  restorePlaybook: [
    '`parseIsoUtcMs` lives in `src/domain/models.ts` beside `addDaysIso`; the three consumers import it, so a "fix" that adds a local copy is the regression.',
    'The boot ceiling is 31 chunks / 1,190 KiB after IMP-244; a rise there means something new became eager, not that the budget needs another KiB.',
  ],
};

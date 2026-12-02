/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Diagnostics Show Their Retention and Honor a Saved Support Address.
 * PART 2 — FOR AI / DEVELOPERS: IMP-301, retired verbatim from `registry-part-05.ts` into its own
 * module on 2026-12-02 (slice 4 of the file-size handoff). The object and its
 * `prose/imp-301.ts` are unchanged; `IMPROVEMENTS.md` must render identically, and
 * `npm run verify:improvements` is what proves the move was lossless.
 */
import type { ImprovementEntry } from '../types';

export const IMP_301: ImprovementEntry = {
  id: 'IMP-301',
  title: 'Diagnostics Show Their Retention and Honor a Saved Support Address',
  category: 'diagnostics-sync',
  release: 'alpha-3',
  source: 'session',
  decidedOn: '2026-11-30',
  status: 'active',
  files: [
    'src/storage/crashLogger.ts',
    'src/domain/supportBundle.ts',
    'src/components/DiagnosticsAndSupportPanel.tsx',
    'src/storage/__tests__/crashLogger.test.ts',
    'src/domain/__tests__/supportBundle.test.ts',
    'src/domain/improvements/registry-part-05.ts',
    'scripts/chunk-budget.json',
    'IMPROVEMENTS.md',
  ],
  invariants: [
    {
      filePath: 'src/storage/crashLogger.ts',
      requiredSubstrings: ['normalizeSupportEmail', "openCursor(null, 'prev')", 'MAX_IDB_ENTRIES'],
      rationale:
        'Dropping the address normalizer or the capped cursor read brings back a discarded recipient and a full-store read.',
    },
    {
      filePath: 'src/domain/supportBundle.ts',
      requiredSubstrings: ['MAX_BUNDLE_LOG_ENTRIES'],
      rationale:
        'Without the cap a mail bundle grows with the store; 200 newest entries explain a failure without shipping everything.',
    },
  ],
};

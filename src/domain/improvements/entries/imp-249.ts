/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Cover Calendar Export Delivery Modes and Google Calendar Sync Fallbacks.
 * PART 2 — FOR AI / DEVELOPERS: IMP-249, retired verbatim from `registry-part-05.ts` into its own
 * module on 2026-12-02 (slice 4 of the file-size handoff). The object and its
 * `prose/imp-249.ts` are unchanged; `IMPROVEMENTS.md` must render identically, and
 * `npm run verify:improvements` is what proves the move was lossless.
 */
import type { ImprovementEntry } from '../types';

export const IMP_249: ImprovementEntry = {
  id: 'IMP-249',
  title: 'Cover Calendar Export Delivery Modes and Google Calendar Sync Fallbacks',
  category: 'workflow-polish',
  release: 'alpha-3',
  source: 'session',
  decidedOn: '2026-11-29',
  status: 'active',
  files: [
    'src/hooks/__tests__/calendarExportAndGoogleSync.test.tsx',
    'src/domain/improvements/registry-part-05.ts',
    'docs/plans/handoff-coverage-ratchet.yaml',
    'vitest.config.ts',
    'IMPROVEMENTS.md',
  ],
  invariants: [
    {
      filePath: 'src/hooks/__tests__/calendarExportAndGoogleSync.test.tsx',
      requiredSubstrings: [
        'Device is offline —',
        'Google session unavailable —',
        'Could not reach Google Calendar —',
        'Added 1 to Google Calendar; saved offline .ICS fallback for remaining',
      ],
      rationale:
        'These four are the sentences a breeder acts on when Google is unreachable, offline, or only partly saved; losing one leaves the fallback untested and the calendar silently empty.',
    },
    {
      filePath: 'vitest.config.ts',
      requiredSubstrings: ["'src/hooks/**': { statements:", "'src/components/**': { statements:"],
      rationale:
        'Shape tokens, not numbers: the newest entry that raises a floor owns its value, so an older pin would break the next ratchet. Deleting the block is what this catches.',
    },
  ],
};

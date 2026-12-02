/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Say “Could Not Reach Open-Meteo” Instead of “Failed to Fetch”.
 * PART 2 — FOR AI / DEVELOPERS: IMP-166, retired verbatim from `registry-part-05.ts` into its own
 * module on 2026-12-02 (slice 3 of the file-size handoff). The object and its
 * `prose/imp-166.ts` are unchanged; `IMPROVEMENTS.md` must render identically, and
 * `npm run verify:improvements` is what proves the move was lossless.
 */
import type { ImprovementEntry } from '../types';

export const IMP_166: ImprovementEntry = {
  id: 'IMP-166',
  title: 'Say “Could Not Reach Open-Meteo” Instead of “Failed to Fetch”',
  category: 'diagnostics-sync',
  release: 'alpha-3',
  source: 'session',
  decidedOn: '2026-11-28',
  status: 'active',
  files: [
    'src/storage/weatherForecast.ts',
    'src/storage/__tests__/weatherForecast.test.ts',
    'src/domain/improvements/registry-part-05.ts',
    'IMPROVEMENTS.md',
  ],
  invariants: [
    {
      filePath: 'src/storage/weatherForecast.ts',
      requiredSubstrings: [
        'describeWeatherRequestFailure',
        'Could not reach Open-Meteo — check your internet connection and try again.',
      ],
      rationale:
        'Both catch blocks must keep routing through the helper; a direct `err.message` return would bring back the raw browser string the fix exists to remove.',
    },
    {
      filePath: 'src/storage/__tests__/weatherForecast.test.ts',
      requiredSubstrings: ['CONNECTION_MESSAGE', "new TypeError('Failed to fetch')"],
      rationale:
        'The tests pin the user-visible copy and the exact browser error shape that triggered the fix, so a message change is a deliberate test edit.',
    },
  ],
};

/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Cover the Weather Client and the LAN WebRTC Transport.
 * PART 2 — FOR AI / DEVELOPERS: IMP-164, retired verbatim from `registry-part-05.ts` into its own
 * module on 2026-12-02 (slice 3 of the file-size handoff). The object and its
 * `prose/imp-164.ts` are unchanged; `IMPROVEMENTS.md` must render identically, and
 * `npm run verify:improvements` is what proves the move was lossless.
 */
import type { ImprovementEntry } from '../types';

export const IMP_164: ImprovementEntry = {
  id: 'IMP-164',
  title: 'Cover the Weather Client and the LAN WebRTC Transport',
  category: 'diagnostics-sync',
  release: 'alpha-3',
  source: 'session',
  decidedOn: '2026-11-28',
  status: 'active',
  files: [
    'vitest.config.ts',
    'src/storage/__tests__/weatherForecast.test.ts',
    'src/engine/storage/__tests__/lanWebRtcTransport.test.ts',
    'src/domain/improvements/registry-part-05.ts',
    'IMPROVEMENTS.md',
  ],
  invariants: [
    {
      filePath: 'vitest.config.ts',
      requiredSubstrings: ['thresholds:', "'src/components/**'", "'src/storage/**'"],
    },
    {
      filePath: 'src/storage/__tests__/weatherForecast.test.ts',
      requiredSubstrings: ['Manual App Offline Mode', 'Location lookup failed (HTTP 503)', 'pedigree.weatherForecast.cache.v1'],
    },
    {
      filePath: 'src/engine/storage/__tests__/lanWebRtcTransport.test.ts',
      requiredSubstrings: ['FakePeerConnection', 'engine-lan-chunk-v1', 'LAN DataChannel is not open yet'],
    },
  ],
};

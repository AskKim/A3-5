/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: A dev page load no longer logs two WebSocket errors for a live-reload client
 * this preview never wanted. The client still loaded through the React refresh runtime; now it is a
 * stub that cannot dial anything.
 * PART 2 — FOR AI / DEVELOPERS: IMP-414 (click-through audit: dev WebSocket console noise).
 */
import type { ImprovementEntry } from '../types';

export const IMP_414: ImprovementEntry = {
  id: 'IMP-414',
  claimToken: 'b3d48524-256b-47e1-bd50-a95a4091f977',
  title: 'The HMR Client Stops Dialling A Socket It Was Never Given',
  category: 'stability-pwa',
  release: 'post-alpha.3',
  source: 'session',
  decidedOn: '2026-12-01',
  status: 'active',
  files: ['vite.config.ts'],
  invariants: [
    {
      filePath: 'vite.config.ts',
      requiredSubstrings: ['stubViteHmrClientPlugin', "'/@vite/client'"],
    },
    {
      // The stub text lives in its own module so the served string and the tested one cannot drift;
      // the socket refusal this entry pins is still the stub's `createHotContext`.
      filePath: 'src/app/devHmrClientStub.ts',
      requiredSubstrings: ['createHotContext'],
    },
  ],
};

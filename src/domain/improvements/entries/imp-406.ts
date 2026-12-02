/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Browser detection stopped being one "old browser" flag. The app now names the
 * browser it is really in — Firefox on Android is not Firefox on Windows — and shows the user what to
 * do next and how the other browsers on their device would treat their records.
 * PART 2 — FOR AI / DEVELOPERS: IMP-406, allocated from `claims/IMP-406.json` (claimToken below).
 * Registered through the generated `./index.ts`; do not move this entry into a `registry-part-0N.ts`
 * file. Prose lives in `../prose/imp-406.ts`.
 */

import type { ImprovementEntry } from '../types';

export const IMP_406: ImprovementEntry = {
  id: 'IMP-406',
  claimToken: '48793aa5-e650-41a1-b57d-800b7f5c4cac',
  title: 'Browser Identity, Install Path and the Per-Platform Option Matrix',
  category: 'stability-pwa',
  release: 'alpha-3',
  source: 'session',
  decidedOn: '2026-12-01',
  status: 'active',
  files: [
    'src/engine/primitives/deviceCapabilityProfile.ts',
    'src/domain/deviceCapability.ts',
    'src/storage/deviceCapabilityDetector.ts',
    'src/components/DeviceCapabilityCard.tsx',
    'src/engine/__tests__/deviceCapabilityProfile.test.ts',
    'EXTRACTION_INVENTORY.md',
    'src/engine/README.md',
  ],
  invariants: [
    {
      filePath: 'src/engine/primitives/deviceCapabilityProfile.ts',
      requiredSubstrings: [
        'buildBrowserRuntimeReport',
        'detectBrowserIdentity',
        'firefox-android',
        'ios-third-party',
        'brandVersionMajor',
        'parseBrandVersionMajor',
        'brandVersionFromHints',
        'crios\\/',
      ],
    },
    {
      filePath: 'src/domain/deviceCapability.ts',
      requiredSubstrings: ['buildBrowserRuntimeReport', 'BrowserRuntimeReport'],
    },
    {
      filePath: 'src/storage/deviceCapabilityDetector.ts',
      requiredSubstrings: ['displayModeStandalone', 'braveHint', 'brandPlatform'],
    },
    {
      filePath: 'src/components/DeviceCapabilityCard.tsx',
      requiredSubstrings: ['browserReport', 'This Browser', 'Browser Paths'],
    },
  ],
};

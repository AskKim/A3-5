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
      rationale:
        'The brand × platform split is the whole change: collapsing it back to one browser name is exactly the defect that made "Firefox" advice wrong on three platforms at once.',
    },
    {
      filePath: 'src/domain/deviceCapability.ts',
      requiredSubstrings: ['buildBrowserRuntimeReport', 'BrowserRuntimeReport'],
      rationale:
        'Components read the guidance through the domain facade; a direct engine import from the card would break the layer rule the extraction gate enforces.',
    },
    {
      filePath: 'src/storage/deviceCapabilityDetector.ts',
      requiredSubstrings: ['displayModeStandalone', 'braveHint', 'brandPlatform'],
      rationale:
        'Identity needs signals a user agent cannot give: whether the app is already installed, Brave’s Chrome-shaped UA, and the client-hint platform that survives UA reduction.',
    },
    {
      filePath: 'src/components/DeviceCapabilityCard.tsx',
      requiredSubstrings: ['browserReport', 'This Browser', 'Browser Paths'],
      rationale:
        'The matrix is the user-facing half: without the current-browser marker and the option list the card is back to a single opaque warning.',
    },
  ],
};

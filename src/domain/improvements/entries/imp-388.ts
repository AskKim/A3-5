/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Browser detection stopped being one "old browser" flag. The app now names the
 * browser it is really in — Firefox on Android is not Firefox on Windows — and shows the user what to
 * do next and how the other browsers on their device would treat their records.
 * PART 2 — FOR AI / DEVELOPERS: IMP-388, allocated from `claims/IMP-388.json` (claimToken below).
 * Registered through the generated `./index.ts`; do not move this entry into a `registry-part-0N.ts`
 * file. Prose lives in `../prose/imp-388.ts`.
 */

import type { ImprovementEntry } from '../types';

export const IMP_388: ImprovementEntry = {
  id: 'IMP-388',
  claimToken: 'd0bb004e-0cb5-4041-9ca9-647b5f073bae',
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

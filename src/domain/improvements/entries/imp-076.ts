/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Older-Browser Performance, Zero-Dep ES2018+ Shims & Graceful CSS/API Fallbacks.
 * PART 2 — FOR AI / DEVELOPERS: IMP-076, retired verbatim from `registry-part-05.ts` into its own
 * module on 2026-12-02. The object and its `prose/imp-076.ts` are unchanged; `IMPROVEMENTS.md`
 * must render identically, and `npm run verify:improvements` is what proves the move was lossless.
 */
import type { ImprovementEntry } from '../types';

export const IMP_076: ImprovementEntry = {
  id: 'IMP-076',
  title: 'Older-Browser Performance, Zero-Dep ES2018+ Shims & Graceful CSS/API Fallbacks',
  category: 'stability-pwa',
  source: 'session',
  release: 'alpha-3',
  files: [
    'src/utils/es2018Shims.ts',
    'src/storage/weatherForecast.ts',
    'src/storage/deviceCapabilityDetector.ts',
    'src/index.css',
    'src/components/HerdScreen.tsx',
    'src/components/SpeciesDashboardScreen.tsx',
    'src/components/FeedLedgerScreen.tsx',
    'src/components/AnimalPhotoGallery.tsx',
    'src/storage/__tests__/es2018AndPwaUpdate.test.ts',
  ],
  invariants: [
    {
      filePath: 'src/utils/es2018Shims.ts',
      requiredSubstrings: [
        'queueMicrotaskShim',
        'objectHasOwnShim',
        'stringReplaceAllShim',
        'arrayAtShim',
        'stringAtShim',
      ],
    },
    {
      filePath: 'src/storage/weatherForecast.ts',
      requiredSubstrings: [
        "typeof AbortController === 'function' ? new AbortController() : null",
        'if (timer !== null) clearTimeout(timer);',
      ],
    },
    {
      filePath: 'src/index.css',
      requiredSubstrings: [
        '@supports not (height: 1dvh)',
        'html.pedigree-low-power',
        'prefers-reduced-transparency: reduce',
        'prefers-reduced-motion: reduce',
      ],
    },
    {
      filePath: 'src/storage/deviceCapabilityDetector.ts',
      requiredSubstrings: [
        'isLegacyOrLowPowerDevice',
        "classList.toggle('pedigree-low-power'",
        "classList.remove('pedigree-low-power')",
      ],
    },
  ],
};

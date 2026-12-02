/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: A current iPhone no longer gets "Older Browser Compatibility Mode Active".
 * The phone is fine; the warning was reading a photo-compression gap as old age.
 * PART 2 — FOR AI / DEVELOPERS: IMP-420, allocated from `claims/IMP-420.json` (claimToken below).
 *
 * `assessGenericBrowserCompatibility()` pushed every capability gap into the same list it used for
 * version evidence, so iOS Safari — which cannot encode WebP from a canvas on any version, the type
 * is silently ignored and PNG comes back — tripped `isOutdatedBrowser` while the capability card
 * beside it correctly named the browser, its surface and "best available". The verdict is now
 * version-only (iOS < 15, Safari < 15, Chrome < 95, Firefox < 102, Android < 10); the WebP and
 * `createImageBitmap` gaps stay in `unavailableFeatures`, where the card names the fallback.
 *
 * Registered through the generated `./index.ts`; do not move it into a `registry-part-0N.ts` file.
 */
import type { ImprovementEntry } from '../types';

export const IMP_420: ImprovementEntry = {
  id: 'IMP-420',
  claimToken: '9aab27d7-b9b0-457b-b48a-ef216e7cead7',
  title: 'A Current iPhone Is Not An Old Browser',
  category: 'stability-pwa',
  release: 'post-alpha.3',
  source: 'session',
  decidedOn: '2026-12-01',
  status: 'active',
  files: [
    'src/engine/primitives/deviceCapabilityProfile.ts',
    'src/domain/__tests__/deviceCapability.test.ts',
  ],
  invariants: [
    {
      filePath: 'src/engine/primitives/deviceCapabilityProfile.ts',
      requiredSubstrings: ['const isOutdatedBrowser = outdatedReasons.length > 0;'],
      forbiddenSubstrings: [
        "outdatedReasons.push('Browser canvas lacks WebP encoding",
        "outdatedReasons.push('Browser lacks hardware createImageBitmap",
      ],
      rationale:
        'A feature gap is not age. iOS Safari on every version fails the canvas WebP probe by design, so folding that probe into the version list makes "Older Browser Compatibility Mode" fire on the newest phone — the exact false positive a keeper reads as the app being broken. Version majors decide the verdict; a capability gap belongs in `unavailableFeatures`, where the card names what replaces it.',
    },
    {
      filePath: 'src/domain/__tests__/deviceCapability.test.ts',
      requiredSubstrings: ['keeps a capability gap out of the outdated verdict on a current iPhone'],
      rationale:
        'The regression this guards is invisible on desktop Chromium, which supports WebP encoding: only an iOS user agent with both probes false shows it, so the test pins that exact combination (iOS 17.5, no WebP, no createImageBitmap) and expects an empty `outdatedReasons` with the WebP gap still listed.',
    },
  ],
};

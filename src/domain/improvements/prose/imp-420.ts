/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-420, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one entry: `loadImprovementsProse()` dynamic-imports the generated
 * `./index.ts` beside this file, so the ledger renders exactly what this module holds without
 * these strings riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_420: ImprovementProse = {
  summary:
    '`assessGenericBrowserCompatibility()` kept one list for two different kinds of news: browser and OS version majors below a floor, and live capability probes that failed. `isOutdatedBrowser` was `outdatedReasons.length > 0`, so any failed probe read as age. On a current iPhone that meant the Fox-red "Older Browser Compatibility Mode Active" banner sat on the Home and Settings screens while the capability card right beside it reported the surface correctly — "This Browser", WebKit, "best available" — because the card reads the identity model, not this flag. iOS Safari cannot encode WebP from a canvas on any version (the requested type is silently ignored and PNG comes back), so the probe fails by design on the newest hardware, and older WebKit also lacks `createImageBitmap`. Both probes are once again only what they are: entries in `unavailableFeatures`, where the card names the WebP fallback to JPEG and the classic image decoder. The verdict is version evidence alone — iOS below 15, Safari below 15, Chrome below 95, Firefox below 102, Android below 10 — and `outdatedReasons` now carries nothing else. A regression test pins iOS 17.5 with both probes false and expects an empty reason list with the WebP gap still reported as a limit; the old tests stayed valid because they used an iOS 14 user agent, which is genuinely outdated. The banner text and its Backups & Compatibility button are unchanged — they simply stop appearing for a phone that is not old.',
  userIntent:
    'The owner photographed the production build on an iPhone 15 in Safari and asked for the browser to be fixed: only the alert box was wrong, because the capability card already identified the browser and called it the best available option.',
  restorePlaybook: [
    'Re-adding a capability probe to `outdatedReasons` restores the false positive; the forbidden substrings in the entry make `verify:improvements` fail if either returns.',
    'If a probe ever should count as age, prove it first: a version floor is testable from a user agent, a silent-failure probe is not — pin the browser and version where it fails and add the reason behind that check.',
    'The banner needs no edit to disappear or return: it renders from `isOutdatedBrowser`, so the fix lives entirely in the assessment.',
  ],
};

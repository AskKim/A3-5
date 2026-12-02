/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-534.
 * PART 2 — FOR AI / DEVELOPERS: Lazily resolved prose, see `loadImprovementsProse()`.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_534: ImprovementProse = {
  summary:
    'Three component catch arms had never run in a test: the print preview\'s copy-to-clipboard refusal, the photo gallery\'s full-size hydration refusal, and the crash boundary\'s support-bundle build refusal. Each now renders the component with its dependency rejecting and asserts what the user is told — the "Could Not Copy Summary" alert with the error text and the download/print alternative, the "Could not load full photo" banner with the media diagnostic naming the photo, and the bundle error as visible feedback — while also asserting that the success message did not appear, so a regression that swallows the error cannot pass by being quiet.',
  userIntent:
    'These are the three places where a failure previously had no test at all, and each one is a moment where a user is already in trouble: a print summary that will not copy, a photo that will not load, an error report that will not package. The value of the test is the negative assertion as much as the message.',
  restorePlaybook: [
    'Stub the dependency the arm guards (`copyTextWithFallback`, the photo loader, `buildSupportBundleZipOffThread`); never reach the catch by weakening the component.',
    'The crash-boundary case needs `waitFor`: its handler imports the support bundle module dynamically, so the rejection lands a tick after the click.',
    'The gallery case builds its own photo literal because the predefined sample snapshot ships no `animalPhotos`.',
  ],
};

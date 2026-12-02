/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-573, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS: Lazily resolved prose for one entry.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_573: ImprovementProse = {
  summary:
    'Three seams closed and the rest written down. `src/storage/__tests__/pwaUpdateFinalSeams.test.ts` drives `checkForPwaUpdateNow` with a registration whose `update()` rejects (the catch that answers `unavailable` instead of throwing) and `initPwaUpdater`’s `onRegisteredSW` with no registration at all; the banner test now also unmounts the hook before a later policy change, covering the effect cleanup. `src/components/__tests__/pwaInstallDialog.render.test.tsx` closes the iOS guide with Escape — the dialog hook’s own `onClose`, the only public render path that reaches it. `src/domain/__tests__/geneticsEngineFinalArms.test.ts` gained five provenance cases: a heterozygous pair split between both parents, a queen taking one X from the sire and the other from a son, a queen whose son proves the X a homozygous dam does not carry, a sire-supplied X with the rest unknown, and a kit homozygous for the subject’s first allele. Measured on the full 371-file / 3,430-test run (before → after, uncovered statements): `pwaUpdateManager.ts` 2 → 0, `PWAInstallButton.tsx` 1 → 0, `geneticsEngine.ts` 17 → 11, all of which are now recorded in `docs/agent/COVERAGE_DARK_LINES.md` as unreachable by design with the call-site property that makes them so. Whole-tree totals moved 83.05/71.25/75.01/85.06 → 83.06/71.26/75.02/85.07 and the coverage floors in `vitest.config.ts` were re-derived from that run as measured minus one point: global 82/70/74/84, domain 89/75/87/91, components 69/62/59/71, storage 86/73/87/89, hooks 85/70/78/87, engine 81/70/89/83.',
  userIntent:
    'A coverage ratchet that never states where it stops is just a standing promise; this entry is the statement — the last dark lines are either tested through what the app actually calls, or named with the reason they cannot be.',
  restorePlaybook: [
    'Reproduce a dark line before writing anything: run the affected suites with `--coverage.include` and read the statement map, because a “dark” line is often the `return` inside a guard that is only unreachable when its call sites exclude the state.',
    'For `PWAInstallButton` line 26 the honest path is Escape: `useAccessibleDialog` calls `onClose` from its keydown handler, so a `fireEvent.keyDown(document, { key: \'Escape\' })` after opening the guide is a real user action, not a hook poke.',
    'For the inference arms (1953/1966/1973/2089), do not hunt a genotype: `inferHiddenAlleles` never fills a slot with an allele the subject already shows, so a homozygous pair can never carry an inferred second allele and slot 1 is never the inferred one.',
    'When a floor rises, derive it from a fresh `coverage-summary.json` (measured minus one point, truncated) and say which run it came from in the comment beside it — never round a measurement by hand.',
  ],
};

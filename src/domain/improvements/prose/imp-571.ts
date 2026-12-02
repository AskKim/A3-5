/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-571, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS: Lazily resolved prose for one entry.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_571: ImprovementProse = {
  summary:
    'Two surfaces, each driven only through its public API. `src/domain/__tests__/geneticsEngineFinalArms.test.ts` (7 tests) asks `analyzeAlleleProvenance` for the inferred second allele with `includeInferred` and records who gets credit: the sire when he carries it, the dam when she does, and the kit when neither parent does; then it takes a queen whose only recorded offspring is a daughter (the second X stays `unknown`) and a queen proven by a son (the son is the source, detail `Inferred from son Animal kit0 (oY)`), plus the homozygous-dam queen whose first X comes from the dam and the second from the son. `setLocusInGenotypeString` stores a male cat pair with `Y` in the second slot whatever order it arrives in. `src/components/__tests__/pwaInstallDialog.render.test.tsx` (4 tests) opens the iPhone guide and closes it from Done, closes it from the corner X, renders the plain card variant, and renders nothing where no install path exists. Measured on the same tree with the same exclusion set (full `vitest run --coverage`): `geneticsEngine.ts` 98.34% statements / 88.64% branches / 100% functions / 98.98% lines with 17 uncovered (1010/1027) → 98.53 / 88.93 / 100 / 98.98 with 15 uncovered (1012/1027); `PWAInstallButton.tsx` 73.68 / 73.33 / 42.85 / 72.22 with 5 uncovered (14/19) → 94.73 / 93.33 / 85.71 / 94.44 with 1 uncovered (18/19); whole-tree 82.99 / 71.19 / 74.93 / 85.00 → 83.04 / 71.25 / 74.98 / 85.05. No floor, threshold, include-list or exclusion was touched.',
  userIntent:
    'A breeder is told “dam” or “offspring” on an allele nobody typed in, and a phone owner is told how to install the app — both are sentences that must be right the first time, on a device where the reader cannot debug them.',
  restorePlaybook: [
    'Drive `analyzeAlleleProvenance` with `{ includeInferred: true }` and build the herd as `[subject, ...parents, ...kits]`; the function only sees the animals you hand it.',
    'Keep the three inferred-allele cases: sire-carries, dam-carries and kit-proves. They are the difference between a provenance claim and a guess.',
    'Render the button inside `InstallPromptPortProvider` with a plain object port; the dialog is reachable only through the iOS button, so click it before asserting on the dialog.',
    'Still dark and left unreachable on purpose: the `isInstalled` early return’s statement mapping (asserted through an empty render) and the defensive selection arm in `geneticsEngine.ts` at 306.',
  ],
};

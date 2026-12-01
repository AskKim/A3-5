/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-208, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one frozen-part entry: `loadImprovementsProse()` dynamic-imports the
 * generated `./index.ts` beside this file, so the ledger renders the same words without them
 * riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_208: ImprovementProse = {
  summary: '`scripts/chunk-budget.json` now pins what the build in front of it measures, and `scripts/verify-chunk-graph.ts` fails when any of it grows: chunk count (106), static edges (621), the largest single chunk (549 KiB, currently the improvement registry), precache entries (143) and precache on-disk bytes (6,985 KiB, read from the manifest embedded in `dist/sw.js`), plus the boot closure — all 31 chunks reachable through static imports from the entry chunk, 1,183 KiB — held as an explicit allowlist with a byte ceiling, so a new module joining the boot path fails until it is either lazy-loaded or declared. A precache entry with no file behind it fails too. `--write-budget` re-measures, and `--budget <path>` points the gate at an alternative file so it can be proven to fail: a deliberately tightened copy of the budget produced five failures (chunk count, largest chunk, precache entries, a boot chunk that appeared, one that vanished) with exit 1. Two details the first cut got wrong and the gate now handles: the precache URL is resolved path-first with a unique-basename fallback, because `android-icons/mipmap-*` share base names across densities and a base-name lookup over-counted by 503 KiB; and the resolution is base-independent, so the Pages deploy’s `--base=/<repo>/` build measures the same 143 entries / 6,985 KiB as the root build. The ratchet then caught its own author: registering this entry grew the registry chunk by 3 KiB and the next build failed the size ceiling, which is the re-measure flow working rather than a budget to relax. Both `ci.yml` and `deploy-pages.yml` already run `verify:chunks` after their build, so the budget fails CI.',
  userIntent: '`verify:chunks` only failed on a new circular chunk import, so the other ways a release gets slower shipped silently: one more chunk per feature, one more static edge, a lazy chunk quietly pulled into the boot path, a fat chunk, or a precache set that grows until the first install is painful on a phone. The numbers existed in the build log and nowhere else, so nobody could see them move between releases.',
  restorePlaybook: [
    'Re-measure only from a fresh `npm run build`: the script warns when `dist/assets` is older than `src/`, and a stale build bakes the wrong numbers into the budget.',
    'The budget is exact, so a legitimate size change (a new screen, a dependency bump) needs `npm run verify:chunks -- --write-budget` in that same commit, with the diff read first — that is the point of a ratchet, not a nuisance to bypass.',
    'Precache sizes are the on-disk sum, not the plugin’s compressed estimate in the build log (which prints a smaller figure); do not mix the two when editing the file by hand.',
    'A boot-chunk addition is almost always a missing `lazy()`: check the entry chunk’s static imports before adding the name to the allowlist.',
  ],
};

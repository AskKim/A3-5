/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-088, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one frozen-part entry: `loadImprovementsProse()` dynamic-imports the
 * generated `./index.ts` beside this file, so the ledger renders the same words without them
 * riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_088: ImprovementProse = {
  summary: 'Excluding the lazily-imported improvement registry (`improvement-registry-*.js`) and its rationale prose (`rationales-*.js`) from the Workbox precache was measured and rejected: it trimmed install weight from 113 files / 4.64 MB to 111 / 4.35 MB, but it also meant a device that opened the developer diagnostics panel for the first time while offline got a load error there. In an offline-first app every reachable screen must work with no network, so both chunks stay in `globPatterns` and the exclusion/runtime-cache pair was removed. If install weight ever needs to shrink again, shrink the registry data itself — never the offline capability.',
  userIntent: 'Keep every reachable feature working on a first run with no network, without paying for it with a panel that only fails offline.',
  restorePlaybook: [
    'Do not exclude `improvement-registry-*.js` or `rationales-*.js` from `globPatterns`; a lazy import is still reachable, and reachable means precached.',
    'Before any future precache trim, test the screen offline on a device that has never visited it — the online path hides this class of bug completely.',
    'Genuine offline-safe savings must come from smaller registry data, not from dropping a feature out of the precache.',
  ],
};

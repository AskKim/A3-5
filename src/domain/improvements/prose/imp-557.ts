/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-557, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one frozen-part entry: `loadImprovementsProse()` dynamic-imports the
 * generated `./index.ts` beside this file, so the ledger renders the same words without them
 * riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_557: ImprovementProse = {
  summary:
    '`src/components/HerdScreen.tsx` was 3,130 lines, and the biggest state-free block in it was the derivation half: the filter-tab counts, the carrier-lineage map, the filter+sort pass, the virtual-window slice, the carrier map built per render and the COI map. Those six `useMemo` bodies are now `src/components/herd/herdSelectors.ts` (230 lines, six exported functions), moved verbatim: `countHerdFilterTabCounts`, `buildFullCarrierAnalysisById`, `filterAndSortHerdAnimals`, `sliceVisibleHerdAnimals`, `buildCarrierAnalysisById` and `buildVisibleCoiByAnimalId`. Each takes exactly the inputs its old dependency array named, and the screen keeps the same `useMemo` wrappers, dependency arrays and call order, so hook order, `HERD_PAGE_SIZE`, the virtual window bounds, the conflicts-first priority and every sort tie-break are unchanged. The screen is 3,036 lines. A render harness drives the screen through 13 states — the default list, a search, the Doe/Archived/Withdrawal tabs, five sort orders, the carrier filter, a bulk selection and the single-animal profile — and serialises `container.innerHTML` for each; a worktree pinned at `bf3b5dc0` and the new tree both produce 216,637 bytes of markup with SHA-256 `6792462d…` and a 224,700-byte JSON dump with SHA-256 `8a4f64bc…`, byte-identical under `cmp`. `crypto.randomUUID` is seeded with a counter and both runs ran on the same UTC day, so no path, timestamp or id was normalised. `herdSelectors.test.ts` (17 tests) covers the module directly, and the component, storage, p2p and herd suites pass unchanged.',
  userIntent:
    'Let someone change how the herd list counts, filters or sorts without scrolling through three thousand lines of markup, and let that maths be tested without mounting the screen.',
  restorePlaybook: [
    'The selectors are pure by contract: they take plain arrays and maps and return them. Do not import React, the store or `HerdScreen` into `herdSelectors.ts` — the screen owns state, the module owns arithmetic.',
    'Dependency arrays are behaviour. The screen passes exactly the fields its old array listed (`herdVirtual.windowRange.startIndex` / `.endIndex`, not the whole range object), so a re-render that previously reused a memo must still reuse it.',
    'Sort stability is part of the contract: `sortBy: "default"` returns the filtered array itself, and every other order falls back to `localeCompare` on names so equal keys keep a deterministic order.',
    'The conflicts-first and withdrawal-soonest priorities come from `getConflictSortPriority` and `buildWithdrawalByAnimalMap`; re-run the 13-state harness against `bf3b5dc0` before changing either, and any byte difference is a real reorder.',
    'The COI builder returns the shared map untouched when every visible animal is already present, and copies before adding new entries — keep that identity so downstream memos do not recompute.',
  ],
};

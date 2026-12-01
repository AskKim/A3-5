/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-242, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one frozen-part entry: `loadImprovementsProse()` dynamic-imports the
 * generated `./index.ts` beside this file, so the ledger renders the same words without them
 * riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_242: ImprovementProse = {
  summary: 'Adds `pedigreeNeighborhood.load.test.tsx` (7 cases) against a real `useWorkspaceStore` mounted with the memory adapter, so the paths run through the hook rather than a re-implementation. Depth is pinned exactly: zero returns just the root, one returns the parents, two adds the grandparent, an unclamped 99 stops at eight generations, and a negative depth falls back to the root. Blank and repeated roots are dropped, so a duplicate id cannot double-walk the same lineage. When the adapter can answer `queryPedigreeNeighborhood`, the hook delegates to it with the cleaned roots and the clamped depth, and the adapter rows are what comes back. The two archive cases are the offloaded heritage path: a stub whose parent sits in an OPFS herd archive returns the parent and records exactly one archive read, a second walk in the same session does not read it again, and an unreadable archive leaves the stub usable instead of throwing. `useWorkspaceStore.ts` goes 30.89% to 33.57% statements (1,707 dark), 22.01% to 24.93% branches, 28.57% to 29.13% functions, 31.84% to 34.36% lines, and the hooks area rises to 50.96/40.01/47.23/51.72, so the hooks floors move in the same commit to 49/39/46/50 (was 48/37/45/49). Totals are 70.52/60.55/60.45/72.27 over 1,621 tests. Probing paid off twice: the hook startup auto-repair strips a `sireId` that points at an animal missing from the snapshot, so a fixture whose parent exists only in the archive loses the link before the loader runs and the archive test needs the parent stub present; and the store reads `snapshotRef`, not the rendered snapshot, so the first assertions on a dangling link saw an empty parent.',
  userIntent: '`useWorkspaceStore` is the largest uncovered file in `src/` (1,776 statements dark) and the coverage row that owns it was reassigned here when the `/engine` and use-barn chats closed. The first slice is the pedigree neighbourhood: it decides which ancestors a breeder sees when they open a pedigree, it is the only reader of the per-session ancestor cache and of the offloaded OPFS herd archives, and a wrong depth or a missed hydration paints the wrong generation or an empty parent box on a real record.',
  restorePlaybook: [
    'The startup health repair (`repairBarnDataHealth`) drops a `sireId` / `damId` that points at an animal absent from the snapshot, and it writes the repaired snapshot back before the loader runs. A fixture that models an offloaded parent must include the parent stub, or the link disappears and the archive is never consulted.',
    'Inside `loadPedigreeNeighborhood` the snapshot comes from `snapshotRef`, not from the rendered `snapshot` state, so assert against what the loader returns rather than what the hook renders.',
    'Offloaded archives are read once per mounted store (`loadedPedigreeArchiveKeysRef`); the ancestor cache is a 256-entry LRU keyed by animal id. A second walk must not re-read the archive, which is what the two-call assertion pins.',
    'The OPFS mock in this suite replaces only `isOpfsSupported` and `loadOpfsHerdArchive` through `importOriginal`; keep it that way so the boot path still gets the real helpers.',
  ],
};

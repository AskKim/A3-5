/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-158, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one frozen-part entry: `loadImprovementsProse()` dynamic-imports the
 * generated `./index.ts` beside this file, so the ledger renders the same words without them
 * riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_158: ImprovementProse = {
  summary: 'The home view is now declared with the same `lazyNamedRoute` helper as the other 22 routes and rendered inside its own `Suspense` with the `All Species` skeleton, so `src/App.tsx` no longer imports it eagerly. The entry chunk drops from 395,880 to 350,131 bytes (-45,749, -11.6%) and `HomeSpeciesScreen` becomes its own 26,848-byte chunk that Workbox precaches like the rest. Every view module in the shell is now a dynamic import, so rolldown emits one chunk per view without any new grouping rule; the existing `codeSplitting.groups` still pin the vendors, the SQLite/sync storage modules and the domain/registry chunks, and no manual view group was added because grouped screen modules would drag their shared dependencies into a cycle the chunk ratchet rejects. Because the edit touched a boot-locked file at the owner\'s explicit request, `BOOT_ENTRY_LOCK_CHECKSUMS` was regenerated for `src/App.tsx` in the same commit.',
  userIntent: 'Every workspace route was already code-split except the one every launch renders first: `HomeSpeciesScreen` was still a static import in the boot-locked shell, so its tables, cards and species summaries were parsed and compiled as part of the entry chunk on every cold start, including launches that jump straight to a species workspace.',
  restorePlaybook: [
    'Declare a view with `lazyNamedRoute` and render it inside `RouteErrorBoundary` + `Suspense`, never with a static import in `src/App.tsx`.',
    'Any sanctioned edit to `src/main.tsx`, `src/App.tsx` or `index.html` must regenerate its SHA-256 in `BOOT_ENTRY_LOCK_CHECKSUMS` in the same commit.',
    'Measure the entry chunk before and after (`ls -l dist/assets/index-*.js`); do not add per-view `codeSplitting.groups` entries, because grouping a screen module pulls its shared dependencies into a chunk cycle.',
  ],
};

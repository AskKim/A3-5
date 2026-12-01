/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-150, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one frozen-part entry: `loadImprovementsProse()` dynamic-imports the
 * generated `./index.ts` beside this file, so the ledger renders the same words without them
 * riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_150: ImprovementProse = {
  summary: 'Twenty-four banner headings now mark the hook body from the store shell through persistence, startup, calendar delivery, routing, species, animals, adapters, breeding, care logs, shows/feed, ledger, sync, restores, diagnostics and the public surface. The four inline arrows moved to `src/hooks/barnStore/storeNoticeActions.ts` as `createStoreNoticeActions` / `createLocateConflictsInHerd` factories memoised in the hook, so the return literal lists them as keys while `storeContract.keys.json` stays byte-identical. `completeReservationSale` (160 lines, four entity writes in one queue slot) moved to `src/hooks/barnStore/useReservationSale.ts` with a React-free action and a `useReservationSale` wrapper; the hook is now 6,523 lines. Three notice tests and three sale tests pin the moved behaviour.',
  userIntent: 'After the slice work, `useBarnStore` was still one unbroken 6.5k-line function: a reader had no way to see the seams while scrolling, and the frozen 200-key return literal still carried four closures (`clearStatusMessage`, `clearErrorMessage`, `dismissImportConflictAlert`, `locateConflictsInHerd`) instead of listing the keys a slice already built.',
  restorePlaybook: [
    'Keep section banners as `// ====` blocks directly above the first declaration of a section; they are parsing-neutral and the contract test ignores them.',
    'Notice actions are factories over the store setters, memoised on those setters, so the returned identities stay stable across renders.',
    'A sale completion must still collect every entity diff and call `recordOutboxOps` once, after all four writes.',
  ],
};

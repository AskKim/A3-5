/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-126, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one frozen-part entry: `loadImprovementsProse()` dynamic-imports the
 * generated `./index.ts` beside this file, so the ledger renders the same words without them
 * riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_126: ImprovementProse = {
  summary: 'Every selector cache key is now scoped to a dataset generation. `invalidateSpeciesSelectorCache()` bumps the generation and clears the cache, and it is called by `runDestructiveRestore` after the replace (and after a rollback replace) plus at every wholesale dataset entry point in the store: JSON backup import, archive import, delta import, archived-herd restore, platform import and SQLite import. Ordinary writes keep reusing the cache, because they do not replace the dataset. Three selector tests document the collision and prove the flush, and `restoreOrchestrator.test.ts` proves the restore path itself flushes before the replacement is observable.',
  userIntent: 'The rev-keyed selector cache keyed on row ids and revisions could not tell a restored or imported dataset from the one it replaced: a backup holding the same ids at the same revisions with different field values would have been served from the old cache.',
  restorePlaybook: [
    'Call `invalidateSpeciesSelectorCache()` in any new path that replaces the snapshot wholesale, before the replacement can render.',
    'Never rely on revision signatures alone for cross-dataset identity — restores reuse ids and revisions.',
    'Keep the generation bump ahead of the cache clear so in-flight entries cannot be re-keyed to the old dataset.',
  ],
};

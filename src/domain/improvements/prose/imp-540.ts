/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-540, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one entry: `loadImprovementsProse()` dynamic-imports the generated
 * `./index.ts` beside this file, so the ledger renders exactly what this module holds without these
 * strings riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_540: ImprovementProse = {
  summary:
    'IMP-490 closed the archive worker, the herd print paths and the JSON fallback store; IMP-515 closed the scanner, its panel, the optimizer and the storage seams. The measured 2026-12-02 report on 1170112f then named the largest remaining dark files, and this pass takes five of them. The archive/import worker the request named measured 100 % lines and 100 % functions, so it had no gap and was dropped. `src/domain/sampleData.ts` went from 58.89 to 99.76 % lines (56.26 to 99.58 statements, 39.28 to 100 functions): the new suite fills a snapshot with three rows in every collection — a seeded Rabbit row, a live Rabbit row the owner typed, and a seeded Goat row — and asserts each of the three purges on the ids that remain, the parent links it clears, the show entries it filters, the record counts it reports, and that a second run removes nothing. `src/components/HerdScreen.tsx` went from 75.37 to 83.96 % lines (functions 57.07 to 70.73, branches 67.41 to 76.51) across two new suites: filter tabs and their live counts, the five sort orders with their tie-breaks, search, select-all/clear, the bulk bar, the two-step delete, the attention/withdrawal/conflict chips, and then the real print preview driving the family-portrait photo hydration, the birth-certificate keepsake fields and the 4×6 batch cards. `src/components/PrintPreviewModal.tsx` went from 67.45 to 96.12 % lines (functions 68 to 99) through share-sheet, copy-summary, pinch-zoom, the printed stage script/entity scrubbing, the native print refusal and its fallback timer, and the remaining document toggles. `src/components/ImportExportHubScreen.tsx` went from 74.59 to 88.19 % lines (functions 52.21 to 87.61): the heavy-ZIP and oversize warnings, an encrypted restore with a wrong then correct passphrase, conflict resolution, vault and archived-herd confirmations, the binary HerdBoss hand-off and the delta ceiling. `src/storage/webSqliteAdapter.ts` went from 89.72 to 92.11 % lines and 69.79 to 74.69 % branches by driving the JSON-fallback closures, the photo-merge rules and the backing-store mirror. No threshold, include list, assertion or production behaviour changed; the suite rose to 327 files, and whole-project line coverage from 84.21 to 85.27 %.',
  userIntent:
    'One row per claimed file, each a single-run checkpoint, picked by dark lines on the current report rather than by the request\'s stale premise. The order follows what a keeper hits: the sample purges first because a wrong one erases real animals, then the herd workbench where every filter and bulk action lives, then the documents parents print, then the hub that moves a whole workspace in and out, and finally the SQLite store\'s failure arms. Two files stayed short of the 95 % target for a reason worth recording: HerdScreen\'s remaining dark callbacks are unreachable because the screen passes a hard-coded empty archive list into its modal, and the hub\'s remaining dark block is the paused-job resume registry, which no screen path invokes. Both need a production seam, not more assertions, and neither was forced through a gate.',
  restorePlaybook: [
    'The sample purge suite builds its rows from `buildFullPredefinedSampleSnapshot()` clones: every collection gets a `seed-rabbit-*`, a `live-rabbit-*` and a `seed-goat-*` row. When a clone inherits a reference — `feedBatchId`, `linkedBreedingId`, `animalId` — the purge legitimately cascades and deletes it, so pin the reference to the fixture\'s own live row before asserting survival.',
    'HerdScreen keeps its state in `useWorkspaceStore` slices; the bots\' suite doubles that store rather than the screen. `herdScreenModalsAndBatchPrint.render.test.tsx` deliberately mounts the real `PrintPreviewModal` (the other herd suites mock it), which is what makes the screen\'s option wiring reachable.',
    'Print preview asserts on the rendered print document text and on `data-preserve-accent-ink`, not on the iframe internals: jsdom has no layout, and the stage strips scripts and entity-encoded `javascript:` links before printing.',
    'The import/export hub suite walks the confirm dialogs: each destructive action opens a warning that must be dismissed with Proceed before the export or restore runs; the encrypted-ZIP case needs a wrong passphrase attempt first to reach the retry copy.',
    '`webSqliteAdapterDarkPaths.test.ts` makes `sql.js` reject and leaves IndexedDB absent so `initialize` lands on the JSON fallback, then drives every collection through that mirror. The real-sql.js recovery arms need the other suites\' harness and cannot share this file with the rejection mock.',
  ],
};

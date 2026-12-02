/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-490, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one entry: `loadImprovementsProse()` dynamic-imports the generated
 * `./index.ts` beside this file, so the ledger renders exactly what this module holds without these
 * strings riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_490: ImprovementProse = {
  summary:
    'The post-IMP-489 suite still had 13 files at zero coverage and the largest untested statement pools in the tree, so this pass took one file per row from `handoff-coverage-gaps-2`. The archive/import worker had never run a single message kind because the whole suite exercises only its main-thread fallback: a typed fake `self` scope now drives all eight kinds, the unsupported-kind and thrown-error replies, clock-skew propagation, both in-memory streamed ZIP paths, and — with the OPFS probe and temp writer mocked — the staged-file path with its chunk bridge, taking the file from 0 % to 96.9 % statements and 100 % of its functions. The herd store-props seam went from 33 % to 100 %: both halves of `buildHerdScreenProps` and every `bindHerdScreenActions` adapter, including the `saveAnimal(draft, undefined, photos)` sentinel and the silent pedigree-photo settings patch. `webSqliteAdapter` gained the whole JSON-fallback half of its collection API — twenty single and batch writers, twenty deletes, the feed-tag and ledger-receipt photo readers, both pedigree walkers and `replaceSnapshot` — lifting it from 78.72/62.99/65.11 to 87.56/69.80/89.04. `HerdScreen` got its preview assembly and three hydration effects through the rendered screen (cage card, formal pedigree, birth certificate, For-Sale showcase, batch print, and the archived-bundle panel), 56.14/48.08/44.39 to 72.51/67.42/57.07. The five 0 % panels are now covered: the development error boundary, the calendar confirmation modal, both certificate lightboxes and the pedigree PDF action wrappers. Whole-suite totals moved from 79.50/67.98/71.56/81.54 to 80.33/68.83/73.10/82.37 on 2,783 tests, with no floor, threshold or coverage include changed.',
  userIntent:
    'The first pass cleared the hooks floor and four screens but left the worker at 0 % and the two largest files barely half tested; a green aggregate would keep hiding that. The plan is deliberately one row per file so each is a single-run checkpoint on a five-minute shell, and every test asserts a state a keeper reaches — a ZIP that must parse back, a fallback store that must not lose a collection when SQLite will not start, a print button that must hand the modal generated HTML. The collection fixtures were extracted to a shared support module rather than copied, so the SQLite and fallback suites cannot drift into testing different rows.',
  restorePlaybook: [
    'The worker suite imports `src/storage/archiveAndImport.worker.ts` for its side effect and replaces `self.postMessage` on a typed fake scope; `self` is a real object in jsdom, so a test that assigns the handler twice without the last-imported module wins is the usual reason a reply never arrives. Replies are asynchronous — always await `vi.waitFor` on the posted array, never a fixed tick.',
    'OPFS cannot be faked from jsdom alone: mock both `@engine/storage/opfsStream` (`isOpfsSupported`) and `../opfsTempStream` (`writeTempOpfsFileStreamed`), and have the mocked writer invoke its producer so the chunk bridge is exercised.',
    'The JSON-fallback suites mock `sql.js` to reject and stub `indexedDB` to undefined; keep both, or `initialize` quietly succeeds and every write goes down the SQLite path the collections suite already covers.',
    'Reuse `src/storage/__tests__/support/collectionFixtures.ts` for any new collection round trip. A fixture changed there runs through both the SQLite and fallback suites, which is the point.',
    'The herd print suite mocks `PrintPreviewModal`; assert on the `title`/`htmlContent` the screen hands it. Batch-print photo hydration only runs for a layout with `prefersFullResPhotos`, so switch to `photo_cards_4x6` through the mocked `onChangeBatchPrintOptions` before expecting the batch loader call.',
    '`src/main.tsx` and `src/sw.ts` are still at zero and are deliberately out of scope: they need a boot/service-worker harness of their own, not a percentage-chasing import.',
  ],
};

/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-515, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one entry: `loadImprovementsProse()` dynamic-imports the generated
 * `./index.ts` beside this file, so the ledger renders exactly what this module holds without these
 * strings riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_515: ImprovementProse = {
  summary:
    'IMP-490 closed the archive worker, the herd print paths and the JSON fallback store, and the measured 2026-12-02 report then named the next five pools: the offline pedigree scanner at 15.0 % lines, its review panel at 0.7 %, the image optimizer at 26.1 %, storage protection at 67.7 % and the three browser storage adapters at 59.2 %. This pass takes all five. The scanner suite drives the real pipeline against a fake PDF extractor, fake canvas decoder and fake tesseract worker: it covers the size and SVG guards, both PDF page kinds, the native `TextDetector` fast path, the native fallback at 72 and 68 confidence, the worker throw and the 25-second timeout, the offline warning copy, and the constrained 1800 px ceiling — 15.0 to 97.22 % lines. The panel renders the real component with only the scanner port mocked: upload progress, the invalid-file and unsupported-PDF alerts, the thrown-Error and non-Error copy, the PDF page switcher starting on the recommended page, the raw-text inspector, slot editing and inclusion, generation expand/collapse, the detailed field grid and the staged preview handed to the import queue — 0.7 to 93 %. The image optimizer suite covers the size, SVG and HEIC guards, preset downscaling, the never-inflate passthrough on both read paths, the webp-to-JPEG fallbacks, the Compact retry, the staged batch loop with its progress callback and a failed entry, and all four `reoptimizeAnimalPhotoRecord` arms — 26.1 to 96.66 %. Storage protection covers clock skew, manual offline mode, connectivity probing against a controllable fetch, the standalone/iOS probes, the persistence request through both bridge and no-bridge, the rolling IndexedDB backup lifecycle on `fake-indexeddb`, the quota preflight and the three hooks — 67.7 to 89.93 %. The adapters suite drives `MemoryStorageAdapter`, a scripted IndexedDB factory and an in-memory OPFS directory tree through their normal, quota-retry, abort, VersionError-reset and unsupported arms — 59.2 to 95.79 %. No threshold, include list, assertion or production behaviour changed; the whole suite rose to 311 files and 2,937 tests.',
  userIntent:
    'One row per claimed file, each a single-run checkpoint: the scanner and its panel first because together they were the largest remaining hole and every branch is reachable without a device, then the optimizer because the batch importer is the path a keeper actually hits on a phone, then the two storage seams a backup depends on. The point is not a percentage: a scan that silently regresses a kind of page, a photo optimizer that inflates a file, or an adapter that loses a delete is invisible today, and each new suite asserts the behaviour a keeper depends on.',
  restorePlaybook: [
    'The scanner suite mocks `../../domain/importers/pedigreeOcrParser` as well as the PDF extractor, canvas utilities and `tesseract.js`; its fake parser derives the populated-slot count from upper-case label tokens, so a fixture change there decides which engine branch a case exercises. Keep the `NATIVE_ONLY_TEXT` / `NATIVE_PARTIAL_TEXT` split: over 30 characters so the native detector is parsed, but without enough labels to skip the worker.',
    'The panel suite mocks only `../../app/ports/pedigreeOcrScanner`; everything else is the real component. `useAsyncSubmitLock` keeps buttons disabled through a 250 ms post-settle cooldown, so wait for `disabled` to clear before clicking Clear Scan or Stage rather than sleeping.',
    '`URL.createObjectURL` is not implemented in jsdom; the suite defines it in `beforeEach` and the preview `<img>` arrives one effect flush after the review grid, so assert it inside `waitFor`.',
    'Storage protection needs `fake-indexeddb/auto` for the rolling-backup cases and a stubbed `fetch` for `probeNetworkConnectivity`; the module caches its connectivity snapshot, so call `resetConnectivityStateForTests()` between cases.',
    'The adapters suite scripts `IDBFactory` by hand rather than using a real database: the quota-retry arm depends on the batch failing once with `QuotaExceededError` and succeeding on the retry, and the OPFS tree is a plain `Map` of handles.',
  ],
};

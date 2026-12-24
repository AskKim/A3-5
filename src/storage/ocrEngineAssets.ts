/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Where the paper-scan engine's worker, core and English data are served from.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * tesseract.js defaults `workerPath`, `corePath` and `langPath` to `cdn.jsdelivr.net`, so the scanner
 * silently downloaded third-party JavaScript (and ~3 MB of traineddata) the first time it ran. That
 * contradicted the app's offline claim, and it executed remote code inside a same-origin Worker where
 * subresource integrity is impossible (the worker script is fetched as text and blob-loaded).
 *
 * The same three files ship in `public/ocr/` (worker 109 KiB, core 3.7 MiB, English data 2.8 MiB);
 * these paths point at them under the build's base, `workerBlobURL: false` keeps the worker a real
 * same-origin script, and `src/sw.ts` caches the directory after the first use so the engine is
 * on-device and works offline from the second scan onwards. Origin: tesseract.js 7.0.0 and
 * `@tesseract.js-data/eng` 4.0.0_best_int, both Apache-2.0, recorded in `THIRD_PARTY_NOTICES.md`.
 */

const OCR_ASSET_BASE = `${import.meta.env.BASE_URL}ocr/`;

/** Same-origin worker script (was `cdn.jsdelivr.net/npm/tesseract.js@v7.../worker.min.js`). */
const OCR_WORKER_PATH = `${OCR_ASSET_BASE}worker.min.js`;

/** Same-origin WASM core; the LSTM SIMD build matches the `best_int` English data below. */
const OCR_CORE_PATH = `${OCR_ASSET_BASE}tesseract-core-simd-lstm.wasm.js`;

/** Directory holding `eng.traineddata.gz`; tesseract appends `/<lang>.traineddata.gz`. */
const OCR_LANG_PATH = OCR_ASSET_BASE.replace(/\/$/, '');

/**
 * Paths every `createWorker` call must pass. Spreading this object is the whole point: a call site
 * that forgets one key silently falls back to the CDN default, which is the finding this prevents.
 */
/**
 * Longest time one OCR worker may run before the scan falls back to manual entry.
 * 25 s covers a full pedigree layout scan; a feed tag that takes longer fails soft to manual entry.
 */
export const OCR_WORKER_TIMEOUT_MS = 25_000;

export const OCR_ENGINE_PATHS = {
  workerPath: OCR_WORKER_PATH,
  corePath: OCR_CORE_PATH,
  langPath: OCR_LANG_PATH,
  workerBlobURL: false,
} as const;

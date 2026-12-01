/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The paper-scan OCR engine now ships with the app instead of being fetched from a
 * CDN, the print preview is sandboxed, and the release/CI plumbing says what it actually does.
 * PART 2 — FOR AI / DEVELOPERS: IMP-374. Registered through `./index.ts`, which is generated; do not
 * move it back into a `registry-part-0N.ts` file.
 */

import type { ImprovementEntry } from '../types';

export const IMP_374: ImprovementEntry = {
  id: 'IMP-374',
  claimToken: 'e65b07ab-b213-4b9f-a4e9-ecadadc355bb',
  title: 'The Scan Engine Is Ours, And The Preview Cannot Run Script',
  category: 'stability-pwa',
  release: 'post-alpha.3',
  source: 'session',
  decidedOn: '2026-12-01',
  status: 'active',
  userIntent:
    'A deep audit of the site found that `createWorker("eng", 1, { logger })` passed no `workerPath`/`corePath`/`langPath`, so tesseract.js 7 used its `cdn.jsdelivr.net` defaults: the scanner downloaded third-party JavaScript and 3 MB of English data on first use, executed remote code in a same-origin Worker where SRI is impossible, and showed an "On-Device"/"Local OCR Worker" label that was not true. The same audit found the print preview rendering every generated document in an unsandboxed same-origin `srcDoc` iframe, the share-target POST buffering an uncapped body, CI and preflight workflows without a `permissions:` block, a release artefact named `-unsigned` that could be debug-signed, no Dependabot configuration, and `Preflight CI` red on `main` over one uppercase path. The owner asked for the issues to be fixed, not just reported.',
  summary:
    'Ships the OCR engine at the app origin: `public/ocr/` holds the 7.0.0 worker (109 KiB), the LSTM SIMD core (3.7 MiB) and `@tesseract.js-data/eng` 4.0.0_best_int data (2.8 MiB), both `createWorker` call sites spread one `OCR_ENGINE_PATHS` object (`workerBlobURL: false`), `ocr/**` is excluded from the precache and a same-origin `ocr-engine` CacheFirst route keeps the engine after the first scan, so the strings the library still carries are unreachable defaults. The preview iframe gains `sandbox="allow-same-origin"` plus `referrerPolicy="no-referrer"` (the rails read `contentDocument`, so the origin stays; script never runs) and the render test pins both facts. The share inbox refuses a file over 150 MB and stops at 300 MB total before `formData()` reaches Cache storage. `ci.yml` and `preflight.yml` declare `contents: read`, and the dispatch input now travels through `env:` instead of shell source. `.github/dependabot.yml` covers npm, gradle and github-actions weekly, and the release artefact is named `…-release-debug-signed.apk` whenever the keystore secrets are missing, so the name matches the signing. Renaming `prompts/preflight/uni/scripts/README.md` to `readme.md` clears the only `preflight:lint` failure, which is what kept `Preflight CI` red on `main`. The two HIGHs the prompt set could not see are now written into the prompts themselves: a built-bundle origin scan and a dependency-default read in Track 4 and §5, and "a label is a claim" in both operating-rule blocks. Chunk budgets were re-measured with `--write-budget` because the new prose and the prompts directory are data, not code.',
  files: [
    'src/storage/ocrEngineAssets.ts',
    'public/ocr/worker.min.js',
    'public/ocr/tesseract-core-simd-lstm.wasm.js',
    'public/ocr/eng.traineddata.gz',
    'src/storage/pedigreeOcrScanner.ts',
    'src/storage/feedTagOcr.ts',
    'src/storage/__tests__/ocrEngineAssets.test.ts',
    'src/components/PrintPreviewModal.tsx',
    'src/components/__tests__/printPreview.render.test.tsx',
    'src/components/PedigreeOcrScannerPanel.tsx',
    'src/sw.ts',
    'vite.config.ts',
    'scripts/chunk-budget.json',
    '.github/workflows/ci.yml',
    '.github/workflows/preflight.yml',
    '.github/workflows/release.yml',
    '.github/dependabot.yml',
    'README.md',
    'THIRD_PARTY_NOTICES.md',
  ],
  restorePlaybook: [
    'Restore public/ocr/ (worker, LSTM SIMD core and eng.traineddata.gz) from the tesseract.js and @tesseract.js-data packages named in THIRD_PARTY_NOTICES.md; without them the scanner shows its manual-entry fallback instead of loading a CDN.',
    'Re-apply ...OCR_ENGINE_PATHS to every createWorker call: a call site that omits it silently restores the jsDelivr default.',
    'Re-add sandbox="allow-same-origin" and referrerPolicy="no-referrer" to the preview iframe; without them any escaping miss executes with the app origin.',
    'Restore the ocr/** globIgnore and the ocr-engine CacheFirst route together: one without the other either bloats the precache or breaks offline scans.',
  ],
  invariants: [
    {
      filePath: 'src/storage/ocrEngineAssets.ts',
      requiredSubstrings: ['workerBlobURL: false', 'ocr/'],
      rationale:
        'The library keeps a jsDelivr default in its own bundle; the explicit paths plus blob-URL off are the only thing that stops a remote worker load.',
    },
    {
      filePath: 'src/components/PrintPreviewModal.tsx',
      requiredSubstrings: ['sandbox="allow-same-origin"', 'referrerPolicy="no-referrer"'],
      rationale:
        'Removing the sandbox puts every generated document back on the app origin with IndexedDB in reach of one escaping miss.',
    },
    {
      filePath: 'src/sw.ts',
      requiredSubstrings: ['SHARE_INBOX_MAX_FILE_BYTES', 'ocr-engine'],
      rationale:
        'The share target is the one path that buffers a body before page code runs, and the engine cache is what makes the second scan work offline.',
    },
    {
      filePath: '.github/workflows/ci.yml',
      requiredSubstrings: ['permissions:'],
      rationale:
        'A workflow with no permissions block inherits the repository default, and this one runs on fork pull requests.',
    },
    {
      filePath: '.github/dependabot.yml',
      requiredSubstrings: ['package-ecosystem: github-actions'],
      rationale:
        'Advisory response is not a control while alerts are off and nothing opens a PR; the actions ecosystem is the one that can change what CI executes.',
    },
  ],
};

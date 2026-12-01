/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-387, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS: lazily resolved prose for one entry; the generated `./index.ts` beside
 * this file is what `loadImprovementsProse()` dynamic-imports.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_387: ImprovementProse = {
  summary:
    'Ships the OCR engine at the app origin: `public/ocr/` holds the tesseract.js 7.0.0 worker (109 KiB), the LSTM SIMD core (3.7 MiB) and `@tesseract.js-data/eng` 4.0.0_best_int data (2.8 MiB); both `createWorker` call sites spread one `OCR_ENGINE_PATHS` object with `workerBlobURL: false`, `ocr/**` is excluded from the precache, and a same-origin `ocr-engine` CacheFirst route keeps the engine after the first scan — so the CDN strings the library still carries are unreachable defaults rather than a fetch. The print preview iframe gains `sandbox="allow-same-origin"` and `referrerPolicy="no-referrer"` (the rails read `contentDocument`, so the origin stays and script never runs), pinned by the render test. The share inbox refuses a file over 150 MB and stops at 300 MB total before `formData()` reaches Cache storage. `ci.yml` and `preflight.yml` declare `contents: read`, the dispatch input travels through `env:`, `.github/dependabot.yml` covers npm, gradle and github-actions, and the release artefact is named `…-release-debug-signed.apk` when the keystore secrets are missing. Renaming `prompts/preflight/uni/scripts/README.md` to `readme.md` clears the only `preflight:lint` failure, which kept `Preflight CI` red on `main`. The two HIGHs it fixes were found by scanning `dist/` and reading a dependency\'s default-option module, and both checks are now written into the security prompts.',
  userIntent:
    'A deep audit of the site found that `createWorker("eng", 1, { logger })` passed no `workerPath`/`corePath`/`langPath`, so tesseract.js used its `cdn.jsdelivr.net` defaults: the scanner downloaded third-party JavaScript and 3 MB of English data on first use, executed remote code in a same-origin Worker where SRI is impossible, and showed an on-device label that was not true. The same audit found the print preview rendering every generated document in an unsandboxed same-origin `srcDoc` iframe, the share-target POST buffering an uncapped body, CI and preflight workflows without a `permissions:` block, a release artefact named `-unsigned` that could be debug-signed, no Dependabot configuration, and `Preflight CI` red on `main` over one uppercase path. The owner asked for the issues to be fixed, not only reported.',
  restorePlaybook: [
    'Restore public/ocr/ (worker, LSTM SIMD core and eng.traineddata.gz) from the tesseract.js and @tesseract.js-data packages named in THIRD_PARTY_NOTICES.md; without them the scanner shows its manual-entry fallback instead of loading a CDN.',
    'Re-apply OCR_ENGINE_PATHS to every createWorker call: a call site that omits it silently restores the jsDelivr default.',
    'Re-add sandbox="allow-same-origin" and referrerPolicy="no-referrer" to the preview iframe; without them any escaping miss executes with the app origin.',
    'Restore the ocr/** globIgnore and the ocr-engine CacheFirst route together: one without the other either bloats the precache or breaks offline scans.',
  ],
};

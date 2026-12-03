/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-580, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for the hidden-payload provenance pass: `loadImprovementsProse()`
 * dynamic-imports the generated `./index.ts` beside this file, so the ledger renders these words
 * without them riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_580: ImprovementProse = {
  summary:
    '`scripts/hidden-payload-manifest.json` recorded which bytes ship from `public/ocr/` but not where they came from, so a hash could stay green through a provenance change — a `worker.min.js` copied from an older tesseract.js still has a valid hash. Each file now records its npm package and exact version, `PAYLOAD_UPSTREAM` is the hand-kept table the manifest is written from, `npm run payloads:write` refuses a file with no row, and `verify:module-hidability` fails a missing row, a manifest whose package/version disagrees with the table, a table row no declared payload covers, and a file whose `THIRD_PARTY_NOTICES.md` line does not state the same package and version. The notices now name tesseract.js-core 7.0.0 for the WASM core, and the knowledge base renders the upstream beside the hash.',
  userIntent:
    'Make the vendored-payload audit prove provenance as well as bytes, so swapping a file for an older upstream version is a failing gate rather than a valid hash.',
  restorePlaybook: [
    'To bump a vendored payload: copy the new file, update its `PAYLOAD_UPSTREAM` row, say the same package and version in `THIRD_PARTY_NOTICES.md`, then run `npm run payloads:write` and review package, version and hash in one diff.',
    'Never add a hash-only row. `buildManifest` refuses a file with no upstream row and `auditManifest` reports one that is missing, so provenance cannot be skipped to make a write pass.',
    '`auditProvenanceNotices` reads the notices line by line: the line naming a payload path must carry both the package and the version, or the gate treats the licence record as not covering that file.',
  ],
};

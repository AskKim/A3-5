/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-138, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one frozen-part entry: `loadImprovementsProse()` dynamic-imports the
 * generated `./index.ts` beside this file, so the ledger renders the same words without them
 * riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_138: ImprovementProse = {
  summary: 'Raises the `vitest.config.ts` floors to statements 51, branches 42, functions 37 and lines 53 — one point under the re-measured 52.69 / 43.02 / 38.77 / 54.11 — and records the measurement and its rationale in the config comment. Adds an end-to-end exporter test: `backupExportSurfaces.render.test.tsx` now mocks only `downloadTextFile` from `webFileActions` (via `importOriginal`, keeping every other export real), locates the Herd Roster Spreadsheet card, clicks its export button, and asserts the download received a `.csv` filename, a `text/csv` MIME type, a UTF-8 BOM, the `Species` header and a real animal tattoo from the snapshot, then that the panel reports its artifact summary through `role="status"`.',
  userIntent: 'The coverage floors were still set against the 48/40/34/49 baseline, roughly four points under the post-render-test measurement, so a new untested module could absorb the render gains before the gate noticed. The hub tests also only proved the exporter registry rendered, never that an export produced a file.',
  restorePlaybook: [
    'Re-measure before moving a floor, and keep it one point under the measured number so the ratchet stays achievable but tight.',
    'Stub only the boundary in an end-to-end UI test: mock the download call, keep the exporter registry, snapshot and CSV serializer real.',
    'Assert the artifact contract (filename, MIME type, BOM, header, a real record) rather than a snapshot of generated text.',
  ],
};

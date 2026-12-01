/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-159, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one frozen-part entry: `loadImprovementsProse()` dynamic-imports the
 * generated `./index.ts` beside this file, so the ledger renders the same words without them
 * riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_159: ImprovementProse = {
  summary: 'Those three tests now live in `src/components/__tests__` next to their subjects, and `scripts/rehearse-engine-extraction.ts` additionally fails when any file in the extracted layers — tests included — resolves a relative import into `src/domain`, `src/app`, `src/storage`, `src/hooks` or `src/components`, which `tsc` could not catch because `tsconfig.engine.json` excludes `__tests__`. The framework layers now name no domain, application, storage, hook or component file at all, so their standalone compile is a real isolation proof rather than a partial one.',
  userIntent: 'The /engine milestone had one unproven claim left: that `src/engine`, `src/features` and `src/utils` could travel to a standalone package unchanged. `verify:extraction` only typechecked the sources, so three UI tests filed under `src/utils/__tests__` still imported `PrintPreviewModal`, `SearchableParentPicker` and the crash logger and would have broken the moment the directory was copied.',
  restorePlaybook: [
    'Keep UI tests in `src/components/__tests__`; a test that renders or asserts on a component is a UI test no matter which pure helper it covers.',
    'Run `npm run verify:extraction` after adding any file to `src/engine`, `src/features` or `src/utils`; it is the only gate that sees test-only imports inside the framework layers.',
  ],
};

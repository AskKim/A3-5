/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-443, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one entry: `loadImprovementsProse()` dynamic-imports the generated
 * `./index.ts` beside this file, so the ledger renders exactly what this module holds without these
 * strings riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_443: ImprovementProse = {
  summary:
    'The service worker answered every share-target POST by parking whatever files it could and redirecting to the import hub, with no console output and no message to the page: a malformed body, an oversized file, a text-only share and a storage failure all produced the same empty inbox. The intake now lives in `src/domain/shareTargetIntake.ts` behind a storage seam and returns a result instead of throwing, `src/sw.ts` logs the matching `[sw]` line at info/warn/error and `postMessage`s `{ type: "PEDIGREE_SHARE_INTAKE", result }` to every open client, and `src/app/ports/incomingFile.tsx` records that notice in the diagnostics ledger and collects parked files immediately when the tab is already running. The 303 redirect is unchanged, so a refused share still lands on the import hub.',
  userIntent:
    'Sharing five photos into the app and seeing none is indistinguishable from a broken app when nothing anywhere says what happened. The worker is the only code that sees the share body, so the record had to be produced there — and it had to be a sentence, with counts, that both a developer reading the console and the diagnostics screen can use, without a file name or the shared text leaking into either.',
  restorePlaybook: [
    'Keep `intakeSharedFiles` returning a result rather than throwing: the worker still has to answer with its 303, so a refusal must be a value the redirect can carry past.',
    'Keep the `[sw]` console line and the `postMessage` in the same path as the parking: they are the only evidence a failed share leaves, and the page-side `applyShareIntakeNotice` is what turns them into a diagnostics entry.',
    'Keep the size caps (`SHARE_INBOX_MAX_FILE_BYTES` / `SHARE_INBOX_MAX_TOTAL_BYTES`) in `src/sw.ts`: IMP-387 pins them there, and they are the only limit applied before page code runs.',
    'Never put a file name, path or the shared text into `describeShareIntake`: the sentence is copied into diagnostics and into a `postMessage` payload.',
  ],
};

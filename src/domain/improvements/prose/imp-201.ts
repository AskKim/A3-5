/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-201, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one frozen-part entry: `loadImprovementsProse()` dynamic-imports the
 * generated `./index.ts` beside this file, so the ledger renders the same words without them
 * riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_201: ImprovementProse = {
  summary: 'Makes the convention executable instead of asking authors to be lucky. `findImprovementIdViolations` in `src/domain/improvementRegistry.ts` reads every id, rejects a reused or malformed one (a ledger heading and a `supersededBy` can only name one entry), and allows the sequence to skip ahead of a number a concurrent merge already claimed — as long as no run of unused ids exceeds `IMPROVEMENT_ID_MAX_SKIP` (10). `scripts/verify-improvements.ts` runs it beside the opt-in and pin checks, so `npm run verify` fails on an eleventh skipped id with the offending range spelled out. The single historical gap (`IMP-135`) and the ten-id allowance keep the current registry passing untouched.',
  userIntent: 'Three pushes in a row landed after another writer had already taken the next improvement id, and each round cost a fetch, a merge and a renumber. The registry had no opinion about ids at all: the only rule lived in prose (`next free IMP-NNN`), so the choice was between a collision treadmill and an `IMPROVEMENTS.md` that silently held two entries under one anchor.',
  restorePlaybook: [
    'Ids stay append-only anchors: a merged entry is never renumbered, and a new one may skip a claimed number but not reuse it.',
    'If the ten-id limit ever proves too tight, change `IMPROVEMENT_ID_MAX_SKIP` and the two boundary tests in the same change — never one without the other.',
    'A gap long enough to trip the gate is visible in the message as `IMP-0NN…IMP-0MM`; fill it with backfilled work or record why it is gone rather than loosening the rule on the spot.',
  ],
};

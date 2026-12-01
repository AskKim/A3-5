/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-113, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one frozen-part entry: `loadImprovementsProse()` dynamic-imports the
 * generated `./index.ts` beside this file, so the ledger renders the same words without them
 * riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_113: ImprovementProse = {
  summary: 'The Field Collision Review Log header now carries **Keep all applied** and **Use all alternate** whenever more than one conflict is open. They share the row lock under a dedicated key (never a real conflict id), so a bulk run and a row click cannot overlap. The first attempt added a 201st store key and wired it through `src/App.tsx`, and the boot-entry checksum gate rejected the edit — `App.tsx` is checksum-locked, correctly. Instead the existing `resolveSyncConflict` now accepts either one id or a list: a list routes to the batched merge, so the key set stays at 200, no facade claim was needed, and no locked file was touched. The changelog records the widened signature anyway.',
  userIntent: 'The batched resolver existed but nothing could call it — the review UI only had per-conflict buttons, so the whole queue still meant clicking each row.',
  restorePlaybook: [
    'Bulk resolve lives on the review-log header, guarded by its own lock key.',
    'Adding a store key means claiming it in a facade and recording it in the contract changelog.',
  ],
};

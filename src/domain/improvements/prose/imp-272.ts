/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-272, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one frozen-part entry: `loadImprovementsProse()` dynamic-imports the
 * generated `./index.ts` beside this file, so the ledger renders the same words without them
 * riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_272: ImprovementProse = {
  summary: 'Q7 slice 3: `updateSettingsInternal`, `updateSettings` and `togglePinSpeciesLanding` move to `src/hooks/workspaceStore/useSettingsActions.ts` behind a narrow `saveSettings` port. The render-state update (`setSnapshot`) travels with the ref update inside the slice — dropping either half silently freezes the UI, so both are pinned by an invariant. `useWorkspaceStore.ts` 6,230 → 6,174 lines and the function 5,794 → 5,736; key set unchanged (`verify:contract` PASS); `settingsActions.test.ts` 9/9 (revision bump + outbox diff + render update, silent mode, `defaultGenerations` mirror, failed write leaves the snapshot untouched, no snapshot, queued path, pin/unpin-other-case/no-snapshot). Ratchet R7 partial: −365 function lines across slices 1–3.',
  userIntent: 'Every settings toggle in the app ran through one callback that carried the whole write protocol inline: revision bump, adapter write, outbox diff, pedigree-depth mirror, snapshot ref update, render-state update and toast. None of that was testable without mounting the 5,700-line store hook.',
  restorePlaybook: [
    'Settings writes always: bump `_rev`, write the adapter, record the field diff, mirror `defaultGenerations`, update ref AND render state, then toast unless silent.',
    '`updateSettingsInternal` is the queue-already-held variant; `updateSettings` wraps it in `enqueueStoreMutation`. Callers inside another queued task must use the internal one.',
    'The landing pin is just a settings patch plus a message; the pinned comparison is case-insensitive via `isSameSpecies`.',
  ],
};

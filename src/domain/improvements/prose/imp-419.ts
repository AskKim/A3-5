/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-419, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one entry: `loadImprovementsProse()` dynamic-imports the generated
 * `./index.ts` beside this file, so the ledger renders exactly what this module holds without
 * these strings riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_419: ImprovementProse = {
  summary:
    'The click-through audit pressed `Sync Local Shared Folder` and got nothing back: no toast, no banner, no change of state. The cause was in `handleDirectorySync`, not in the picker: `showDirectoryPicker()` rejects with an `AbortError` when the person closes the dialog, and the handler had a branch whose whole job was to swallow that name (`name !== \'AbortError\'` before setting the error). That is defensible as far as it goes — a cancel is not a failure and does not deserve a red banner — but it left the screen identical to a button that never ran, so a real person cannot tell a mis-click from a broken feature. The screen now keeps a third, neutral status beside the error and the success feedback: `syncNeutral`, cleared at the start of every attempt and set only for `AbortError`, rendered in the quiet surface/border treatment instead of the terracotta error or the sage success colour, with `role="status"` so it is announced. A render test stubs `window.showDirectoryPicker` to reject with an `AbortError`, clicks the button, and asserts the neutral line appears (and that no `role="alert"` does), which is the piece the audit could not see: it verified the absence of a message, and absence was the bug.',
  userIntent:
    'A button that does nothing when you dismiss its dialog is indistinguishable from a button that is broken, and the fix must not cry error at someone who simply changed their mind. Saying "folder not connected, nothing was read or written" is true in both cases and is the only helpful thing to say when the choice was made by closing the dialog.',
  restorePlaybook: [
    'The three statuses are mutually exclusive by construction: the handler clears `syncError`, `syncFeedback` and `syncNeutral` together at the start of an attempt and sets exactly one of them, so do not add a fourth banner without also clearing it — a stale neutral line beside a fresh error is worse than no line.',
    'Do not fold `AbortError` into the error branch. `syncError` renders `role="alert"` in the terracotta tint, which would tell a person their cancel was a failure; the neutral banner is the classified outcome, not a suppressed error.',
    'The other directory-picker entry points (`configureBackupSyncFolder` / `reauthorizeBackupSyncFolder` through the backup-sync hook) were not part of this row; if one of them is found to swallow `AbortError` the same way, fix it in that hook rather than by widening this component branch.',
  ],
};

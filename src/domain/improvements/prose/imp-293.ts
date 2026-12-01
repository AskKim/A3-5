/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-293, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one frozen-part entry: `loadImprovementsProse()` dynamic-imports the
 * generated `./index.ts` beside this file, so the ledger renders the same words without them
 * riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_293: ImprovementProse = {
  summary: '`useBackupFileTransfers.ts` owns `exportSqliteBytes`, `inspectSqliteRestoreBytes`, `importSqliteBytes` and `applyPlatformImportPreview`, as `…Action` functions over ports plus the `useBackupFileTransfers` adapter the store spreads its shared bundle into. The empty-export guard, the pre-restore inspection and the pre-import safety snapshot are each pinned by a unit test, and the adapter port keeps `saveSettings`, `importRawSqliteBytes` and `inspectRawSqliteBytes` optional so a browser without SQLite still fails with its own message instead of a crash. `useWorkspaceStore.ts` 2,529 → 2,340 lines, with no change to the 200-key contract.',
  userIntent: 'The last four backup entry points — platform import apply, SQLite export, pre-restore inspection and SQLite import — were inline in a store that already delegated every backup meta, rolling copy and sync action. Two rules lived only in those bodies: a zero-animal serialized file must never leave the browser while the herd is loaded, and a file that replaces the workspace must write a safety rolling backup first.',
  restorePlaybook: [
    'The empty-export guard compares the serialized animal count with the live snapshot; dropping it ships a blank database over a full herd when a save is still in flight.',
    'A SQLite import replaces the workspace, so the safety rolling backup must be written before the adapter is asked to accept the bytes; a platform import is a merge and relies on the conflict resolver instead.',
    '`exportSqliteBytes` waits for the write queue first — that wait is the reason the empty-export guard rarely fires in practice, not an alternative to it.',
  ],
};

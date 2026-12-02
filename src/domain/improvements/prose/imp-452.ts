/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-452, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one entry: `loadImprovementsProse()` dynamic-imports the generated
 * `./index.ts` beside this file, so the ledger renders exactly what this module holds without these
 * strings riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_452: ImprovementProse = {
  summary:
    'Every save, delete and archive already routed its caught write error through `reportPersistenceFailure`, but eleven action suites stub that port, so the real reporter never ran: a full device got the generic "Could not save …" sentence (or, in the quota arm, a message nobody had ever seen on screen), and the diagnostics ledger entry it writes was untested. The persistence tests now render the real hook against a real adapter whose write rejects with a `QuotaExceededError` and with a plain error, and assert the recovery sentence, the generic sentence and the diagnostics entry. The silent-catch sweep starts in `src/storage/cloudAppFolderSync.ts`: an unreadable persisted cloud state and a refused state write now record a `storage`-category warning instead of quietly reading as "never connected", while the two cleanup catches where nothing is lost keep a written reason for staying silent.',
  userIntent:
    'A save that fails on a full phone must tell the user what to do — open Recovery & Backups, switch photos to Compact, free space — and leave a record support can read. A cloud sync that cannot store its own state must say so, because "not connected" after a reload is a different problem from a connected account.',
  restorePlaybook: [
    'Keep `reportPersistenceFailure` as the one reporter for every persisted write: it turns a `BackgroundPausedError` into the pause toast, a quota error into the recovery sentence, a memory error into the close-tabs sentence, and everything else into `Could not ${actionLabel}: ${detail}` — plus one diagnostics entry per failure.',
    'Keep the new render-level tests: the action suites stub the port, so only a real hook plus a failing adapter executes the quota and generic arms.',
    'Keep the two `storage`-category warnings in `cloudAppFolderSync`: a state that cannot be read or written silently becomes "never connected" after a reload.',
    'Leave only the catches with a written reason silent: the two cleanup catches in `clearAllCloudSyncState` and the unreadable-body catch are documented on the line.',
  ],
};

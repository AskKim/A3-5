/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-175, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one frozen-part entry: `loadImprovementsProse()` dynamic-imports the
 * generated `./index.ts` beside this file, so the ledger renders the same words without them
 * riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_175: ImprovementProse = {
  summary: 'Three small native pieces instead of one shell monolith. `ReminderNotifications` owns the lazily created channel and the API 33 permission gate; `ReminderWorker` is a one-shot WorkManager job that only displays the reminder the PWA already computed; `ReminderScheduleBridge` turns a SCHEDULE_REMINDERS envelope into `enqueueUniqueWork(REPLACE)` per key, so a re-sent schedule replaces work instead of duplicating it, and skips entries whose fire time already passed. `IncomingFileBridge` reads ACTION_VIEW/ACTION_SEND, parks the envelope until the page posts its first message, and emits OPEN_EXTERNAL_FILE with a 4 MiB base64 cap. On the JS side, `scheduleNativeReminders` and `onIncomingFile` were added to the existing bridge and a fourth app port (`incomingFile`) exposes them injectably. The only new Gradle dependency is work-runtime-ktx, and `verify:android`\'s permission allowlist now names POST_NOTIFICATIONS explicitly rather than forbidding every permission.',
  userIntent: 'The web half of reminders and file ingress only matters if the shell can actually act on it: a phone must wake up for a reminder with the app closed, and a .json backup shared from another app must reach the app instead of being ignored.',
  restorePlaybook: [
    'Keep reminder biology out of Kotlin: the shell receives absolute fire instants, never lead-day rules.',
    'POST_NOTIFICATIONS is the only permission the wrapper may add; verify:android fails on anything else, deliberately.',
    'If incoming files ever need to exceed the 4 MiB base64 cap, add a same-origin staging route in PedigreeAssetPathHandler rather than raising the cap.',
  ],
};

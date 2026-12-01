/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-301, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one frozen-part entry: `loadImprovementsProse()` dynamic-imports the
 * generated `./index.ts` beside this file, so the ledger renders the same words without them
 * riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_301: ImprovementProse = {
  summary: 'The panel now prints the 500-entry cap and the active window under the stored-log count, and the recipient field is persisted through `updateDiagnosticConfig` (empty by default, invalid values stored as empty) so the draft is addressed next time. A quiet sample after pressure logs one memory-cleared line, bundles keep only the newest 200 entries (`MAX_BUNDLE_LOG_ENTRIES`), and `listDiagnosticLogs` reads newest-first through the `timestampMs` index instead of `getAll()`.',
  userIntent: 'The capability existed but nothing surfaced it: the panel showed a stored-log count with no cap or window beside it, the support address field was discarded on every panel reload, a cleared pressure band left the last warning dangling, and a support bundle shipped every stored row.',
  restorePlaybook: [
    'The recipient is the address the user was given, never a constant: empty stays valid and must keep opening an unaddressed draft.',
    'The bundle cap belongs in `buildRedactedContext`, so text, JSON and ZIP output cannot disagree about how many rows they carry.',
    'Pressure recovery is logged once per cleared band, next to the verbose heartbeat, so an episode has an end line.',
  ],
};

/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-291, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one frozen-part entry: `loadImprovementsProse()` dynamic-imports the
 * generated `./index.ts` beside this file, so the ledger renders the same words without them
 * riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_291: ImprovementProse = {
  summary: 'Routing the framework modules through `isAppRouteEnabled` painted the doors but left the rooms open: `ImportExportHubScreen` rendered every framework capability with no predicate at all, so hiding `csv-importer`, `ocr-parser`, `backup-vault`, `p2p-sync`, `cloud-sync`, `csv-exporter`, `document-export` or `ics-calendar` changed nothing on screen. The hub now derives one flag per capability: the peer-delta workspace, encryption card and conflict review sit behind `p2p-sync`, the cloud app-folder panel behind `cloud-sync`, the OPFS vault panel and its telemetry tile behind `backup-vault`, the external importer behind `csv-importer`, and the OCR scanner behind `ocr-parser` plus the review queue it stages into. External exporters carry a module map (`EXPORTER_MODULE_IDS`), so each format card disappears with its owner and the exporters tab and workspace vanish once no format module is active; a `?section=` deep link to a hidden workspace falls back to the unified view instead of rendering empty. Settings loses the Calendar Integration subunit, its jump link, the cloud quota alert and the peer/cloud preview notice with the same flags, and `src/App.tsx` derives `calendarModuleEnabled` so the `.ICS` hand-off buttons on the species hub and in Settings, and the online confirmation modal, disappear together with `ics-calendar`. The backup workspace keeps its native JSON/ZIP/SQLite export and restore: that is the app’s own disaster recovery, not an optional format. The hub render test flips each framework id and asserts the surface leaves without breaking the rest. Reading the registry from the hub also splits the shared `appConfig` module into its own chunk, so the measured budgets were re-recorded (113 chunks, 646 static edges, boot 32 chunks / 1,215 KiB, data 841 KiB) and the split is noted in `docs/code-spaghetti-audit.md`. The All Species Gantt was the last `p2p-sync` surface: `SpeciesDashboardScreen` now derives a `p2pSyncEnabled` flag from `isAppRouteEnabled` and `SchedulerGantt` hides its LAN outbox trigger and drawer when the module is off.',
  userIntent: 'The owner ships builds with half-finished import/export, sync and calendar capabilities switched off, so hiding one of those modules has to remove its panels, tabs and buttons — not just its route — or a shelved feature stays runnable from the surfaces that never pass through route resolution.',
  restorePlaybook: [
    'Gate a new framework capability at the surface that renders it, not only at its route: the hub and Settings never pass through route resolution.',
    'Map a new external exporter to its owning module in `EXPORTER_MODULE_IDS`; an unmapped card falls back to `importExport` and survives its module being hidden.',
    'Keep native JSON/ZIP/SQLite backup and restore ungated: hiding a format module must never remove the owner’s disaster recovery.',
    'Recompute the `src/App.tsx` SHA-256 in `BOOT_ENTRY_LOCK_CHECKSUMS` after any edit to the shell.',
  ],
};

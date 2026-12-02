/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-572, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one frozen-part entry: `loadImprovementsProse()` dynamic-imports the
 * generated `./index.ts` beside this file, so the ledger renders the same words without them
 * riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_572: ImprovementProse = {
  summary:
    '`src/components/ImportExportHubScreen.tsx` was 2,823 lines: the markup for four hub sections sat in one return, and roughly eight hundred lines of download, restore, delta-import and exporter handlers sat above it, all reaching into the same state. Four render regions moved verbatim into `src/components/hub/` — the header, telemetry strip and section jump bar (`HubHeader.tsx`, 190), the sync and multi-device sub-unit (`HubSyncPanel.tsx`, 534), the system-backup section with its encryption toggle, archive shapes and vault card (`HubBackupPanel.tsx`, 518), and the imports section with its encrypted-archive prompt, dry-run inspector, external importers and paper OCR scanner (`HubImportsPanel.tsx`, 603). Two handler groups moved with them as hooks that receive the bindings they read and return the same handlers: the backup and restore group (`useHubBackupActions.ts`, 615 — every archive download, the archive upload, the decrypt-and-inspect dry run, the pending-restore commit and the SQLite upload) and the import, sync and exporter group (`useHubImportActions.ts`, 412 — delta uploads, the resumable directory sync and the exporter runner). Each panel is wrapped in a fragment and keeps its own guard, so no element is added or removed and every section still renders where it did; the screen keeps every hook, state value, submit lock, dialog ref and derived value, so defaults, thresholds, guard order, filename stamps, money and date formatting and copy are untouched. The screen is 739 lines. A render harness drives it through 20 states — every section on its own, a jump-bar click, the sync and backup encryption toggles, the heavy-zip caution, the JSON and records-only export feedback, a merge-archive dry run, a photos-only encrypted archive, a delta merge, a delta parse failure, the per-batch file cap, an unresolved conflict, the archived-herds modal, a SQLite upload and an exporter species change — and serialises `container.innerHTML` for each; a worktree pinned at `1f892272` and the new tree both produce 558,939 bytes with SHA-256 `d7501c28…`, byte-identical under `cmp`. The clock is frozen at 2026-12-02T09:00:00Z and `crypto.randomUUID` is seeded with a counter; nothing else is normalised. Six new suites (21 tests) cover the four panels and the two handler groups through the screen.',
  userIntent:
    'Let someone change one hub section — its copy, its guard, or one download — without scrolling through nearly three thousand lines that mix markup with eight hundred lines of handlers.',
  restorePlaybook: [
    'The panels are presentation-only: they take bindings and render them. Do not import the workspace store, a hook or `ImportExportHubScreen` into them — the screen owns state, the hook modules own the handler bodies, the panels own markup.',
    'The hook modules take every binding they read as a parameter and return the handler names they define, so the screen destructures the same names it used to declare. When a handler starts reading a new value, add it to the hook params; a silent rename shows up as a type error at the call site.',
    'The conditionals moved with their markup: each section still renders `{showSyncSection && (…)}` and each modal keeps its own `{open && (…)}`, so the screen’s return is a flat list in the original order. Moving a guard back to the screen would change the fragment nesting.',
    'The emit phases stay in the handlers, not in the panels: `pendingHeavyZipExport`, `pendingRestoreInspection` and the three sync status banners are still set, cleared and sequenced exactly as before. Do not split an emit across the panel and the hook.',
    'Re-run the 20-state harness before touching these modules: it compares full `innerHTML`, so any reordering, added wrapper or changed formatting fails loudly. Update the pinned tip in the prose only with a fresh byte count and hash.',
  ],
};

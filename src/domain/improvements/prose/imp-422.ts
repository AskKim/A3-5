/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-422, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one entry: `loadImprovementsProse()` dynamic-imports the generated
 * `./index.ts` beside this file, so the ledger renders exactly what this module holds without these
 * strings riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_422: ImprovementProse = {
  summary:
    '`CrashErrorBoundary.loadBestAvailableSnapshotForSupport` returned a bare `null` when the storage adapter failed and the rolling backup could not be read, so "there is no backup" and "the backup is unreadable" produced the same support bundle: logs with no workspace data and no note explaining the omission. The helper keeps the adapter-then-rolling-backup order and now returns `{ snapshot, omissionReason }`, records `logDiagnosticEvent({ level: error, category: storage, message: "Support snapshot unavailable" })` when neither read produces a snapshot, and threads the reason into the artifact the recipient receives — `diagnostics/support-report.txt` gains a `Workspace Data:     Omitted — …` line and the e-mail draft gains `Workspace Data Omitted Because: …`. `storageProtection.loadRollingSnapshotBackup` logs `Rolling snapshot backup could not be read` instead of returning `null` silently.',
  userIntent:
    'The crash screen exists to rescue the user’s data, and it was silently shipping an empty support bundle when its own rescue read failed: support could not tell an empty workspace from a broken read, and the user had nothing to report beyond "my records are missing from the file". Distinguishing the two costs one reason string carried from the read to the bundle header.',
  restorePlaybook: [
    'Keep the fallback order adapter first, rolling backup second — the omission reason is the only addition to that path.',
    'Keep `Support snapshot unavailable` on the `logDiagnosticEvent` call and `Workspace Data:     Omitted —` in `formatSupportReportText`: the render test asserts both, and they are the only record that the bundle is incomplete.',
    'A real read failure in `loadRollingSnapshotBackup` must stay logged; returning `null` without a diagnostic is the regression this entry exists to prevent.',
  ],
};

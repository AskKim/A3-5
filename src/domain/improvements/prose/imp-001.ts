/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-001, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one frozen-part entry: `loadImprovementsProse()` dynamic-imports the
 * generated `./index.ts` beside this file, so the ledger renders the same words without them
 * riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_001: ImprovementProse = {
  summary: 'Tracks external backup timestamps/formats, renders proactive dismissible/snoozable backup reminders when non-testing edits are unbacked, and writes human-readable JSON v5 backups with barnSummary and clean filenames.',
  userIntent: 'Add backup reminders and timestamps where necessary, place backup buttons prominently, and keep backups clean and human-readable.',
  restorePlaybook: [
    'Restore `evaluateBackupStatus` and timestamp formatters in `src/domain/backupStatus.ts`.',
    'Ensure `exportBarnBackupJson` emits `exportedAtLocal`, `workspaceSummary`, and deterministically sorted animals in `src/domain/syncAndExports.ts`.',
    'Wire `lastBackupMeta`, `recordBackupExport`, and `snoozeBackupReminder` in `src/hooks/useBarnStore.ts` and connect banner/cards in `src/App.tsx`, `ImportExportHubScreen.tsx`, and `SettingsAndSyncScreen.tsx`.',
  ],
};

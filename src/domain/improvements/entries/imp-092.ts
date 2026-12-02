/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Backup-Reminder Callbacks Moved Into a Sub-Hook.
 * PART 2 — FOR AI / DEVELOPERS: IMP-092, retired verbatim from `registry-part-05.ts` into its own
 * module on 2026-12-02 (slice 2 of the file-size handoff). The object and its
 * `prose/imp-092.ts` are unchanged; `IMPROVEMENTS.md` must render identically, and
 * `npm run verify:improvements` is what proves the move was lossless.
 */
import type { ImprovementEntry } from '../types';

export const IMP_092: ImprovementEntry = {
  id: 'IMP-092',
  title: 'Backup-Reminder Callbacks Moved Into a Sub-Hook',
  category: 'backup-safety',
  release: 'alpha-3',
  source: 'session',
  files: [
    'src/hooks/workspaceStore/useBackupReminderActions.ts',
    'src/hooks/__tests__/backupReminderActions.test.ts',
    'src/hooks/useWorkspaceStore.ts',
    'MODULES.md',
  ],
  invariants: [
    {
      filePath: 'src/hooks/workspaceStore/useBackupReminderActions.ts',
      requiredSubstrings: [
        'export function useBackupReminderActions',
        'recordBackupExportAction',
        'snoozeBackupReminderAction',
        'Deps',
      ],
      rationale:
        'The actions and their dependency contract must stay in this slice; the plain bodies are what make the behaviour testable.',
    },
    {
      filePath: 'src/hooks/useWorkspaceStore.ts',
      requiredSubstrings: ["from './workspaceStore/useBackupReminderActions'"],
      forbiddenSubstrings: ['const recordBackupExport = useCallback(', 'const snoozeBackupReminder = useCallback('],
      rationale:
        'Re-inlining either callback would undo the extraction and split the ownership of reminder behaviour again.',
    },
    {
      filePath: 'src/hooks/__tests__/backupReminderActions.test.ts',
      requiredSubstrings: ['defaults to a 24 hour snooze', 'no snapshot is loaded yet'],
      rationale:
        'The two easy-to-break behaviours: the default snooze length and skipping settings writes when no snapshot is loaded.',
    },
  ],
};

/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Backup-Reminder Policy Extracted From the Barn Store.
 * PART 2 — FOR AI / DEVELOPERS: IMP-091, retired verbatim from `registry-part-05.ts` into its own
 * module on 2026-12-02 (slice 2 of the file-size handoff). The object and its
 * `prose/imp-091.ts` are unchanged; `IMPROVEMENTS.md` must render identically, and
 * `npm run verify:improvements` is what proves the move was lossless.
 */
import type { ImprovementEntry } from '../types';

export const IMP_091: ImprovementEntry = {
  id: 'IMP-091',
  title: 'Backup-Reminder Policy Extracted From the Barn Store',
  category: 'backup-safety',
  release: 'alpha-3',
  source: 'session',
  files: [
    'src/hooks/workspaceStore/backupReminder.ts',
    'src/hooks/__tests__/backupReminder.test.ts',
    'src/hooks/useWorkspaceStore.ts',
    'MODULES.md',
  ],
  invariants: [
    {
      filePath: 'src/hooks/workspaceStore/backupReminder.ts',
      requiredSubstrings: [
        'pedigree.backupReminderSnoozedUntil.v1',
        'pedigree.lastBackupMeta.v1',
        'resolveEffectiveSnoozedUntilMs',
        'computeSnoozedUntilMs',
      ],
      rationale:
        'The storage keys and both policy functions live only here now; losing either key would silently reset reminders for existing installs.',
    },
    {
      filePath: 'src/hooks/useWorkspaceStore.ts',
      requiredSubstrings: ["from './workspaceStore/backupReminder'"],
      forbiddenSubstrings: ['pedigree.lastBackupMeta.v1', 'pedigree.backupReminderSnoozedUntil.v1'],
      rationale:
        'The hook must consume the slice rather than re-inline storage keys, which is how the four duplicated blocks appeared in the first place.',
    },
    {
      filePath: 'src/hooks/__tests__/backupReminder.test.ts',
      requiredSubstrings: ['never throws when storage is blocked', 'explicit zero', "treats missing, empty or unparsable snooze values as \"not snoozed\""],
      rationale:
        'These three cases encode the behaviour a future refactor is most likely to break: blocked storage, explicit zero versus absent, and corrupt values.',
    },
  ],
};

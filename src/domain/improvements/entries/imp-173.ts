/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Add the Web Reminder Delivery Port and Persisted Opt-In.
 * PART 2 — FOR AI / DEVELOPERS: IMP-173, retired verbatim from `registry-part-05.ts` into its own
 * module on 2026-12-02 (slice 3 of the file-size handoff). The object and its
 * `prose/imp-173.ts` are unchanged; `IMPROVEMENTS.md` must render identically, and
 * `npm run verify:improvements` is what proves the move was lossless.
 */
import type { ImprovementEntry } from '../types';

export const IMP_173: ImprovementEntry = {
  id: 'IMP-173',
  title: 'Add the Web Reminder Delivery Port and Persisted Opt-In',
  category: 'workflow-polish',
  release: 'alpha-3',
  source: 'session',
  decidedOn: '2026-11-28',
  status: 'active',
  files: [
    'src/storage/reminderScheduler.ts',
    'src/storage/__tests__/reminderScheduler.test.ts',
    'src/app/ports/reminders.tsx',
    'src/app/ports/__tests__/remindersPort.test.ts',
    'docs/plans/handoff-platform-capabilities.yaml',
    'EXTRACTION_INVENTORY.md',
    'IMPROVEMENTS.md',
    'MODULES.md',
  ],
  invariants: [
    {
      filePath: 'src/storage/reminderScheduler.ts',
      requiredSubstrings: ['deliverDueReminders', 'pedigree.reminders.v1'],
      rationale:
        'Delivery must stay a single, watermark-guarded path: a second notifier or an uncapped key ring either double-fires or grows storage without bound.',
    },
    {
      filePath: 'src/app/ports/reminders.tsx',
      requiredSubstrings: ['buildReminderSchedule', 'deliverDueReminders'],
      rationale:
        'The app layer is the only place allowed to import both halves; losing either import means the schedule and its channel drifted apart.',
    },
  ],
};

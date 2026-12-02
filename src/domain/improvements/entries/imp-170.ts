/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Add a Pure Reminder Schedule Builder for On-Device Delivery.
 * PART 2 — FOR AI / DEVELOPERS: IMP-170, retired verbatim from `registry-part-05.ts` into its own
 * module on 2026-12-02 (slice 3 of the file-size handoff). The object and its
 * `prose/imp-170.ts` are unchanged; `IMPROVEMENTS.md` must render identically, and
 * `npm run verify:improvements` is what proves the move was lossless.
 */
import type { ImprovementEntry } from '../types';

export const IMP_170: ImprovementEntry = {
  id: 'IMP-170',
  title: 'Add a Pure Reminder Schedule Builder for On-Device Delivery',
  category: 'workflow-polish',
  release: 'alpha-3',
  source: 'session',
  decidedOn: '2026-11-28',
  status: 'active',
  files: [
    'src/features/reminders/reminderSchedule.ts',
    'src/features/reminders/index.ts',
    'src/features/reminders/__tests__/reminderSchedule.test.ts',
    'docs/plans/handoff-platform-ingress.yaml',
    'EXTRACTION_INVENTORY.md',
    'IMPROVEMENTS.md',
    'MODULES.md',
  ],
  invariants: [
    {
      filePath: 'src/features/reminders/reminderSchedule.ts',
      requiredSubstrings: ['export function buildReminderSchedule', 'addReminderDaysIso'],
      rationale:
        'Every delivery channel transports this one pure schedule; if it grows a React hook or a storage import it can no longer run in a worker or a native bridge.',
    },
  ],
};

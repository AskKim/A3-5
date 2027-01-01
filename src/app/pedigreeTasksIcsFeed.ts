/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Turns open tasks into a `.ics` calendar feed. It sits on its own page so the
 * boot code does not pull in the calendar module, which can be switched off.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * The task → feed adapter, kept out of `pedigreeAppWiring.ts` on purpose. `ics-calendar` is a
 * framework module the owner may hide, and a static import of it from a boot module sends its builder
 * to the first paint even when the module is off (`npm run verify:hidden-boot`). So the wiring holds
 * no import of `@features/ics-calendar` at all, and this file is loaded by whoever builds the feed —
 * today only tests, because the feed the app ships is `buildIcsCalendarForTasks` in
 * `@askkim/pedigree-calendar/calendarExport`.
 *
 * It is deliberately absent from `src/app/index.ts`: that barrel is on the boot path, and re-exporting
 * this file there would put the hidden feature back into boot.
 */

import {
  buildGenericIcsCalendar,
  type GenericCalendarEventInput,
  type GenericIcsOutput,
} from '@features/ics-calendar';
import { selectOpenTasks, type WorkspaceTask } from '../domain/models';

/**
 * Binds `@features/ics-calendar` to `WorkspaceTask` rows.
 *
 * Tested, but no screen calls it yet: the feed the app ships is `buildIcsCalendarForTasks` in
 * `@askkim/pedigree-calendar/calendarExport`.
 *
 * @param tasks Every task in the workspace; closed tasks and rows with no real due date are skipped
 * @param options Calendar name, alarm minutes and a fixed `DTSTAMP` for a repeatable test
 * @returns The generic `.ics` output, unchanged from the feature module
 */
export function buildPedigreeTasksIcsFeed(
  tasks: readonly WorkspaceTask[],
  options: {
    calendarName?: string;
    alarmMinutesList?: number[];
    dtStampIso?: string;
  } = {}
): GenericIcsOutput {
  const events: GenericCalendarEventInput[] = selectOpenTasks(tasks, { requireRealDueDate: true })
    .map((task) => ({
      id: task.id,
      title: task.title,
      dateIso: task.dueDateIso,
      allDay: false,
      startHour: 8,
      startMinute: 0,
      durationMinutes: 30,
      description: task.linkedAnimalName
        ? `${task.category} (${task.priority}): ${task.linkedAnimalName}`
        : `${task.category} (${task.priority})`,
      categories: [task.species, task.category].filter(Boolean),
      alarmMinutesList: options.alarmMinutesList ?? [60],
    }));

  return buildGenericIcsCalendar(events, {
    calendarName: options.calendarName || 'Pedigree Tasks',
    prodId: '-//pedigree//calendar//EN',
    uidDomain: 'pedigree.local',
    dtStampIso: options.dtStampIso,
  });
}

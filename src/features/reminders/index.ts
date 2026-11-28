/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The front door for on-device reminders.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Reminders Feature Barrel (`@features/reminders`). Pure scheduling only: this feature decides what
 * is due and when. Delivery belongs to whatever channel consumes the schedule — a service worker, a
 * native notification bridge, a test harness — and no such channel exists yet, which is what IMP-170
 * records.
 */

export * from './reminderSchedule';

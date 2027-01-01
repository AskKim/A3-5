/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Thin entry for the calendar import dialog body. The dialog and its helpers live in calendarImportBodyHelpers.tsx.
 * PART 2 — FOR AI / DEVELOPERS: Re-exports `icsRefusal`, `icsTextCapRefusal`, `emptyCalendarKindFor` and the default dialog from `calendarImportBodyHelpers.tsx`.
 */
import { ModuleBadge } from '../ModuleBadgeInspectorHost';

export { icsRefusal, icsTextCapRefusal, emptyCalendarKindFor } from './calendarImportBodyHelpers';
export { default } from './calendarImportBodyHelpers';

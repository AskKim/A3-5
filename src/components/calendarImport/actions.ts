/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Applies the confirmed calendar rows and sets the dialog status message.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Calendar-import write action moved out of `src/components/CalendarImportModal.tsx` verbatim.
 */
import type { Dispatch, SetStateAction } from 'react';
import type { CalendarImportEventInput } from '../../domain/calendarImportMatching';
import {
  CALENDAR_IMPORT_DUPLICATE_REASON,
  type CalendarImportRowChoice,
} from '../../domain/calendarImportApply';
import type { CalendarImportApplyRow, ManualPick } from './shared';
import type { CalendarImportPlan, CalendarImportSkippedRow } from './summary';

export async function applyConfirmedCalendarImport(
  onCreateBreedings: ((rows: CalendarImportApplyRow[]) => Promise<number>) | undefined,
  applyBusy: boolean,
  pendingRows: CalendarImportApplyRow[],
  plan: CalendarImportPlan,
  skippedRows: CalendarImportSkippedRow[],
  setApplyBusy: Dispatch<SetStateAction<boolean>>,
  setApplyMessage: Dispatch<SetStateAction<string>>,
  setSourceEvents: Dispatch<SetStateAction<CalendarImportEventInput[]>>,
  setPicks: Dispatch<SetStateAction<Record<string, ManualPick>>>,
  setChoices: Dispatch<SetStateAction<Record<string, CalendarImportRowChoice>>>
): Promise<void> {
  if (!onCreateBreedings || applyBusy || pendingRows.length === 0) return;
  setApplyBusy(true);
  setApplyMessage('');
  try {
    const created = await onCreateBreedings(pendingRows);
    if (created >= pendingRows.length) {
      const applied = new Set(pendingRows.map((row) => row.eventId));
      // A Bred entry's matching Due entry (or a repeated title on the same day) is skipped as a
      // duplicate of a row that is now saved. Remove it too, or re-planning the rows left in the
      // dialog would see it as the first of its pairing and offer to create it a second time.
      const duplicateIds = new Set(
        plan.skipped
          .filter((skipped) => skipped.reason === CALENDAR_IMPORT_DUPLICATE_REASON)
          .map((skipped) => skipped.eventId)
      );
      const consumed = new Set([...applied, ...duplicateIds]);
      setSourceEvents((current) => current.filter((event) => !consumed.has(event.eventId)));
      setPicks((current) => {
        const next = { ...current };
        consumed.forEach((eventId) => delete next[eventId]);
        return next;
      });
      setChoices((current) => {
        const next = { ...current };
        consumed.forEach((eventId) => delete next[eventId]);
        return next;
      });
    }
    // The closing count names the rows that stayed behind: a skipped entry is reported here, never
    // dropped in silence.
    const skippedNote =
      skippedRows.length === 0
        ? ''
        : ` ${skippedRows.length} entr${skippedRows.length === 1 ? 'y' : 'ies'} skipped.`;
    setApplyMessage(
      (created === 1
        ? 'Created 1 breeding record.'
        : created >= pendingRows.length
          ? `Created ${created} breeding records.`
          : `Created ${created} of ${pendingRows.length} breeding records.`) + skippedNote
    );
  } catch {
    // Silent by design: the store already reports a persistence failure to the keeper, and the
    // status line below is this dialog's whole error surface.
    setApplyMessage('Nothing was written because the pairings could not be created. Try again.');
  } finally {
    setApplyBusy(false);
  }
}

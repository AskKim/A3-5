/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The range picker and print preview for the printable Gantt wall schedule.
 * It opens when Print Timeline is pressed, lets the keeper switch between a 2-Week and 30-Day
 * window, and hands the black-and-white landscape sheet to the shared print preview.
 * PART 2 — FOR AI / DEVELOPERS: Lazily loaded from `SchedulerGantt` so the builder and preview
 * stay out of the main Tasks Gantt chunk and the precache. Owns the 14/30 day choice; the sheet
 * itself is built by `buildGanttPrintSheetHtml`.
 */

import { ComponentProps, useId, useMemo, useState } from 'react';
import {
  buildGanttPrintSheetHtml,
  type GanttPrintDays,
  type GanttPrintEvent,
} from '../domain/ganttPrintSheet';
import { PrintPreviewModal } from './PrintPreviewModal';

export interface GanttPrintSheetProps {
  events: readonly GanttPrintEvent[];
  startIso: string;
  speciesName: string;
  workspaceName: string;
  onClose: () => void;
}

export function GanttPrintSheet({
  events,
  startIso,
  speciesName,
  workspaceName,
  onClose,
}: GanttPrintSheetProps) {
  const rangeId = useId();
  const [days, setDays] = useState<GanttPrintDays>(14);

  const document = useMemo(
    () =>
      buildGanttPrintSheetHtml({
        events,
        startIso,
        days,
        speciesName,
        workspaceName,
      }),
    [events, startIso, days, speciesName, workspaceName]
  );

  const rangeSelector = (
    <div className="flex flex-wrap items-center gap-2 text-xs">
      <label htmlFor={rangeId} className="font-medium text-[var(--workspace-ink)]">
        Print range
      </label>
      <select
        id={rangeId}
        value={days}
        onChange={(e) => setDays(Number(e.target.value) === 30 ? 30 : 14)}
        className="min-h-11 min-w-0 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-surface)] px-2.5 py-1 text-xs text-[var(--workspace-ink)]"
      >
        <option value={14}>2-Week (14 days)</option>
        <option value={30}>30-Day (30 days)</option>
      </select>
    </div>
  );

  return (
    <PrintPreviewModal
      title={document.title}
      filename={document.filename}
      htmlContent={document.html}
      extraToolbarContent={rangeSelector}
      onClose={onClose}
    />
  );
}

export type GanttPrintSheetModalProps = ComponentProps<typeof GanttPrintSheet>;

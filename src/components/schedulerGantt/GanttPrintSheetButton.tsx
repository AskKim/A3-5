/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import React, { Suspense, lazy, useCallback, useState } from 'react';
import { Printer } from 'lucide-react';
import { formatSystemTaskTitle } from '@askkim/pedigree-calendar/calendarExport';
import type { GanttPrintDays, GanttPrintEvent } from '../../domain/ganttPrintSheet';
import type { Animal, BreedingRecord, SpeciesProfile, WorkspaceSettings } from '../../domain/models';
import type { GanttTimelineModel } from '../../domain/scheduler';
import { SHARED_CLASS_8 } from './shared';

const PrintPreviewModal = lazy(() =>
  import('../PrintPreviewModal').then((module) => ({ default: module.PrintPreviewModal }))
);

export interface GanttPrintSheetButtonProps {
  timeline: GanttTimelineModel;
  settings: WorkspaceSettings;
  speciesName: string;
  taskTitleContext: {
    animals: Animal[];
    breedings: BreedingRecord[];
    speciesProfiles: SpeciesProfile[];
  };
}

export default function GanttPrintSheetButton({
  timeline,
  settings,
  speciesName,
  taskTitleContext,
}: GanttPrintSheetButtonProps) {
  const [printDays, setPrintDays] = useState<GanttPrintDays>(14);
  const [printSheet, setPrintSheet] = useState<{
    html: string;
    title: string;
    filename: string;
  } | null>(null);

  const buildPrintSheet = useCallback(
    async (days: GanttPrintDays) => {
      try {
        const { buildGanttPrintSheetHtml } = await import('../../domain/ganttPrintSheet');
        const events: GanttPrintEvent[] = [];
        for (const lane of timeline.lanes) {
          for (const bar of lane.bars) {
            events.push({
              id: `${lane.laneId}:${bar.task.id}`,
              label: formatSystemTaskTitle(bar.task, settings.calendarSync, taskTitleContext),
              startIso: bar.effectiveStartIso,
              endIso: bar.effectiveDueIso,
            });
          }
        }
        const doc = buildGanttPrintSheetHtml({
          events,
          startIso: timeline.todayIso,
          days,
          speciesName,
          workspaceName: settings.workspaceName,
        });
        setPrintSheet({ html: doc.html, title: doc.title, filename: doc.filename });
      } catch {
        // The print sheet is an on-demand chunk; if it cannot load, close any open sheet.
        setPrintSheet(null);
      }
    },
    [timeline.lanes, timeline.todayIso, settings.calendarSync, settings.workspaceName, speciesName, taskTitleContext]
  );

  return (
    <>
      <button
        type="button"
        onClick={() => void buildPrintSheet(printDays)}
        className="min-h-11 px-2.5 py-1 border inline-flex items-center gap-1.5"
      >
        <Printer className={SHARED_CLASS_8} aria-hidden="true" />
        Print Timeline
      </button>
      {printSheet && (
        <Suspense fallback={null}>
          <PrintPreviewModal
            title={printSheet.title}
            filename={printSheet.filename}
            htmlContent={printSheet.html}
            extraToolbarContent={
              <>
                <label htmlFor="gantt-print-range" className="mr-2">
                  Print range
                </label>
                <select
                  id="gantt-print-range"
                  value={printDays}
                  onChange={(e) => {
                    const next: GanttPrintDays = e.target.value === '30' ? 30 : 14;
                    setPrintDays(next);
                    if (printSheet) void buildPrintSheet(next);
                  }}
                  className="min-h-11 border px-2 py-1 text-xs"
                >
                  <option value={14}>2-Week</option>
                  <option value={30}>30-Day</option>
                </select>
              </>
            }
            onClose={() => setPrintSheet(null)}
          />
        </Suspense>
      )}
    </>
  );
}

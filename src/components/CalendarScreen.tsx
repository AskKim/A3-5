/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The Calendar & Schedule Agenda screen.
 * PART 2 — FOR AI / DEVELOPERS: Thin host wrapper mounting `<PedigreeHostUiBridge>` around
 * `@askkim/pedigree-calendar/CalendarScreen`.
 */

import { Suspense, useState, type ComponentProps } from 'react';
import { CalendarDays, GanttChart } from 'lucide-react';
import { CalendarScreen as PluginCalendarScreen } from '@askkim/pedigree-calendar/CalendarScreen';
import { lazyNamedRoute, RouteErrorBoundary, RouteLoadingFallback } from '@utils/lazyRoute';
import { PedigreeHostUiBridge } from './PedigreeHostUiBridge';

const LazySchedulerGantt = lazyNamedRoute<
  ComponentProps<typeof import('./SchedulerGantt')['SchedulerGantt']>
>(() => import('./SchedulerGantt'), 'SchedulerGantt', 'Scheduler Gantt');

type CalendarGanttProps = ComponentProps<typeof import('./SchedulerGantt')['SchedulerGantt']>;

export type CalendarScreenProps = ComponentProps<typeof PluginCalendarScreen> & {
  /** Optional Gantt schedule props; when present, adds a Month / Gantt switcher. */
  ganttProps?: CalendarGanttProps;
};

export function CalendarScreen({ ganttProps, ...pluginProps }: CalendarScreenProps) {
  const [viewMode, setViewMode] = useState<'month' | 'gantt'>('month');

  return (
    <PedigreeHostUiBridge>
      <div className="space-y-4">
        {ganttProps && (
          <div className="max-w-7xl mx-auto px-4 pt-3 flex items-center justify-end">
            <div
              role="group"
              aria-label="Calendar view"
              className="inline-flex rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-surface)] p-1 gap-1"
            >
              <button
                type="button"
                aria-pressed={viewMode === 'month'}
                onClick={() => setViewMode('month')}
                className={`min-h-10 px-3 py-1.5 rounded-lg text-sm font-medium inline-flex items-center gap-1.5 transition-colors ${
                  viewMode === 'month'
                    ? 'bg-[var(--workspace-accent-fill)] text-[var(--workspace-accent-on-fill)]'
                    : 'text-[var(--workspace-ink)] hover:bg-[var(--workspace-subtle)]'
                }`}
              >
                <CalendarDays className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Month</span>
              </button>
              <button
                type="button"
                aria-pressed={viewMode === 'gantt'}
                onClick={() => setViewMode('gantt')}
                className={`min-h-10 px-3 py-1.5 rounded-lg text-sm font-medium inline-flex items-center gap-1.5 transition-colors ${
                  viewMode === 'gantt'
                    ? 'bg-[var(--workspace-accent-fill)] text-[var(--workspace-accent-on-fill)]'
                    : 'text-[var(--workspace-ink)] hover:bg-[var(--workspace-subtle)]'
                }`}
              >
                <GanttChart className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Gantt</span>
              </button>
            </div>
          </div>
        )}

        {viewMode === 'gantt' && ganttProps ? (
          <div className="max-w-7xl mx-auto px-4 pb-8 space-y-4">
            <RouteErrorBoundary
              routeKey="calendar-gantt"
              routeLabel="Scheduler Gantt"
              onNavigateHome={() => setViewMode('month')}
              homeButtonLabel="Back to Month"
            >
              <Suspense fallback={<RouteLoadingFallback label="Scheduler Gantt" />}>
                <LazySchedulerGantt {...ganttProps} />
              </Suspense>
            </RouteErrorBoundary>
          </div>
        ) : (
          <PluginCalendarScreen {...pluginProps} />
        )}
      </div>
    </PedigreeHostUiBridge>
  );
}

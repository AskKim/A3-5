/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Shared drag state and layout class constants for the barn timeline.
 * PART 2 — FOR AI / DEVELOPERS: Shared types and style constants for the `schedulerGantt/` components.
 */

import type { GanttBarItem } from '../../domain/scheduler';
import type { WorkspaceTask } from '../../domain/models';

export interface ActiveDragState {
  task: WorkspaceTask;
  mode: 'move' | 'resize-start';
  startClientX: number;
  trackWidthPx: number;
  deltaDays: number;
}

export const SHARED_CLASS_1 = 'flex-1 min-w-0 min-h-[34px] px-2.5 py-1 rounded-lg bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] font-mono text-[11px]';
export const SHARED_CLASS_2 = 'min-h-[32px] px-2.5 py-1 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-surface)] hover:bg-[var(--workspace-subtle)] font-mono text-[11px]';
export const SHARED_CLASS_3 = 'w-full p-2 rounded-lg bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] font-mono text-[10px]';
export const SHARED_CLASS_4 = 'inline-flex items-center rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] p-0.5';
export const SHARED_CLASS_5 = 'min-h-[30px] min-w-[30px] rounded-md hover:bg-[var(--workspace-subtle)] flex items-center justify-center';
export const SHARED_CLASS_6 = 'p-3 rounded-xl bg-[var(--workspace-surface)] border border-[var(--workspace-border)] space-y-2';
export const SHARED_CLASS_7 = 'font-semibold text-[var(--workspace-ink)]';
export const SHARED_CLASS_8 = 'w-3.5 h-3.5 text-[var(--workspace-sage)]';
export const SHARED_CLASS_9 = 'font-semibold text-[var(--workspace-ink)] truncate';
export const SHARED_CLASS_10 = 'text-[11px] text-[var(--workspace-muted)]';

export function getBarToneClasses(bar: GanttBarItem): string {
  if (bar.task.completed) {
    return 'bg-[var(--workspace-subtle)] border-[var(--workspace-border)] text-[var(--workspace-muted)] line-through';
  }
  if (bar.escalation.isOverdue || bar.escalation.isCriticalTimeWindow) {
    return 'bg-[var(--workspace-danger)] text-[var(--workspace-on-danger)] border-transparent';
  }
  if (bar.escalation.effectivePriority === 'High') {
    return 'bg-[var(--workspace-terracotta)] text-[var(--workspace-on-terracotta)] border-transparent';
  }
  return 'bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] border-transparent';
}

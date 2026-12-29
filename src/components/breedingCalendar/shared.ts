/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Shared props and class names for the breeding calendar panel split.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Defines `BreedingCalendarPanelProps` and the shared `SHARED_CLASS_*` strings.
 */
import type {
  Animal,
  BreedingRecord,
  ShowEvent,
  SpeciesProfile,
  WorkspaceSettings,
  WorkspaceTask,
} from '../../domain/models';

export interface BreedingCalendarPanelProps {
  speciesProfile: SpeciesProfile;
  breedings: BreedingRecord[];
  tasks: WorkspaceTask[];
  shows: ShowEvent[];
  animals: Animal[];
  settings?: WorkspaceSettings;
  onUpdateSettings?: (
    patch: Partial<WorkspaceSettings>,
    options?: { silent?: boolean }
  ) => Promise<void> | void;
  showHeading?: boolean;
}

export const SHARED_CLASS_1 = 'px-2.5 py-1 rounded-lg bg-[var(--workspace-canvas)] border border-[var(--workspace-border)]';
export const SHARED_CLASS_2 = 'p-2.5 rounded-lg bg-[var(--workspace-surface)] border border-[var(--workspace-border)] flex items-center justify-between gap-2 text-xs';
export const SHARED_CLASS_3 = 'min-h-[34px] min-w-[34px] rounded-lg hover:bg-[var(--workspace-subtle)] flex items-center justify-center';
export const SHARED_CLASS_4 = 'border-[var(--workspace-border)] bg-[var(--workspace-canvas)] text-[var(--workspace-muted)]';
export const SHARED_CLASS_5 = 'bg-[var(--workspace-sage-tint)] border-[var(--workspace-sage)] text-[var(--workspace-ink)]';
export const SHARED_CLASS_6 = 'font-display text-lg sm:text-xl font-semibold text-[var(--workspace-ink)]';
export const SHARED_CLASS_7 = 'text-[11px] font-semibold text-[var(--workspace-muted)] uppercase';
export const SHARED_CLASS_8 = 'text-[11px] text-[var(--workspace-muted)] font-mono tabular-nums';
export const SHARED_CLASS_9 = 'bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)]';
export const SHARED_CLASS_10 = 'flex flex-wrap items-center gap-2';
export const SHARED_CLASS_11 = 'text-[11px] text-[var(--workspace-muted)]';
export const SHARED_CLASS_12 = 'font-semibold text-[var(--workspace-ink)]';
export const SHARED_CLASS_13 = 'text-xs text-[var(--workspace-muted)]';

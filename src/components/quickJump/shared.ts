/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Shared Quick-Jump data: the screen keywords and labels, the target types for screens, animals, tasks and notes, and the dialog's props contract.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Constants (`ACTIVE_SCREEN_KEYWORDS`, `ALL_ROUTE_IDS`, `GROUP_LABELS`) and types (`QuickJumpTarget`, `IndexedEntry`, `QuickJumpDialogProps`) shared by the Quick-Jump dialog, the index hook and the results list.
 */

import type { WorkspaceSnapshot } from '../../domain/models';
import type { QuickJumpGroup, QuickJumpItem } from '../../domain/quickJumpIndex';
import type { WorkspaceRoute } from '../../hooks/workspaceStore/workspaceRoutes';
import { ROUTE_TITLES } from '../../hooks/workspaceStore/workspaceRoutes';

export const ACTIVE_SCREEN_KEYWORDS: Readonly<Partial<Record<WorkspaceRoute, string>>> = Object.freeze({
  home: 'home workspace hub all species',
  dashboard: 'dashboard species hub overview pulse',
  herd: 'herd animals roster registry list',
  bench: 'bench mode fast entry weights bcs trims',
  breeding: 'breeding record pairings litters births due dates',
  growth: 'growth survival lab weights curves',
  tasks: 'tasks chores todo reminders due',
  'e-legs': 'e-legs certificates legs awards',
  calendar: 'calendar schedule dates events',
  pedigree: 'pedigree ancestry tree lineage chart',
  reports: 'reports printable rosters inventory summaries',
  memo: 'memo pad notes scratchpad',
  importExport: 'import export backups restore csv sync',
  settings: 'settings preferences appearance backup storage',
  development: 'development diagnostics offline errors',
});

export const ALL_ROUTE_IDS = Object.keys(ROUTE_TITLES) as WorkspaceRoute[];

export const GROUP_LABELS: Readonly<Record<QuickJumpGroup, string>> = Object.freeze({
  screen: 'Screen',
  animal: 'Animal',
  task: 'Task',
  note: 'Note',
});

export type QuickJumpTarget =
  | { kind: 'screen'; route: WorkspaceRoute }
  | { kind: 'animal'; animalId: string; species: string; isCrossSpecies: boolean }
  | { kind: 'task'; taskId: string; species: string; isCrossSpecies: boolean }
  | { kind: 'note'; scope: 'all' | 'species'; species?: string; isCrossSpecies: boolean };

export interface IndexedEntry {
  readonly item: QuickJumpItem;
  readonly target: QuickJumpTarget;
  readonly isSample?: boolean;
  readonly isCrossSpecies?: boolean;
  readonly switchSpeciesLabel?: string;
}

export interface QuickJumpDialogProps {
  snapshot: WorkspaceSnapshot;
  activeSpeciesName: string;
  isRouteEnabled: (route: string) => boolean;
  sandboxOverrides?: Readonly<Partial<Record<string, string>>>;
  onClose: () => void;
  onSelectRoute: (route: WorkspaceRoute) => void;
  onSelectAnimal: (animalId: string, species: string, isCrossSpecies: boolean) => void;
  onSelectTask: (taskId: string, species: string, isCrossSpecies: boolean) => void;
  onSelectMemo: (scope: 'all' | 'species', species?: string, isCrossSpecies?: boolean) => void;
}

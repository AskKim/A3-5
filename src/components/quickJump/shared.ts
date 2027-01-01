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
  bench: 'bench mode fast entry weights bcs trims clipboard',
  breeding: 'breeding record pairings litters births due dates',
  growth: 'growth survival lab weights curves',
  genetics: 'genetics lab genotype carriers alleles pairing',
  tasks: 'tasks chores todo reminders due',
  shows: 'shows events entries results table',
  'e-legs': 'e-legs certificates legs awards',
  calendar: 'calendar schedule dates events',
  pedigree: 'pedigree ancestry tree lineage chart',
  feed: 'feed ledger inventory feed batches',
  economics: 'economics ledger income expenses receipts mileage',
  crm: 'client crm contacts waitlist reservations',
  reports: 'reports printable rosters inventory summaries',
  memo: 'memo pad notes scratchpad',
  journal: 'journal personal diary entries',
  judge: 'judge notebook bids contracts clubs expenses',
  importExport: 'import export backups restore csv sync',
  settings: 'settings preferences appearance backup storage',
  development: 'development diagnostics offline errors',
  prompts: 'prompts directory templates',
  suggestions: 'suggestions backlog ideas',
  admin: 'admin module reference tools',
  'hider-helper': 'hide module helper',
  workflows: 'workflows automations',
});

export type QuickJumpSettingsSectionId =
  | 'identity'
  | 'species_standards'
  | 'appearance'
  | 'calendar'
  | 'storage_memory'
  | 'backup_install_shortcuts';

export const SETTINGS_SECTION_ENTRIES: readonly {
  readonly id: QuickJumpSettingsSectionId;
  readonly title: string;
  readonly keywords: string;
}[] = Object.freeze([
  { id: 'identity', title: 'Farm & Breeder Identity', keywords: 'settings identity farm breeder name logo contact address privacy' },
  { id: 'species_standards', title: 'Species & Pedigree Standards', keywords: 'settings species pedigree standards breed unit currency generations' },
  { id: 'appearance', title: 'Appearance & Custom Color Studio', keywords: 'settings appearance theme color dark light contrast font text size' },
  { id: 'calendar', title: 'Calendar Integration & Task Alarms', keywords: 'settings calendar ics reminder alarm schedule sync' },
  { id: 'storage_memory', title: 'Device Storage, Photos & Memory', keywords: 'settings storage photos memory cache quota compress database' },
  { id: 'backup_install_shortcuts', title: 'Backup, Install & Shortcuts', keywords: 'settings backup restore export import zip shortcuts keyboard install offline' },
]);

export const QUICK_JUMP_TOP_MATCHES = 5;

declare global {
  interface Window {
    _q?: string;
    _s?: (sectionId: string) => void;
  }
}

export const ALL_ROUTE_IDS = Object.keys(ROUTE_TITLES) as WorkspaceRoute[];

export const GROUP_LABELS: Readonly<Record<QuickJumpGroup, string>> = Object.freeze({
  screen: 'Screen',
  animal: 'Animal',
  task: 'Task',
  note: 'Note',
});

export type QuickJumpTarget =
  | { kind: 'screen'; route: WorkspaceRoute }
  | { kind: 'settings'; sectionId: QuickJumpSettingsSectionId }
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
  more?: boolean;
  onMore?: (expanded: boolean) => void;
  onSelectSettingsSection?: (sectionId: QuickJumpSettingsSectionId) => void;
  sandboxOverrides?: Readonly<Partial<Record<string, string>>>;
  onClose: () => void;
  onSelectRoute: (route: WorkspaceRoute) => void;
  onSelectAnimal: (animalId: string, species: string, isCrossSpecies: boolean) => void;
  onSelectTask: (taskId: string, species: string, isCrossSpecies: boolean) => void;
  onSelectMemo: (scope: 'all' | 'species', species?: string, isCrossSpecies?: boolean) => void;
}

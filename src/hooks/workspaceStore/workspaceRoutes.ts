/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The list of screens the app can show, and which of them sit outside a species.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Route vocabulary shared by the store and its slices.
 *
 * `WorkspaceRoute` and `NON_SPECIES_ROUTES` used to live in `useWorkspaceStore.ts`, which forced any
 * slice that needs to know whether a route is species-scoped (species selection, navigation) to import
 * the store and close an import cycle. The store re-exports the type, so screens keep importing it
 * from the same place.
 */

export type WorkspaceRoute =
  | 'home'
  | 'dashboard'
  | 'herd'
  | 'bench'
  | 'breeding'
  | 'growth'
  | 'genetics'
  | 'tasks'
  | 'shows'
  | 'e-legs'
  | 'calendar'
  | 'pedigree'
  | 'feed'
  | 'economics'
  | 'youth-4h-books'
  | 'youth-ffa-books'
  | 'crm'
  | 'reports'
  | 'memo'
  | 'journal'
  | 'judge'
  | 'importExport'
  | 'settings'
  | 'development'
  | 'prompts'
  | 'suggestions'
  | 'admin'
  | 'hider-helper'
  | 'workflows';

/** Routes outside a species: no species records are selected while one of these is showing. */
export const NON_SPECIES_ROUTES = new Set<WorkspaceRoute>([
  'home',
  'settings',
  'importExport',
  'development',
  'prompts',
  'suggestions',
  'admin',
  'hider-helper',
  'workflows',
]);

/**
 * Human-readable page name per route, used for `document.title` and the page-level `<h1>`.
 * Kept next to the vocabulary itself so a new route cannot be added without a name.
 */
export const ROUTE_TITLES: Readonly<Record<WorkspaceRoute, string>> = {
  home: 'All Species',
  dashboard: 'Species Hub',
  herd: 'Herd',
  bench: 'Clipboard',
  breeding: 'Breeding Record',
  growth: 'Growth & Survival Lab',
  genetics: 'Genetics Lab',
  tasks: 'Tasks',
  shows: 'Shows & Events',
  'e-legs': 'E-Legs',
  calendar: 'Calendar',
  pedigree: 'Pedigree',
  feed: 'Feed Ledger',
  economics: 'Economics',
  'youth-4h-books': '4-H Project Books',
  'youth-ffa-books': 'FFA Project Books',
  crm: 'Client CRM',
  reports: 'Reports',
  memo: 'Memo Pad',
  journal: 'Personal Journal',
  judge: "Judge's Notebook",
  importExport: 'Import/Export',
  settings: 'Settings',
  development: 'Development',
  prompts: 'Prompts Directory',
  suggestions: 'Suggestions Backlog',
  admin: 'Admin',
  'hider-helper': 'Hide Module Helper',
  workflows: 'Workflows',
};

/**
 * Routes whose screen renders no page-level heading of its own, so the app shell supplies the
 * single `<h1>` for them. Every other route owns exactly one visible `<h1>`.
 */
export const SHELL_HEADING_ROUTES: ReadonlySet<WorkspaceRoute> = new Set<WorkspaceRoute>([
  'home',
  'dashboard',
  'herd',
  'breeding',
  'pedigree',
]);

/**
 * Which screen the first-run wizard owns.
 *
 * First run holds every screen. Until setup is finished, the shell lands on Home and mounts
 * `GettingStartedScreen`, whatever route was open — including a reload straight onto `/breeding/`,
 * `/herd/` or `/pedigree/`. One rule decides this; screens do not add their own first-run checks.
 * The one exception is the Import / Export hub (Recovery & Backups) after the storage-full alert
 * button on Getting Started opens it: `recoveryOpen` lets that hub show while setup is unsaved.
 * Kept beside the route vocabulary — not in a module of its own — so the workspaceStore module
 * count stays where the knowledge base says it is.
 */
export const FIRST_RUN_WIZARD_ROUTE: WorkspaceRoute = 'home';

/** True on every route while the workspace still needs its first run, except the open recovery hub. */
export function shouldShowFirstRunWizard(
  route: WorkspaceRoute,
  needsGettingStarted: boolean,
  recoveryOpen = false
): boolean {
  return needsGettingStarted && !(recoveryOpen && route === 'importExport');
}

/**
 * The landing route for a start-up snapshot: Home while first run is unfinished, otherwise the
 * route the launch asked for. Uses the same rule as the shell so boot and render cannot disagree.
 */
export function firstRunLandingRoute(
  route: WorkspaceRoute,
  needsGettingStarted: boolean
): WorkspaceRoute {
  return shouldShowFirstRunWizard(route, needsGettingStarted) ? FIRST_RUN_WIZARD_ROUTE : route;
}

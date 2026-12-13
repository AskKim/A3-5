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
  dashboard: 'Species Workspace Hub',
  herd: 'Herd',
  bench: 'Bench Mode',
  breeding: 'Breeding',
  growth: 'Growth & Survival Lab',
  genetics: 'Genetics Lab',
  tasks: 'Tasks',
  shows: 'Shows & Events',
  'e-legs': 'E-Legs',
  calendar: 'Calendar',
  pedigree: 'Pedigree',
  feed: 'Feed Ledger',
  economics: 'Economics',
  crm: 'Client CRM',
  reports: 'Reports',
  memo: 'Memo Pad',
  journal: 'Personal Journal',
  judge: "Judge's Notebook",
  importExport: 'Import / Export Hub',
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
 * DEFECT "WIZARD SWALLOWS DEEP LINKS": the shell used to mount `GettingStartedScreen` on every route
 * but Import/Export until a workspace existed, so `/herd/`, `/breeding/` and every other deep link
 * opened on "Welcome to The Free Pedigree Project" and the visitor never saw the page asked for. The
 * wizard lives at the root now; every other route renders its own screen and heading and shows
 * `EmptyWorkspaceNotice`. Kept beside the route vocabulary — not in a module of its own — so the
 * workspaceStore module count stays where the knowledge base says it is.
 */
export const FIRST_RUN_WIZARD_ROUTE: WorkspaceRoute = 'home';

/** True only on the landing page while the workspace still needs its first run. */
export function shouldShowFirstRunWizard(
  route: WorkspaceRoute,
  needsGettingStarted: boolean
): boolean {
  return needsGettingStarted && route === FIRST_RUN_WIZARD_ROUTE;
}

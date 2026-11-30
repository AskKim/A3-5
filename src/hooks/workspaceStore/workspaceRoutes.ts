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
  | 'modules';

/** Routes outside a species: no species records are selected while one of these is showing. */
export const NON_SPECIES_ROUTES = new Set<WorkspaceRoute>([
  'home',
  'settings',
  'importExport',
  'development',
  'prompts',
  'suggestions',
  'admin',
  'modules',
]);

/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The route table. Add a screen here, never in `src/App.tsx`.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * `ROUTES` is the one spelling of every route id, `ROUTE_VIEWS` mounts one module per route and
 * `ROUTE_LABELS` names it in the page chrome. The shell imports these three and renders
 * `ROUTE_VIEWS[route]`, so a new screen adds one module in this folder and one row here — the
 * boot-locked `src/App.tsx` and its `BOOT_ENTRY_LOCK_CHECKSUMS` hash stay untouched.
 *
 * `scripts/hidden-omission-plan.ts` reads this folder (file name = route id) to map each route to
 * the screen module the build may stub, so the folder listing is the route list there too.
 *
 * Wiring: docs/WIRING_GUIDE.md § 4 — route table, module ids and the hidden-build stub.
 */

import type { WorkspaceRoute } from '../../hooks/workspaceStore/storeFacades';
import { adminRoute } from './admin';
import { benchRoute } from './bench';
import { breedingRoute } from './breeding';
import { crmRoute } from './crm';
import { dashboardRoute } from './dashboard';
import { developmentRoute } from './development';
import { economicsRoute } from './economics';
import { feedRoute } from './feed';
import { herdRoute } from './herd';
import { homeRoute } from './home';
import { importExportRoute } from './importExport';
import { journalRoute } from './journal';
import { judgeRoute } from './judge';
import { memoRoute } from './memo';
import { modulesRoute } from './modules';
import { pedigreeRoute } from './pedigree';
import { promptsRoute } from './prompts';
import { reportsRoute } from './reports';
import { settingsRoute } from './settings';
import { suggestionsRoute } from './suggestions';
import type { RouteView } from './types';

/**
 * Canonical route names, one spelling per screen. Navigation, shortcuts and conditional screens
 * read their ids from here so a typo cannot invent a route that renders nothing.
 */
export const ROUTES = {
  home: 'home',
  dashboard: 'dashboard',
  herd: 'herd',
  bench: 'bench',
  breeding: 'breeding',
  pedigree: 'pedigree',
  feed: 'feed',
  economics: 'economics',
  crm: 'crm',
  reports: 'reports',
  memo: 'memo',
  journal: 'journal',
  judge: 'judge',
  importExport: 'importExport',
  settings: 'settings',
  development: 'development',
  prompts: 'prompts',
  suggestions: 'suggestions',
  admin: 'admin',
  modules: 'modules',
} as const satisfies Record<WorkspaceRoute, WorkspaceRoute>;

/** Every route's module, in route-id order. A missing entry fails the `Record` type. */
export const ROUTE_VIEWS: Record<WorkspaceRoute, RouteView> = {
  home: homeRoute,
  dashboard: dashboardRoute,
  herd: herdRoute,
  bench: benchRoute,
  breeding: breedingRoute,
  pedigree: pedigreeRoute,
  feed: feedRoute,
  economics: economicsRoute,
  crm: crmRoute,
  reports: reportsRoute,
  memo: memoRoute,
  journal: journalRoute,
  judge: judgeRoute,
  importExport: importExportRoute,
  settings: settingsRoute,
  development: developmentRoute,
  prompts: promptsRoute,
  suggestions: suggestionsRoute,
  admin: adminRoute,
  modules: modulesRoute,
};

/** The label a route shows in the header, its touch target and its loading skeleton. */
export const ROUTE_LABELS: Record<WorkspaceRoute, string> = {
  home: homeRoute.label,
  dashboard: dashboardRoute.label,
  herd: herdRoute.label,
  bench: benchRoute.label,
  breeding: breedingRoute.label,
  pedigree: pedigreeRoute.label,
  feed: feedRoute.label,
  economics: economicsRoute.label,
  crm: crmRoute.label,
  reports: reportsRoute.label,
  memo: memoRoute.label,
  journal: journalRoute.label,
  judge: judgeRoute.label,
  importExport: importExportRoute.label,
  settings: settingsRoute.label,
  development: developmentRoute.label,
  prompts: promptsRoute.label,
  suggestions: suggestionsRoute.label,
  admin: adminRoute.label,
  modules: modulesRoute.label,
};

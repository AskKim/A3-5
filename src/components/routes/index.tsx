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
import { geneticsRoute } from './genetics';
import { growthRoute } from './growth';
import { herdRoute } from './herd';
import { homeRoute } from './home';
import { importExportRoute } from './importExport';
import { journalRoute } from './journal';
import { judgeRoute } from './judge';
import { memoRoute } from './memo';
import { hiderHelperRoute } from './hider-helper';
import { pedigreeRoute } from './pedigree';
import { promptsRoute } from './prompts';
import { reportsRoute } from './reports';
import { settingsRoute } from './settings';
import { tasksRoute } from './tasks';
import { showsRoute } from './shows';
import { eLegsRoute } from './e-legs';
import { calendarRoute } from './calendar';
import { suggestionsRoute } from './suggestions';
import { workflowsRoute } from './workflows';
import { isAppModuleId, ModuleBadge } from '../ModuleBadgeInspector';
import type { RouteView } from './types';

/**
 * One route's screen, with the inspector's pill in its corner and automatic `data-module-owner`
 * coverage for the whole route DOM (no hand-built list required; nested `ModuleOwned` wrappers
 * override it via `closest('[data-module-owner]')`).
 */
function withModuleBadge(view: RouteView): RouteView {
  return {
    ...view,
    render: (context) => (
      <div
        data-module-owner={isAppModuleId(view.id) ? view.id : 'shell'}
        style={{ display: 'contents' }}
      >
        {view.render(context)}
        <ModuleBadge moduleId={view.id} placement="screen" />
      </div>
    ),
  };
}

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
  growth: 'growth',
  genetics: 'genetics',
  tasks: 'tasks',
  shows: 'shows',
  'e-legs': 'e-legs',
  calendar: 'calendar',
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
  'hider-helper': 'hider-helper',
  workflows: 'workflows',
} as const satisfies Record<WorkspaceRoute, WorkspaceRoute>;

/** Every route's module, in route-id order. A missing entry fails the `Record` type. */
export const ROUTE_VIEWS: Record<WorkspaceRoute, RouteView> = {
  home: withModuleBadge(homeRoute),
  dashboard: withModuleBadge(dashboardRoute),
  herd: withModuleBadge(herdRoute),
  bench: withModuleBadge(benchRoute),
  breeding: withModuleBadge(breedingRoute),
  growth: withModuleBadge(growthRoute),
  genetics: withModuleBadge(geneticsRoute),
  tasks: withModuleBadge(tasksRoute),
  shows: withModuleBadge(showsRoute),
  'e-legs': withModuleBadge(eLegsRoute),
  calendar: withModuleBadge(calendarRoute),
  pedigree: withModuleBadge(pedigreeRoute),
  feed: withModuleBadge(feedRoute),
  economics: withModuleBadge(economicsRoute),
  crm: withModuleBadge(crmRoute),
  reports: withModuleBadge(reportsRoute),
  memo: withModuleBadge(memoRoute),
  journal: withModuleBadge(journalRoute),
  judge: withModuleBadge(judgeRoute),
  importExport: withModuleBadge(importExportRoute),
  settings: withModuleBadge(settingsRoute),
  development: withModuleBadge(developmentRoute),
  prompts: withModuleBadge(promptsRoute),
  suggestions: withModuleBadge(suggestionsRoute),
  admin: withModuleBadge(adminRoute),
  'hider-helper': withModuleBadge(hiderHelperRoute),
  workflows: withModuleBadge(workflowsRoute),
};

/** The label a route shows in the header, its touch target and its loading skeleton. */
export const ROUTE_LABELS: Record<WorkspaceRoute, string> = {
  home: homeRoute.label,
  dashboard: dashboardRoute.label,
  herd: herdRoute.label,
  bench: benchRoute.label,
  breeding: breedingRoute.label,
  growth: growthRoute.label,
  genetics: geneticsRoute.label,
  tasks: tasksRoute.label,
  shows: showsRoute.label,
  'e-legs': eLegsRoute.label,
  calendar: calendarRoute.label,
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
  'hider-helper': hiderHelperRoute.label,
  workflows: workflowsRoute.label,
};

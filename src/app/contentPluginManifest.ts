/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The one manifest of every optional screen and panel plugin in the app.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Declarative Content-Plugin Manifest (`src/app/contentPluginManifest.ts`).
 *
 * Consolidates metadata (`id`, `kind`, `defaultStatus`, `routePath`, `deepLinkable`, `modulePath`,
 * `exportName`) for all 30 content modules — both the 18 route-backed screens and the 12 route-less
 * panels (`healthReference`, `binder`, `qr-codes`, `youth-4h-books`, `youth-ffa-books`, `wool`,
 * `cages`, `storage-forecast`, `rescue-bundle`, `withdrawal-poster`, `barn-sitter`,
 * `scoped-cache-reset`).
 *
 * Kept free of `src/components/` and `moduleHiderIds.ts` imports (reading only `deepLinkRoutes.ts`)
 * so `moduleHiderIds.ts`, route registration, and Node build scripts can read it without layer
 * violations or circular imports.
 */

import { DEEP_LINKABLE_ROUTE_NAMES } from '../domain/deepLinkRoutes';

type ContentPluginKind = 'route' | 'panel';
type ContentPluginStatus = 'active' | 'hidden';

const DEEP_LINKABLE_ROUTE_SET: ReadonlySet<string> = new Set(DEEP_LINKABLE_ROUTE_NAMES);

export const ROUTELESS_CONTENT_PLUGIN_IDS = [
  'healthReference',
  'binder',
  'qr-codes',
  'youth-4h-books',
  'youth-ffa-books',
  'wool',
  'cages',
  'storage-forecast',
  'rescue-bundle',
  'withdrawal-poster',
  'barn-sitter',
  'scoped-cache-reset',
] as const;

type RoutelessContentPluginId = (typeof ROUTELESS_CONTENT_PLUGIN_IDS)[number];

export const ROUTE_CONTENT_PLUGIN_IDS = [
  'dashboard',
  'herd',
  'bench',
  'breeding',
  'growth',
  'pedigree',
  'feed',
  'economics',
  'crm',
  'reports',
  'memo',
  'journal',
  'judge',
  'genetics',
  'tasks',
  'shows',
  'e-legs',
  'calendar',
] as const;

type RouteContentPluginId = (typeof ROUTE_CONTENT_PLUGIN_IDS)[number];
type ContentPluginId = RouteContentPluginId | RoutelessContentPluginId;

interface ContentPluginDescriptor {
  readonly id: ContentPluginId;
  readonly kind: ContentPluginKind;
  readonly defaultStatus: ContentPluginStatus;
  readonly routePath: string | null;
  readonly deepLinkable: boolean;
  /** Component module path for lazy/stubbed loading (resolved in `src/components/` or build plugins). */
  readonly modulePath: string | null;
  /** Named export of `modulePath` when `modulePath` is set. */
  readonly exportName: string | null;
}

type ManifestRow = readonly [
  ContentPluginId,
  ContentPluginKind,
  ContentPluginStatus,
  string | null,
  string | null,
  string | null,
];

const RAW_CONTENT_PLUGIN_MANIFEST_ROWS: readonly ManifestRow[] = [
  ['dashboard', 'route', 'active', '/dashboard/', 'src/components/routes/dashboard', 'dashboardRoute'],
  ['herd', 'route', 'active', '/herd/', 'src/components/routes/herd', 'herdRoute'],
  ['bench', 'route', 'active', '/bench/', 'src/components/routes/bench', 'benchRoute'],
  ['breeding', 'route', 'active', '/breeding/', 'src/components/routes/breeding', 'breedingRoute'],
  ['growth', 'route', 'hidden', '/growth/', 'src/components/routes/growth', 'growthRoute'],
  ['pedigree', 'route', 'active', '/pedigree/', 'src/components/routes/pedigree', 'pedigreeRoute'],
  ['feed', 'route', 'hidden', '/feed/', 'src/components/routes/feed', 'feedRoute'],
  ['economics', 'route', 'hidden', '/economics/', 'src/components/routes/economics', 'economicsRoute'],
  ['crm', 'route', 'hidden', '/crm/', 'src/components/routes/crm', 'crmRoute'],
  ['reports', 'route', 'hidden', '/reports/', 'src/components/routes/reports', 'reportsRoute'],
  ['memo', 'route', 'active', '/memo/', 'src/components/routes/memo', 'memoRoute'],
  ['journal', 'route', 'hidden', '/journal/', 'src/components/routes/journal', 'journalRoute'],
  ['judge', 'route', 'hidden', '/judge/', 'src/components/routes/judge', 'judgeRoute'],
  ['genetics', 'route', 'hidden', '/genetics/', 'src/components/routes/genetics', 'geneticsRoute'],
  ['tasks', 'route', 'active', '/tasks/', 'src/components/routes/tasks', 'tasksRoute'],
  ['shows', 'route', 'hidden', '/shows/', 'src/components/routes/shows', 'showsRoute'],
  ['e-legs', 'route', 'hidden', '/e-legs/', 'src/components/routes/e-legs', 'eLegsRoute'],
  ['calendar', 'route', 'hidden', '/calendar/', 'src/components/routes/calendar', 'calendarRoute'],
  ['healthReference', 'panel', 'hidden', null, 'src/components/HealthReferencePanel', 'HealthReferenceModal'],
  ['binder', 'panel', 'hidden', null, 'src/components/print-preview/BinderOptionsPanel', 'BinderOptionsPanel'],
  ['qr-codes', 'panel', 'hidden', null, null, null],
  ['youth-4h-books', 'panel', 'hidden', null, null, null],
  ['youth-ffa-books', 'panel', 'hidden', null, null, null],
  ['wool', 'panel', 'hidden', null, 'src/components/WoolHarvestPanel', 'WoolHarvestPanel'],
  ['cages', 'panel', 'hidden', null, 'src/components/FacilityPenBoard', 'FacilityPenBoard'],
  ['storage-forecast', 'panel', 'hidden', null, 'src/components/settings-sync/StorageForecastCard', 'StorageForecastCard'],
  ['rescue-bundle', 'panel', 'hidden', null, 'src/components/development/RescueBundlePanel', 'RescueBundlePanel'],
  ['withdrawal-poster', 'panel', 'hidden', null, 'src/components/WithdrawalPoster', 'WithdrawalPoster'],
  ['barn-sitter', 'panel', 'hidden', null, 'src/components/barn-sitter/BarnSitterSheetPanel', 'BarnSitterSheetPanel'],
  ['scoped-cache-reset', 'panel', 'hidden', null, 'src/components/diagnostics/ScopedCacheResetPanel', 'ScopedCacheResetPanel'],
];

export const CONTENT_PLUGIN_MANIFEST: readonly ContentPluginDescriptor[] = Object.freeze(
  RAW_CONTENT_PLUGIN_MANIFEST_ROWS.map(([id, kind, defaultStatus, routePath, modulePath, exportName]) =>
    Object.freeze({
      id,
      kind,
      defaultStatus,
      routePath,
      deepLinkable: kind === 'route' && DEEP_LINKABLE_ROUTE_SET.has(id),
      modulePath,
      exportName,
    })
  )
);

export const CONTENT_PLUGIN_BY_ID: Readonly<Record<ContentPluginId, ContentPluginDescriptor>> =
  Object.freeze(
    Object.fromEntries(
      CONTENT_PLUGIN_MANIFEST.map((entry) => [entry.id, entry])
    ) as Record<ContentPluginId, ContentPluginDescriptor>
  );

export const CONTENT_PLUGIN_DEFAULT_STATUS: Readonly<Record<ContentPluginId, ContentPluginStatus>> =
  Object.freeze(
    Object.fromEntries(
      CONTENT_PLUGIN_MANIFEST.map((entry) => [entry.id, entry.defaultStatus])
    ) as Record<ContentPluginId, ContentPluginStatus>
  );

export function getContentPlugin(id: ContentPluginId): ContentPluginDescriptor {
  return CONTENT_PLUGIN_BY_ID[id];
}

export function listContentPlugins(kind?: ContentPluginKind): readonly ContentPluginDescriptor[] {
  if (!kind) {
    return CONTENT_PLUGIN_MANIFEST;
  }
  return CONTENT_PLUGIN_MANIFEST.filter((entry) => entry.kind === kind);
}

export function listRoutelessContentPlugins(): readonly ContentPluginDescriptor[] {
  return listContentPlugins('panel');
}

export function listDeepLinkableContentPluginIds(): readonly RouteContentPluginId[] {
  return CONTENT_PLUGIN_MANIFEST.filter(
    (entry): entry is ContentPluginDescriptor & { id: RouteContentPluginId } =>
      entry.kind === 'route' && DEEP_LINKABLE_ROUTE_SET.has(entry.id)
  ).map((entry) => entry.id);
}

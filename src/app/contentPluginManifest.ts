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
 * `exportName`) for all 25 content modules — both the 18 route-backed screens and the 7 route-less
 * panels (`healthReference`, `binder`, `qr-codes`, `youth-4h-books`, `youth-ffa-books`, `wool`,
 * `cages`).
 *
 * Kept free of `src/components/` and `moduleHiderIds.ts` imports (reading only `deepLinkRoutes.ts`)
 * so `moduleHiderIds.ts`, route registration, and Node build scripts can read it without layer
 * violations or circular imports.
 */

import { DEEP_LINKABLE_ROUTE_NAMES } from '../domain/deepLinkRoutes';

export type ContentPluginKind = 'route' | 'panel';
export type ContentPluginStatus = 'active' | 'hidden';

const DEEP_LINKABLE_ROUTE_SET: ReadonlySet<string> = new Set(DEEP_LINKABLE_ROUTE_NAMES);

export const ROUTELESS_CONTENT_PLUGIN_IDS = [
  'healthReference',
  'binder',
  'qr-codes',
  'youth-4h-books',
  'youth-ffa-books',
  'wool',
  'cages',
] as const;

export type RoutelessContentPluginId = (typeof ROUTELESS_CONTENT_PLUGIN_IDS)[number];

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

export type RouteContentPluginId = (typeof ROUTE_CONTENT_PLUGIN_IDS)[number];
export type ContentPluginId = RouteContentPluginId | RoutelessContentPluginId;

export interface ContentPluginDescriptor {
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

const RAW_CONTENT_PLUGIN_MANIFEST: readonly ContentPluginDescriptor[] = [
  // Route-backed content modules (18)
  {
    id: 'dashboard',
    kind: 'route',
    defaultStatus: 'active',
    routePath: '/dashboard/',
    deepLinkable: true,
    modulePath: 'src/components/routes/dashboard',
    exportName: 'dashboardRoute',
  },
  {
    id: 'herd',
    kind: 'route',
    defaultStatus: 'active',
    routePath: '/herd/',
    deepLinkable: true,
    modulePath: 'src/components/routes/herd',
    exportName: 'herdRoute',
  },
  {
    id: 'bench',
    kind: 'route',
    defaultStatus: 'active',
    routePath: '/bench/',
    deepLinkable: true,
    modulePath: 'src/components/routes/bench',
    exportName: 'benchRoute',
  },
  {
    id: 'breeding',
    kind: 'route',
    defaultStatus: 'active',
    routePath: '/breeding/',
    deepLinkable: true,
    modulePath: 'src/components/routes/breeding',
    exportName: 'breedingRoute',
  },
  {
    id: 'growth',
    kind: 'route',
    defaultStatus: 'hidden',
    routePath: '/growth/',
    deepLinkable: true,
    modulePath: 'src/components/routes/growth',
    exportName: 'growthRoute',
  },
  {
    id: 'pedigree',
    kind: 'route',
    defaultStatus: 'active',
    routePath: '/pedigree/',
    deepLinkable: true,
    modulePath: 'src/components/routes/pedigree',
    exportName: 'pedigreeRoute',
  },
  {
    id: 'feed',
    kind: 'route',
    defaultStatus: 'hidden',
    routePath: '/feed/',
    deepLinkable: false,
    modulePath: 'src/components/routes/feed',
    exportName: 'feedRoute',
  },
  {
    id: 'economics',
    kind: 'route',
    defaultStatus: 'hidden',
    routePath: '/economics/',
    deepLinkable: true,
    modulePath: 'src/components/routes/economics',
    exportName: 'economicsRoute',
  },
  {
    id: 'crm',
    kind: 'route',
    defaultStatus: 'hidden',
    routePath: '/crm/',
    deepLinkable: false,
    modulePath: 'src/components/routes/crm',
    exportName: 'crmRoute',
  },
  {
    id: 'reports',
    kind: 'route',
    defaultStatus: 'hidden',
    routePath: '/reports/',
    deepLinkable: true,
    modulePath: 'src/components/routes/reports',
    exportName: 'reportsRoute',
  },
  {
    id: 'memo',
    kind: 'route',
    defaultStatus: 'active',
    routePath: '/memo/',
    deepLinkable: true,
    modulePath: 'src/components/routes/memo',
    exportName: 'memoRoute',
  },
  {
    id: 'journal',
    kind: 'route',
    defaultStatus: 'hidden',
    routePath: '/journal/',
    deepLinkable: true,
    modulePath: 'src/components/routes/journal',
    exportName: 'journalRoute',
  },
  {
    id: 'judge',
    kind: 'route',
    defaultStatus: 'hidden',
    routePath: '/judge/',
    deepLinkable: false,
    modulePath: 'src/components/routes/judge',
    exportName: 'judgeRoute',
  },
  {
    id: 'genetics',
    kind: 'route',
    defaultStatus: 'hidden',
    routePath: '/genetics/',
    deepLinkable: false,
    modulePath: 'src/components/routes/genetics',
    exportName: 'geneticsRoute',
  },
  {
    id: 'tasks',
    kind: 'route',
    defaultStatus: 'active',
    routePath: '/tasks/',
    deepLinkable: true,
    modulePath: 'src/components/routes/tasks',
    exportName: 'tasksRoute',
  },
  {
    id: 'shows',
    kind: 'route',
    defaultStatus: 'hidden',
    routePath: '/shows/',
    deepLinkable: true,
    modulePath: 'src/components/routes/shows',
    exportName: 'showsRoute',
  },
  {
    id: 'e-legs',
    kind: 'route',
    defaultStatus: 'hidden',
    routePath: '/e-legs/',
    deepLinkable: true,
    modulePath: 'src/components/routes/e-legs',
    exportName: 'eLegsRoute',
  },
  {
    id: 'calendar',
    kind: 'route',
    defaultStatus: 'hidden',
    routePath: '/calendar/',
    deepLinkable: false,
    modulePath: 'src/components/routes/calendar',
    exportName: 'calendarRoute',
  },

  // Route-less content modules (7)
  {
    id: 'healthReference',
    kind: 'panel',
    defaultStatus: 'hidden',
    routePath: null,
    deepLinkable: false,
    modulePath: 'src/components/HealthReferencePanel',
    exportName: 'HealthReferenceModal',
  },
  {
    id: 'binder',
    kind: 'panel',
    defaultStatus: 'hidden',
    routePath: null,
    deepLinkable: false,
    modulePath: 'src/components/print-preview/BinderOptionsPanel',
    exportName: 'BinderOptionsPanel',
  },
  {
    id: 'qr-codes',
    kind: 'panel',
    defaultStatus: 'hidden',
    routePath: null,
    deepLinkable: false,
    modulePath: null,
    exportName: null,
  },
  {
    id: 'youth-4h-books',
    kind: 'panel',
    defaultStatus: 'hidden',
    routePath: null,
    deepLinkable: false,
    modulePath: null,
    exportName: null,
  },
  {
    id: 'youth-ffa-books',
    kind: 'panel',
    defaultStatus: 'hidden',
    routePath: null,
    deepLinkable: false,
    modulePath: null,
    exportName: null,
  },
  {
    id: 'wool',
    kind: 'panel',
    defaultStatus: 'hidden',
    routePath: null,
    deepLinkable: false,
    modulePath: 'src/components/WoolHarvestPanel',
    exportName: 'WoolHarvestPanel',
  },
  {
    id: 'cages',
    kind: 'panel',
    defaultStatus: 'hidden',
    routePath: null,
    deepLinkable: false,
    modulePath: 'src/components/FacilityPenBoard',
    exportName: 'FacilityPenBoard',
  },
];

export const CONTENT_PLUGIN_MANIFEST: readonly ContentPluginDescriptor[] = Object.freeze(
  RAW_CONTENT_PLUGIN_MANIFEST.map((entry) =>
    Object.freeze({
      ...entry,
      deepLinkable: entry.kind === 'route' && DEEP_LINKABLE_ROUTE_SET.has(entry.id),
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

/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: One list of every screen in the nav bars: its name, the button that stays lit when it is open, its position, and the module switch that can hide it.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * NAV_CATALOG — the single navigation metadata source for `PrimaryNav` (desktop top nav) and
 * `MobileBottomNav` (phone bar). Each entry carries the route id, keeper-facing label, lit parent
 * button, global order, hidden module id, icon key, keyboard shortcut, tablet overflow flag and the
 * nav surfaces it appears on. Both bars read this catalog and keep their existing destination sets:
 * the desktop top nav shows the entries marked `primary`, and the mobile bar shows every entry marked
 * `mobile`. The catalog is dependency-free and keyed by plain route ids so `src/app/` stays off
 * `src/hooks/` and `src/components/`.
 */

export type NavSurface = 'primary' | 'mobile';

export type NavIconKey =
  | 'home'
  | 'calendarCheck'
  | 'listFilter'
  | 'sparkles'
  | 'gitFork'
  | 'fileBarChart'
  | 'listChecks'
  | 'calendar'
  | 'trophy'
  | 'trendingUp'
  | 'scale'
  | 'stickyNote'
  | 'dna'
  | 'package'
  | 'dollarSign'
  | 'users'
  | 'bookOpen'
  | 'arrowDownUp'
  | 'settings';

export interface NavDestination {
  /** Route id used by `ROUTES`, `onNavigate`, `routeHrefFor` and `isAppRouteEnabled`. */
  readonly id: string;
  /** Keeper-facing label shown in both nav bars. */
  readonly label: string;
  /** The nav button that stays lit while this destination is open; top-level entries are their own parent. */
  readonly parent: string;
  /** Global display order across both nav bars. */
  readonly order: number;
  /** Module id checked by `isAppRouteEnabled`; `null` for shell screens that are always open. */
  readonly hiddenModuleId: string | null;
  /** Icon key resolved by `src/components/navCatalogIcons.ts`. */
  readonly icon: NavIconKey;
  /** Desktop keyboard shortcut letter, or `null` when none is shown. */
  readonly shortcut: string | null;
  /** Whether the desktop bar keeps this entry in its `More ▾` menu below the `xl` breakpoint. */
  readonly tabletMore: boolean;
  /** Nav bars that show this destination. */
  readonly surfaces: readonly NavSurface[];
  /** Whether the phone bar's Suspense fallback shows this entry before the full bar loads. */
  readonly mobileFallback: boolean;
}

function navDestination(entry: NavDestination): NavDestination {
  return Object.freeze({
    ...entry,
    surfaces: Object.freeze([...entry.surfaces]),
  });
}

/**
 * The one nav catalog. Labels are the existing keeper-facing wording; where the desktop bar and
 * phone bar differed on an older label, the desktop wording is kept here.
 */
export const NAV_CATALOG: readonly NavDestination[] = Object.freeze([
  navDestination({
    id: 'home',
    label: 'All Species',
    parent: 'home',
    order: 1,
    hiddenModuleId: null,
    icon: 'home',
    shortcut: 'h',
    tabletMore: false,
    mobileFallback: true,
    surfaces: ['primary', 'mobile'],
  }),
  navDestination({
    id: 'dashboard',
    label: 'Dashboard',
    parent: 'dashboard',
    order: 2,
    hiddenModuleId: 'dashboard',
    icon: 'calendarCheck',
    shortcut: 'd',
    tabletMore: false,
    mobileFallback: true,
    surfaces: ['primary', 'mobile'],
  }),
  navDestination({
    id: 'herd',
    label: 'Herd',
    parent: 'herd',
    order: 3,
    hiddenModuleId: 'herd',
    icon: 'listFilter',
    shortcut: 'r',
    tabletMore: false,
    mobileFallback: true,
    surfaces: ['primary', 'mobile'],
  }),
  navDestination({
    id: 'breeding',
    label: 'Breeding Record',
    parent: 'breeding',
    order: 4,
    hiddenModuleId: 'breeding',
    icon: 'sparkles',
    shortcut: 'b',
    tabletMore: false,
    mobileFallback: true,
    surfaces: ['primary', 'mobile'],
  }),
  navDestination({
    id: 'pedigree',
    label: 'Pedigree',
    parent: 'pedigree',
    order: 5,
    hiddenModuleId: 'pedigree',
    icon: 'gitFork',
    shortcut: 'p',
    tabletMore: false,
    mobileFallback: true,
    surfaces: ['primary', 'mobile'],
  }),
  navDestination({
    id: 'reports',
    label: 'Reports',
    parent: 'reports',
    order: 6,
    hiddenModuleId: 'reports',
    icon: 'fileBarChart',
    shortcut: 'o',
    tabletMore: false,
    mobileFallback: true,
    surfaces: ['primary', 'mobile'],
  }),
  navDestination({
    id: 'tasks',
    label: 'Tasks',
    parent: 'tasks',
    order: 7,
    hiddenModuleId: 'tasks',
    icon: 'listChecks',
    shortcut: null,
    tabletMore: false,
    mobileFallback: false,
    surfaces: ['mobile'],
  }),
  navDestination({
    id: 'calendar',
    label: 'Calendar',
    parent: 'calendar',
    order: 8,
    hiddenModuleId: 'calendar',
    icon: 'calendar',
    shortcut: null,
    tabletMore: false,
    mobileFallback: false,
    surfaces: ['mobile'],
  }),
  navDestination({
    id: 'shows',
    label: 'Shows',
    parent: 'shows',
    order: 9,
    hiddenModuleId: 'shows',
    icon: 'trophy',
    shortcut: null,
    tabletMore: false,
    mobileFallback: false,
    surfaces: ['mobile'],
  }),
  navDestination({
    id: 'growth',
    label: 'Growth',
    parent: 'breeding',
    order: 10,
    hiddenModuleId: 'growth',
    icon: 'trendingUp',
    shortcut: null,
    tabletMore: true,
    mobileFallback: false,
    surfaces: ['primary', 'mobile'],
  }),
  navDestination({
    id: 'bench',
    label: 'Bench',
    parent: 'bench',
    order: 11,
    hiddenModuleId: 'bench',
    icon: 'scale',
    shortcut: 'k',
    tabletMore: true,
    mobileFallback: false,
    surfaces: ['primary', 'mobile'],
  }),
  navDestination({
    id: 'memo',
    label: 'Memo Pad',
    parent: 'memo',
    order: 12,
    hiddenModuleId: 'memo',
    icon: 'stickyNote',
    shortcut: null,
    tabletMore: true,
    mobileFallback: false,
    surfaces: ['primary', 'mobile'],
  }),
  navDestination({
    id: 'genetics',
    label: 'Genetics',
    parent: 'genetics',
    order: 13,
    hiddenModuleId: 'genetics',
    icon: 'dna',
    shortcut: null,
    tabletMore: false,
    mobileFallback: false,
    surfaces: ['mobile'],
  }),
  navDestination({
    id: 'feed',
    label: 'Feed',
    parent: 'feed',
    order: 14,
    hiddenModuleId: 'feed',
    icon: 'package',
    shortcut: null,
    tabletMore: false,
    mobileFallback: false,
    surfaces: ['mobile'],
  }),
  navDestination({
    id: 'economics',
    label: 'Economics',
    parent: 'economics',
    order: 15,
    hiddenModuleId: 'economics',
    icon: 'dollarSign',
    shortcut: null,
    tabletMore: false,
    mobileFallback: false,
    surfaces: ['mobile'],
  }),
  navDestination({
    id: 'crm',
    label: 'CRM',
    parent: 'crm',
    order: 16,
    hiddenModuleId: 'crm',
    icon: 'users',
    shortcut: null,
    tabletMore: false,
    mobileFallback: false,
    surfaces: ['mobile'],
  }),
  navDestination({
    id: 'journal',
    label: 'Journal',
    parent: 'journal',
    order: 17,
    hiddenModuleId: 'journal',
    icon: 'bookOpen',
    shortcut: null,
    tabletMore: false,
    mobileFallback: false,
    surfaces: ['mobile'],
  }),
  navDestination({
    id: 'importExport',
    label: 'Import',
    parent: 'importExport',
    order: 18,
    hiddenModuleId: 'importExport',
    icon: 'arrowDownUp',
    shortcut: null,
    tabletMore: false,
    mobileFallback: false,
    surfaces: ['mobile'],
  }),
  navDestination({
    id: 'settings',
    label: 'Settings',
    parent: 'settings',
    order: 19,
    hiddenModuleId: null,
    icon: 'settings',
    shortcut: null,
    tabletMore: false,
    mobileFallback: false,
    surfaces: ['mobile'],
  }),
]);

const NAV_DESTINATIONS_BY_ID: ReadonlyMap<string, NavDestination> = new Map(
  NAV_CATALOG.map((entry) => [entry.id, entry])
);

function destinationsFor(surface: NavSurface): readonly NavDestination[] {
  return Object.freeze(
    NAV_CATALOG.filter((entry) => entry.surfaces.includes(surface)).sort(
      (left, right) => left.order - right.order
    )
  );
}

/** Desktop top-nav destinations in catalog order. */
export const PRIMARY_NAV_DESTINATIONS: readonly NavDestination[] = destinationsFor('primary');

/** Phone bottom-bar destinations in catalog order. */
export const MOBILE_NAV_DESTINATIONS: readonly NavDestination[] = destinationsFor('mobile');

/** All catalog destinations shown on one nav surface, in catalog order. */
export function listNavDestinations(surface: NavSurface): readonly NavDestination[] {
  return surface === 'primary' ? PRIMARY_NAV_DESTINATIONS : MOBILE_NAV_DESTINATIONS;
}

/** Looks up a destination by route id. */
export function getNavDestination(routeId: string): NavDestination | undefined {
  return NAV_DESTINATIONS_BY_ID.get(routeId);
}

/** Whether a destination's hidden module is open; shell destinations with no module id stay open. */
export function isNavDestinationEnabled(
  destination: NavDestination,
  isRouteEnabled: (routeId: string) => boolean
): boolean {
  return destination.hiddenModuleId === null || isRouteEnabled(destination.hiddenModuleId);
}

/**
 * Nested route → nav-button map derived from the catalog. Kept for callers that read the old map;
 * top-level destinations are absent because they are their own nav button.
 */
export const ACTIVE_NAV_PARENT: Readonly<Record<string, string>> = Object.freeze(
  Object.fromEntries(
    NAV_CATALOG.filter((entry) => entry.parent !== entry.id).map((entry) => [
      entry.id,
      entry.parent,
    ])
  )
);

/** The nav button that represents `route`: the route itself, or the parent it is reached from. */
export function resolveActiveNavRoute<T extends string>(route: T): T {
  return (NAV_DESTINATIONS_BY_ID.get(route)?.parent as T | undefined) ?? route;
}

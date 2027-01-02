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
  | 'calCheck'
  | 'filter'
  | 'sparkles'
  | 'fork'
  | 'chart'
  | 'checks'
  | 'calendar'
  | 'trophy'
  | 'trend'
  | 'scale'
  | 'note'
  | 'dna'
  | 'package'
  | 'money'
  | 'users'
  | 'book'
  | 'arrows'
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

const BOTH_SURFACES: readonly NavSurface[] = ['primary', 'mobile'];
const MOBILE_ONLY: readonly NavSurface[] = ['mobile'];

/** Short keys keep the catalog literal compact; each fills one `NavDestination` field. */
interface NavOptions {
  /** Label when it is not the id with its first letter capitalized. */
  l?: string;
  p?: string;
  m?: string | null;
  k?: string | null;
  t?: boolean;
  f?: boolean;
  s?: readonly NavSurface[];
}

/** Builds one complete catalog entry; order is its 1-based position in the catalog. */
function navDestination(
  id: string,
  icon: NavIconKey,
  { l = id[0].toUpperCase() + id.slice(1), p = id, m = id, k = null, t = false, f = false, s = MOBILE_ONLY }: NavOptions = {}
): Omit<NavDestination, 'order'> {
  return {
    id,
    label: l,
    parent: p,
    hiddenModuleId: m,
    icon,
    shortcut: k,
    tabletMore: t,
    mobileFallback: f,
    surfaces: s,
  };
}

/**
 * The one nav catalog. Labels are the existing keeper-facing wording; where the desktop bar and
 * phone bar differed on an older label, the desktop wording is kept here. Register anchors read
 * this roster: All Species, Herd, Pedigree, Dashboard, Bench, Import, Memo Pad, Breeding Record, Tasks.
 */
export const NAV_CATALOG: readonly NavDestination[] = (
  ([
    navDestination('home', 'home', { l: 'All Species', k: 'h', m: null, f: true, s: BOTH_SURFACES }),
    navDestination('dashboard', 'calCheck', { k: 'd', f: true, s: BOTH_SURFACES }),
    navDestination('herd', 'filter', { k: 'r', f: true, s: BOTH_SURFACES }),
    navDestination('breeding', 'sparkles', { l: 'Breeding Record', k: 'b', f: true, s: BOTH_SURFACES }),
    navDestination('pedigree', 'fork', { k: 'p', f: true, s: BOTH_SURFACES }),
    navDestination('reports', 'chart', { k: 'o', f: true, s: BOTH_SURFACES }),
    navDestination('tasks', 'checks'),
    navDestination('calendar', 'calendar'),
    navDestination('shows', 'trophy'),
    navDestination('growth', 'trend', { p: 'breeding', t: true, s: BOTH_SURFACES }),
    navDestination('bench', 'scale', { l: 'Clipboard', k: 'k', t: true, s: BOTH_SURFACES }),
    navDestination('memo', 'note', { l: 'Memo Pad', t: true, s: BOTH_SURFACES }),
    navDestination('genetics', 'dna'),
    navDestination('feed', 'package'),
    navDestination('economics', 'money'),
    navDestination('youth-4h-books', 'trophy'),
    navDestination('youth-ffa-books', 'book'),
    navDestination('crm', 'users', { l: 'CRM' }),
    navDestination('journal', 'book'),
    navDestination('importExport', 'arrows', { l: 'Import' }),
    navDestination('settings', 'settings', { m: null }),
  ] as const).map((entry, index) => ({ ...entry, order: index + 1 }))
);

/** Desktop top-nav destinations in catalog order. */
export const PRIMARY_NAV_DESTINATIONS: readonly NavDestination[] = NAV_CATALOG.filter((entry) =>
  entry.surfaces.includes('primary')
);

/** Phone bottom-bar destinations in catalog order. */
export const MOBILE_NAV_DESTINATIONS: readonly NavDestination[] = NAV_CATALOG.filter((entry) =>
  entry.surfaces.includes('mobile')
);

/** All catalog destinations shown on one nav surface, in catalog order. */
export function listNavDestinations(surface: NavSurface): readonly NavDestination[] {
  return surface === 'primary' ? PRIMARY_NAV_DESTINATIONS : MOBILE_NAV_DESTINATIONS;
}

/** Looks up a destination by route id. */
export function getNavDestination(routeId: string): NavDestination | undefined {
  return NAV_CATALOG.find((entry) => entry.id === routeId);
}

/** Whether a destination's hidden module is open; shell destinations with no module id stay open. */
export function isNavDestinationEnabled(
  destination: NavDestination,
  isRouteEnabled: (routeId: string) => boolean
): boolean {
  return destination.hiddenModuleId === null || isRouteEnabled(destination.hiddenModuleId);
}

/** The nav button that represents `route`: the route itself, or the parent it is reached from. */
export function resolveActiveNavRoute<T extends string>(route: T): T {
  return ((NAV_CATALOG.find((entry) => entry.id === route)?.parent as T | undefined) ?? route);
}

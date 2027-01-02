/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Which screens an outside link is allowed to open directly.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Deep-link workspace allowlist (`src/domain/deepLinkRoutes.ts`).
 *
 * `?route=` arrives from QR codes, app shortcuts and the Android shell (which mirrors this list in
 * `MainActivity.kt`). Only screens that read sensibly with nothing preselected are listed: a screen
 * that needs an animal, cage or chore must arrive through its own parameter so a missing record can
 * be named instead of silently showing an empty page.
 */

export const DEEP_LINKABLE_ROUTE_NAMES = [
  'dashboard',
  'herd',
  'bench',
  'breeding',
  'growth',
  'tasks',
  'shows',
  'e-legs',
  'calendar',
  'pedigree',
  'economics',
  'youth-4h-books',
  'youth-ffa-books',
  'reports',
  'memo',
  'journal',
  'importExport',
  'settings',
  'development',
] as const;

export type DeepLinkableRouteName = (typeof DEEP_LINKABLE_ROUTE_NAMES)[number];

/**
 * Returns the canonical route name, or null when the value is not one we may open.
 *
 * `isRouteEnabled` lets the host app veto a name whose module is switched off, so a link to a
 * hidden screen is rejected here instead of being handed to the shell. Callers that pass nothing
 * accept the whole allowlist, which is already narrow on its own.
 */
export function resolveDeepLinkableRouteName(
  value: string | null | undefined,
  isRouteEnabled?: (route: DeepLinkableRouteName) => boolean
): DeepLinkableRouteName | null {
  if (!value) {
    return null;
  }
  const trimmed = value.trim();
  if (!trimmed) {
    return null;
  }
  const match = DEEP_LINKABLE_ROUTE_NAMES.find((candidate) => candidate === trimmed);
  if (!match) {
    return null;
  }
  return isRouteEnabled && !isRouteEnabled(match) ? null : match;
}

export interface AppDeepLinkTarget {
  taskId: string; animalId: string; cageId: string; species: string; route: string;
  emergencyReset: boolean; hasDeepLink: boolean; isHandoff: boolean;
}

/** Startup deep-link parser with caps: at most 32 pairs, no control chars, bounded fields. */
export function parseAppDeepLinkParams(search: string | undefined | null): AppDeepLinkTarget {
  const capped = (search || '').replace(/^\?/, '').split('&').slice(0, 32).join('&');
  const map = new URLSearchParams(capped);
  const clean = (key: string, max: number) =>
    (map.get(key) || '').replace(/[\u0000-\u001f\u007f]/g, '').trim().slice(0, max);
  const taskId = clean('taskId', 128), animalId = clean('animalId', 128);
  const cageId = clean('cageId', 128), species = clean('species', 80), route = clean('route', 64);
  return {
    taskId, animalId, cageId, species, route,
    emergencyReset: map.get('emergency_reset') === 'true',
    hasDeepLink: Boolean(taskId || animalId || cageId || species || route),
    isHandoff: Boolean(animalId && route === 'herd'),
  };
}

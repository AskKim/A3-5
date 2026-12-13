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
  'pedigree',
  'economics',
  'reports',
  'memo',
  'journal',
  'importExport',
  'settings',
] as const;

export type DeepLinkableRouteName = (typeof DEEP_LINKABLE_ROUTE_NAMES)[number];

/**
 * Real screens a pasted path may open, which get no published page and no `?route=` alias.
 *
 * DEFECT "/admin/ 404": `/admin/` is a real screen with no page of its own, so `routeNameFromPathname`
 * refused it and a pasted path landed on the landing page with nothing to show for it — the address
 * answered 404. A name on this list is opened by path (and by the `?route=` alias the 404 fallback
 * writes) without joining the published set: it stays out of the sitemap, gets no prerendered page
 * and is never offered for indexing. Only screens that read sensibly with nothing preselected belong
 * here.
 */
export const APP_ONLY_ROUTE_NAMES = ['admin'] as const;

export type AppOnlyRouteName = (typeof APP_ONLY_ROUTE_NAMES)[number];

/**
 * The app-only screen a hint names, or null when it is not one of them or its module is switched off.
 */
export function resolveAppOnlyRouteName(
  value: string | null | undefined,
  isRouteEnabled?: (route: AppOnlyRouteName) => boolean
): AppOnlyRouteName | null {
  const trimmed = value?.trim();
  if (!trimmed) return null;
  const match = APP_ONLY_ROUTE_NAMES.find((candidate) => candidate === trimmed);
  if (!match) return null;
  return isRouteEnabled && !isRouteEnabled(match) ? null : match;
}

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

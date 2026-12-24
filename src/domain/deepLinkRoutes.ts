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
  'reports',
  'memo',
  'journal',
  'importExport',
  'settings',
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

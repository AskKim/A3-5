/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: A nested screen keeps the nav button it was opened from lit (Growth keeps Breeding lit).
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * ACTIVE_NAV_PARENT — the one map from a nested route to the nav button that opens it, and the resolver both bars read. A screen cannot know which button brought the keeper there, so the relation lives here beside the route type.
 */


/**
 * The map is keyed by route id, not by the store's `WorkspaceRoute` type: the layer audit keeps
 * `src/app/` off `src/hooks/`, and a nav parent is a plain string pair. The generic resolver keeps
 * callers' route unions intact.
 */
export const ACTIVE_NAV_PARENT: Readonly<Record<string, string>> = Object.freeze({
  growth: 'breeding',
});

/** The nav button that represents `route`: the route itself, or the parent it is reached from. */
export function resolveActiveNavRoute<T extends string>(route: T): T {
  return (ACTIVE_NAV_PARENT[route] as T | undefined) ?? route;
}

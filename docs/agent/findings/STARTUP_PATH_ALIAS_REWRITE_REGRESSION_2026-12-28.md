SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Boot rewrite still follows the alias when a path wins — 2026-12-28

**Last-Edited Timestamp:** 2026-12-28
**Status:** Fixed in commit `6328b6e34` (2026-12-28): `useStartupHydration.ts` restores the path-wins branch, and `startupHydrationArms.test.ts` covers `/herd/?route=dashboard` keeping `/herd/`.

## PART 1 — FOR HUMANS

Shape 19 sweep of the defect rows marked done without a check. One row is live again on
`origin/main` `467ed8e98`: row 3 of `docs/agent/FRESH_EYES_EDGE_CASES.yaml`, the startup
canonicaliser in `useStartupHydration.ts`.

**Could a keeper still hit it? Yes.**

Open a screen path with a different `?route=` alias, for example `/herd/?route=dashboard`. The path
wins, so the app renders Herd. But the boot clean-up rewrites the address bar to `/dashboard/`
because it reads the alias only. A refresh then opens Dashboard, a screen the keeper did not choose.

The row was fixed in commit `82289f3e` (2026-12-03): when both a path and an alias are present, the
rewrite kept the path. Commit `b476bdefe` (2026-12-24) rewrote the same block to add the held
first-run route and dropped the `pathRouteName` branch, while keeping the comment that says the path
wins. The row has no standing check: the path-plus-conflicting-alias test its own text asked for was
never added, so the regression passed the gates. The fix is one line: restore the
`pathRouteName ? window.location.pathname : ...` branch before the alias branch.

## PART 2 — FOR AI / DEVELOPERS

- **Live code:** `src/hooks/workspaceStore/useStartupHydration.ts:241-245` on `origin/main`
  `467ed8e98`. Lines 241-242 say "The path wins when both are present, so the rewrite must name the
  route that actually rendered — not the alias it outranked — or a refresh lands on a screen never
  shown." Lines 243-245 read:

  ```ts
  const canonicalHref = aliasRouteName
    ? routeHrefFor(aliasRouteName, import.meta.env.BASE_URL)
    : window.location.pathname;
  ```

- **Why it is hit:** `pathRouteName = routeNameFromPathname(pathname, BASE_URL)` is `herd`;
  `aliasRouteName = resolveDeepLinkableRouteName(deepTarget.route, isAppRouteEnabled)` is
  `dashboard`; `requestedRoute = pathRouteName ?? aliasRouteName` is `herd`, so `landing.route` is
  Herd. `deepTarget.hasDeepLink` is true, so `replaceState` runs with `canonicalHref =
  routeHrefFor('dashboard', BASE_URL)` → `/dashboard/`. A refresh opens Dashboard.
- **History:** `git show 82289f3e -- src/hooks/workspaceStore/useStartupHydration.ts` added the
  `pathRouteName ? window.location.pathname : aliasRouteName ? ... : ...` branch. `git show
  b476bdefe -- src/hooks/workspaceStore/useStartupHydration.ts` added `pendingSetupRoute` and
  replaced the block with the alias-only form. `git blame -L 243,245` on `origin/main` names
  `b476bdefe` for the three live lines.
- **Standing check:** none. `src/hooks/__tests__/startupHydrationRecovery.test.ts` and
  `src/hooks/__tests__/sqliteRestoreAndBootRouting.test.tsx` exist but name no path-plus-conflicting
  alias case, and `82289f3e` touched neither file. The row is weak because its fix has no check; no
  new test is proposed here.
- **Scope:** this page records the defect and the one-line fix; no app code was changed in this job.

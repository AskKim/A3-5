import { Suspense, lazy } from 'react';
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The row of screen links in the top bar on a wide screen.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * PrimaryNav — the desktop primary navigation. Real anchors keep the prerendered screens a crawlable link graph; in-app clicks stay instant; a nested route lights its parent. Renders nothing when no entry is enabled.
 */

import { isAppRouteEnabled } from '@app/ModuleHider';
import { routeHrefFor } from '../domain/routePaths';
import { resolveActiveNavRoute } from '../app/activeNavParent';
import { ROUTES } from './routes';
import type { WorkspaceRoute } from '../hooks/workspaceStore/workspaceRoutes';
const PrimaryNavEnhanced = lazy(() => import('./PrimaryNavEnhanced'));

const PRIMARY_NAV_ITEMS = [
  [ROUTES.home, 'All Species', 'h'],
  [ROUTES.dashboard, 'Dashboard', 'd'],
  [ROUTES.herd, 'Herd', 'r'],
  [ROUTES.bench, 'Bench', 'k'],
  [ROUTES.breeding, 'Breeding Record', 'b'],
  [ROUTES.growth, 'Growth', null],
  [ROUTES.pedigree, 'Pedigree', 'p'],
  [ROUTES.memo, 'Memo Pad', null],
  [ROUTES.reports, 'Reports', 'o'],
] as const;

export function PrimaryNav(props: { route: WorkspaceRoute; onNavigate: (route: WorkspaceRoute) => void }) {
  return (
    <Suspense fallback={<PrimaryNavFallback {...props} />}>
      <PrimaryNavEnhanced {...props} />
    </Suspense>
  );
}

function PrimaryNavFallback({
  route,
  onNavigate,
}: {
  route: WorkspaceRoute;
  onNavigate: (route: WorkspaceRoute) => void;
}) {
  const activeRoute = resolveActiveNavRoute(route);

  return (
    <nav
      aria-label="Primary Navigation"
      className="hidden md:flex items-center md:gap-2.5 xl:gap-5 text-xs lg:text-sm font-medium shrink-0"
    >
      {PRIMARY_NAV_ITEMS.filter(([id]) => isAppRouteEnabled(id)).map(([id, label, shortcut]) => {
        const active = activeRoute === id;
        // Bench, Growth and Memo only fit from xl (1280 px). At 1024 the Manual Offline pill grows
        // the right zone to 391 px, so the five original links stay alone with the 10 px gap.
        const responsiveClass =
          id === ROUTES.bench || id === ROUTES.growth || id === ROUTES.memo
            ? 'hidden xl:inline-block'
            : '';
        return (
          <a
            key={id}
            href={routeHrefFor(id, import.meta.env.BASE_URL)}
            onClick={(event) => {
              if (
                event.button !== 0 ||
                event.metaKey ||
                event.ctrlKey ||
                event.shiftKey ||
                event.altKey
              ) {
                return;
              }
              event.preventDefault();
              onNavigate(id);
            }}
            aria-current={active ? 'page' : undefined}
            aria-keyshortcuts={shortcut ?? undefined}
            title={shortcut ? `${label} (Shortcut: ${shortcut.toUpperCase()})` : label}
            className={`min-h-11 min-w-11 inline-flex items-center justify-center py-1 transition-colors whitespace-nowrap shrink-0 border-b-2 ${responsiveClass} ${
              active
                ? 'border-(--workspace-sage) text-(--workspace-ink) font-semibold'
                : 'border-transparent text-(--workspace-muted) hover:text-(--workspace-ink)'
            }`}
          >
            {label}
          </a>
        );
      })}
    </nav>
  );
}

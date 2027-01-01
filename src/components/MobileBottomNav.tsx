import { Suspense, lazy } from 'react';
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The bar of screen buttons at the bottom of a phone screen.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * MobileBottomNav — the phone bar. The enabled list is filtered once and the track count comes from it, so a hidden module leaves no empty column; zero entries render no bar. A nested route lights its parent. Safe-area and 44px targets come from the shell CSS.
 */

import {
  CalendarCheck,
  FileBarChart2,
  GitFork,
  Home,
  ListFilter,
  Sparkles,
  type LucideIcon,
} from 'lucide-react';
import { isAppRouteEnabled } from '@app/ModuleHider';
import {
  isNavDestinationEnabled,
  listNavDestinations,
  resolveActiveNavRoute,
  type NavIconKey,
} from '../app/activeNavParent';
import type { WorkspaceRoute } from '../hooks/workspaceStore/workspaceRoutes';
const MobileBottomNavEnhanced = lazy(() => import('./MobileBottomNavEnhanced'));

const MOBILE_NAV_DESTINATIONS = listNavDestinations('mobile').filter(
  (entry) => entry.mobileFallback
);
const FALLBACK_ICONS: Partial<Record<NavIconKey, LucideIcon>> = {
  home: Home,
  calendarCheck: CalendarCheck,
  listFilter: ListFilter,
  sparkles: Sparkles,
  gitFork: GitFork,
  fileBarChart: FileBarChart2,
};

export function MobileBottomNav(props: { route: WorkspaceRoute; onNavigate: (route: WorkspaceRoute) => void }) {
  return (
    <Suspense fallback={<MobileBottomNavFallback {...props} />}>
      <MobileBottomNavEnhanced {...props} />
    </Suspense>
  );
}

function MobileBottomNavFallback({
  route,
  onNavigate,
}: {
  route: WorkspaceRoute;
  onNavigate: (route: WorkspaceRoute) => void;
}) {
  const activeRoute = resolveActiveNavRoute(route);
  const items = MOBILE_NAV_DESTINATIONS.filter((entry) =>
    isNavDestinationEnabled(entry, isAppRouteEnabled)
  );
  if (items.length === 0) return null;

  return (
    <nav
      aria-label="Mobile Bottom Navigation"
      // DEFECT "TWO NAVS": `display: grid` used to be inline here, and an inline style outranks the
      // `md:hidden` utility, so a wide screen showed this bar under the header's Primary Navigation —
      // two navigations on one screen. The grid is a class now, so the breakpoint can hide it.
      className="md:hidden grid fixed bottom-0 left-0 right-0 z-(--z-chrome) safe-area-nav safe-area-bottom safe-area-edges bg-(--workspace-surface)/95 backdrop-blur-md border-t border-(--workspace-border) items-center"
      // One track per rendered button: the bar always fills its width, whatever is hidden.
      style={{ gridTemplateColumns: `repeat(${items.length}, minmax(0, 1fr))` }}
    >
      {items.map((entry) => {
        const id = entry.id as WorkspaceRoute;
        const { label } = entry;
        const Icon = FALLBACK_ICONS[entry.icon];
        const active = activeRoute === id;
        return (
          <button
            key={id}
            type="button"
            onClick={() => onNavigate(id)}
            aria-current={active ? 'page' : undefined}
            className={`h-full min-w-0 flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium transition-colors ${
              active ? 'text-(--workspace-ink) font-semibold' : 'text-(--workspace-muted)'
            }`}
          >
            <span
              className={`px-2 py-0.5 rounded-full transition-colors ${
                active ? 'bg-(--workspace-accent-fill) text-(--workspace-accent-on-fill)' : ''
              }`}
            >
              {Icon ? <Icon className="w-4 h-4" aria-hidden="true" /> : null}
            </span>
            {/* No `truncate`: "All Species" needs two lines at 320px. */}
            <span className="max-w-full text-center leading-[1.15]">{label}</span>
          </button>
        );
      })}
    </nav>
  );
}

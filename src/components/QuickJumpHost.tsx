/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Owns the global "/" and Ctrl/Cmd+K Find shortcuts and opens the Quick-Jump Finder only when it is needed, so the finder stays out of the first download.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazy Quick-Jump host: subscribes to `quickJumpTrigger`, loads `QuickJumpDialog` through `lazyNamedRoute` inside `RouteErrorBoundary`, and routes the chosen screen, animal or task through the store or `setRoute`.
 */
import { type ComponentProps, useEffect, useState, useSyncExternalStore } from 'react';
import {
  closeQuickJump,
  getQuickJumpOpen,
  subscribeQuickJumpOpen,
} from '@utils/quickJumpTrigger';
import { lazyNamedRoute } from '@utils/lazyRoute';
import { RouteErrorBoundary } from '@utils/lazyRoute';
import { isAppRouteEnabled } from '@app/ModuleHider';
import { ROUTES } from './routes';
import type {
  WorkspaceRoute,
  WorkspaceStore,
  WorkspaceStoreShellOverlayFacade,
} from '../hooks/workspaceStore/storeFacades';

const QuickJumpDialog = lazyNamedRoute<
  ComponentProps<typeof import('./QuickJumpDialog')['QuickJumpDialog']>
>(() => import('./QuickJumpDialog'), 'QuickJumpDialog', 'Quick-Jump Finder');

interface QuickJumpHostProps {
  activeSpeciesName: string;
  setRoute: (next: WorkspaceRoute) => void;
  snapshot: NonNullable<WorkspaceStore['snapshot']>;
  store: WorkspaceStoreShellOverlayFacade;
}

export function QuickJumpHost({ activeSpeciesName, setRoute, snapshot, store }: QuickJumpHostProps) {
  const open = useSyncExternalStore(subscribeQuickJumpOpen, getQuickJumpOpen, getQuickJumpOpen);
  const [expanded, setExpanded] = useState(false);
  useEffect(() => {
    if (!open) setExpanded(false);
  }, [open]);
  const onClose = closeQuickJump;
  if (!open) return null;
  return (
    <RouteErrorBoundary
      routeKey="quick-jump-finder"
      routeLabel="Quick-Jump Finder"
      onNavigateHome={onClose}
    >
      <QuickJumpDialog
        snapshot={snapshot}
        activeSpeciesName={activeSpeciesName}
        isRouteEnabled={isAppRouteEnabled}
        expanded={expanded}
        onExpandedChange={setExpanded}
        onSelectSettingsSection={(sectionId) => {
          if (typeof window !== 'undefined') {
            (window as unknown as { __pedigreeSettingsSection?: string }).__pedigreeSettingsSection =
              sectionId;
            window.dispatchEvent(new Event('pedigree:settings-section'));
          }
          setRoute(ROUTES.settings);
        }}
        onClose={onClose}
        onSelectRoute={(nextRoute) => {
          setRoute(nextRoute);
        }}
        onSelectAnimal={(animalId, species, isCrossSpecies) => {
          if (isCrossSpecies || (!activeSpeciesName && species)) {
            store.selectSpeciesWorkspace(species, ROUTES.herd);
            store.setSelectedAnimalId(animalId);
          } else {
            store.setSelectedAnimalId(animalId);
            setRoute(ROUTES.herd);
          }
          if (typeof window !== 'undefined' && typeof document !== 'undefined') {
            window.requestAnimationFrame(() => {
              window.requestAnimationFrame(() => {
                const heading = document.querySelector<HTMLElement>('main h1,#page-title');
                if (heading) {
                  if (!heading.hasAttribute('tabindex')) heading.setAttribute('tabindex', '-1');
                  heading.focus({ preventScroll: true });
                }
              });
            });
          }
        }}
        onSelectTask={(taskId, species, isCrossSpecies) => {
          if (isCrossSpecies || (!activeSpeciesName && species)) {
            store.selectSpeciesWorkspace(species, ROUTES.tasks);
            store.setHighlightedTaskId(taskId);
          } else {
            store.setHighlightedTaskId(taskId);
            setRoute(ROUTES.tasks);
          }
        }}
        onSelectMemo={(scope, species, isCrossSpecies) => {
          if (scope === 'all') {
            store.openAllSpeciesMemo();
          } else if ((isCrossSpecies || !activeSpeciesName) && species) {
            store.selectSpeciesWorkspace(species, ROUTES.memo);
          } else {
            setRoute(ROUTES.memo);
          }
        }}
      />
    </RouteErrorBoundary>
  );
}

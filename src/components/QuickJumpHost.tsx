/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Lazy Quick-Jump host: owns the global "/" and Ctrl/Cmd+K triggers and renders the lazy finder.
 */
import { type ComponentProps, useEffect, useState } from 'react';
import { QUICK_JUMP_OPEN_EVENT } from '@utils/quickJumpTrigger';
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
  disabled?: boolean;
  activeSpeciesName: string;
  setRoute: (next: WorkspaceRoute) => void;
  snapshot: NonNullable<WorkspaceStore['snapshot']>;
  store: WorkspaceStoreShellOverlayFacade;
}

export function QuickJumpHost({ disabled = false, activeSpeciesName, setRoute, snapshot, store }: QuickJumpHostProps) {
  const [open, setOpen] = useState(false);
  const onClose = () => setOpen(false);
  useEffect(() => {
    if (disabled && open) setOpen(false);
  }, [disabled, open]);
  useEffect(() => {
    const editable = (t: EventTarget | null) =>
      t instanceof HTMLElement &&
      (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable || Boolean(t.closest('[role="textbox"],[role="combobox"],[role="listbox"],[role="menu"],[role="slider"],[role="application"],[contenteditable="true"]')));
    const blocked = () =>
      disabled ||
      Boolean(document.querySelector('[role="dialog"], [aria-modal="true"]'));
    const onKey = (event: KeyboardEvent) => {
      if (event.isComposing || event.defaultPrevented || event.repeat) return;
      const modK = (event.ctrlKey || event.metaKey) && !event.altKey && !event.shiftKey && event.key.toLowerCase() === 'k';
      if (open && modK) {
        event.preventDefault();
        setOpen(false);
        return;
      }
      if (blocked() || editable(event.target)) return;
      if ((event.key === '/' && !event.ctrlKey && !event.metaKey && !event.altKey) || modK) {
        event.preventDefault();
        setOpen(true);
      }
    };
    const onOpen = () => {
      if (!blocked()) setOpen(true);
    };
    window.addEventListener('keydown', onKey);
    window.addEventListener(QUICK_JUMP_OPEN_EVENT, onOpen);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener(QUICK_JUMP_OPEN_EVENT, onOpen);
    };
  }, [disabled, open]);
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

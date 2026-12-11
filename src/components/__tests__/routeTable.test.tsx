// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * The route table is the one spelling of every screen, and a wrong entry here is a blank page for a
 * breeder. This suite checks the three maps against each other for every route, then mounts three
 * representative entries: a plain admin screen, the module-switched helper page, and a screen behind
 * a module id with the real store behind it.
 *
 * A route whose renderer only calls `import()` cannot be entered by a unit test without pulling its
 * screen chunk; the descriptor metadata and the three mounts are the honest gain, and the loaders
 * that stay unreachable are written down in docs/agent/COVERAGE_DARK_LINES.md.
 */

import 'fake-indexeddb/auto';
import { Suspense } from 'react';
import { cleanup, fireEvent, render, renderHook, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ROUTES, ROUTE_LABELS, ROUTE_VIEWS } from '../routes';
import type { RouteRenderContext } from '../routes/types';
import { buildFullPredefinedSampleSnapshot } from '../../domain/sampleData';
import { useWorkspaceStore } from '../../hooks/useWorkspaceStore';
import { useDeviceCapability } from '../../storage/deviceCapabilityDetector';
import { createMemoryStorageAdapter } from '../../hooks/__tests__/support/memoryStorageAdapter';
import type { ActiveSpeciesData, WorkspaceStore } from '../../hooks/workspaceStore/storeFacades';
import type { WorkspaceSnapshot } from '../../domain/models';
import { activeDataFrom } from './activeSpeciesDataFixture';

afterEach(cleanup);

interface MountedWorkspace {
  store: WorkspaceStore;
  snapshot: WorkspaceSnapshot;
  activeSpeciesData: ActiveSpeciesData;
  context: RouteRenderContext;
  unmount: () => void;
}

/** Mounts the real store once so a route renders with the surface the shell hands it. */
async function mountWorkspace(): Promise<MountedWorkspace> {
  const view = renderHook(() =>
    useWorkspaceStore({
      storageAdapter: createMemoryStorageAdapter(buildFullPredefinedSampleSnapshot()),
    })
  );
  await waitFor(() => expect(view.result.current.isLoading).toBe(false), { timeout: 10_000 });
  const snapshot = view.result.current.snapshot;
  if (!snapshot) throw new Error('the workspace store did not expose a loaded snapshot');
  const deviceCapability = renderHook(() => useDeviceCapability()).result.current;
  const activeSpeciesData = activeDataFrom(snapshot);
  const navigate = vi.fn();
  const context: RouteRenderContext = {
    store: view.result.current,
    snapshot,
    activeSpeciesData,
    activeSpeciesName: activeSpeciesData.speciesProfile.name,
    deviceCapability,
    isPinned: false,
    calendarModuleEnabled: true,
    openHubDoor: undefined,
    openHealthReference: undefined,
    navigate,
    dismissedWithdrawalSpecies: [],
    onDismissWithdrawalSpecies: vi.fn(),
    requestedHerdWithdrawalNonce: 0,
    onConsumeWithdrawalFocus: vi.fn(),
    onRequestWithdrawalFocus: vi.fn(),
    importExportInitialSection: 'all',
    onConsumeImportExportSection: vi.fn(),
    returnRouteFromPrompts: 'admin',
    setReturnRouteFromPrompts: vi.fn(),
    openHelpDocs: vi.fn(),
  };
  return { store: view.result.current, snapshot, activeSpeciesData, context, unmount: view.unmount };
}

function renderRoute(route: keyof typeof ROUTES, context: RouteRenderContext) {
  return render(<Suspense fallback={<p>loading route</p>}>{ROUTE_VIEWS[route].render(context)}</Suspense>);
}

describe('the route table', () => {
  const routeIds = Object.keys(ROUTES) as Array<keyof typeof ROUTES>;

  it('spells every route the same way in all three maps', () => {
    expect(Object.keys(ROUTE_VIEWS)).toEqual(routeIds);
    expect(Object.keys(ROUTE_LABELS)).toEqual(routeIds);
    expect(routeIds).toHaveLength(27);
  });

  it.each(routeIds)('%s names itself and renders', (route) => {
    expect(ROUTES[route]).toBe(route);
    expect(ROUTE_VIEWS[route].id).toBe(route);
    expect(ROUTE_VIEWS[route].label.trim().length).toBeGreaterThan(0);
    expect(ROUTE_LABELS[route]).toBe(ROUTE_VIEWS[route].label);
    expect(typeof ROUTE_VIEWS[route].render).toBe('function');
  });

  it('keeps the route ids unique', () => {
    const ids = routeIds.map((route) => ROUTE_VIEWS[route].id);
    expect(new Set(ids).size).toBe(ids.length);
  });
});

describe('the route renders', () => {
  // A lazy screen chunk resolves through a dynamic import; under a loaded full-suite run that can
  // take longer than the default one-second wait, so every lazy mount gets the same wide budget.
  const lazyRouteWait = { timeout: 10_000 };

  it('mounts the module-switched helper page with its owner and its way back', async () => {
    const workspace = await mountWorkspace();
    const { container } = renderRoute('hider-helper', workspace.context);

    expect(
      await screen.findByRole('heading', { name: 'Hide Module Helper' }, lazyRouteWait)
    ).toBeTruthy();
    const owner = container.querySelector('[data-module-owner]');
    expect(owner?.getAttribute('data-module-owner')).toBe('hider-helper');

    fireEvent.click(screen.getByRole('link', { name: /admin/i }));
    expect(workspace.context.navigate).toHaveBeenCalledWith('admin');
    workspace.unmount();
  });

  it('mounts the suggestions backlog with the real session and returns to Admin', async () => {
    const workspace = await mountWorkspace();
    const { container } = renderRoute('suggestions', workspace.context);

    expect(
      await screen.findByRole('heading', { name: 'Suggestion Backlog & Idea Capture' }, lazyRouteWait)
    ).toBeTruthy();
    const owner = container.querySelector('[data-module-owner]');
    expect(owner?.getAttribute('data-module-owner')).toBe('suggestions');

    fireEvent.click(screen.getByRole('button', { name: /Back to Admin/ }));
    expect(workspace.context.navigate).toHaveBeenCalledWith('admin');
    workspace.unmount();
  });

  it('mounts the prompts directory and returns to Admin', async () => {
    const workspace = await mountWorkspace();
    renderRoute('prompts', workspace.context);

    expect(
      await screen.findByRole('heading', { name: 'Repository Prompts Directory' }, lazyRouteWait)
    ).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: /Back to Admin/ }));
    expect(workspace.context.navigate).toHaveBeenCalledWith('admin');
    workspace.unmount();
  });

  it('mounts the Calendar screen with the active species and its module owner', async () => {
    const workspace = await mountWorkspace();
    const { container } = renderRoute('calendar', workspace.context);

    expect(
      await screen.findByRole('heading', {
        name: `Calendar — ${workspace.activeSpeciesData.speciesProfile.name}`,
      }, lazyRouteWait)
    ).toBeTruthy();
    const owner = container.querySelector('[data-module-owner]');
    expect(owner?.getAttribute('data-module-owner')).toBe('calendar');
    workspace.unmount();
  });

  it('mounts the E-Legs screen with the active species and its module owner', async () => {
    const workspace = await mountWorkspace();
    const { container } = renderRoute('e-legs', workspace.context);

    expect(
      await screen.findByRole('heading', {
        name: `E-Legs — ${workspace.activeSpeciesData.speciesProfile.name}`,
      }, lazyRouteWait)
    ).toBeTruthy();
    const owner = container.querySelector('[data-module-owner]');
    expect(owner?.getAttribute('data-module-owner')).toBe('e-legs');
    workspace.unmount();
  });

  it('mounts the tasks screen with the active species and its module owner', async () => {
    const workspace = await mountWorkspace();
    const { container } = renderRoute('tasks', workspace.context);

    expect(
      await screen.findByRole('heading', {
        name: `Tasks — ${workspace.activeSpeciesData.speciesProfile.name}`,
      }, lazyRouteWait)
    ).toBeTruthy();
    const owner = container.querySelector('[data-module-owner]');
    expect(owner?.getAttribute('data-module-owner')).toBe('tasks');
    workspace.unmount();
  });
});

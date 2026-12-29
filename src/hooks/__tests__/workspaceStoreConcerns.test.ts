// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Keeps the address bar, the Back button and the phone's back handler in step
 * with the app's own route history, and checks the notice actions that dismiss the right banner.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Behaviour suite for `src/hooks/workspaceStore/workspaceStoreConcerns.ts`: the address-bar sync
 * effect, animal-detail history entries, popstate transitions, stepBack, native bridge skipping,
 * restricted history, and both store notice hooks.
 */

import { act, cleanup, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { IPlatformBridge } from '@engine/bridge/index';
import type {
  WorkspaceRouteHistoryDeps,
  WorkspaceStoreNoticesDeps,
} from '../workspaceStore/workspaceStoreConcerns';
import {
  useWorkspaceRouteHistory,
  useWorkspaceStoreNotices,
} from '../workspaceStore/workspaceStoreConcerns';
import * as saveFailureNotice from '../../app/saveFailureNoticeStore';
import * as storageProtection from '../../storage/storageProtection';

type BackEntry = { handler: () => boolean | void; priority: number };

function makeBridge(nativeBridge = false) {
  const backHandlers: BackEntry[] = [];
  const unregister = vi.fn();
  const bridge = {
    getCapabilities: () =>
      ({ hasNativeBridge: nativeBridge }) as unknown as ReturnType<
        IPlatformBridge['getCapabilities']
      >,
    registerBackHandler: vi.fn((handler: () => boolean | void, priority = 0) => {
      backHandlers.push({ handler, priority });
      return unregister;
    }),
  };
  return { bridge: bridge as unknown as IPlatformBridge, backHandlers, unregister };
}

function routeDeps(
  activeBridge: IPlatformBridge,
  over: Partial<WorkspaceRouteHistoryDeps> = {}
): WorkspaceRouteHistoryDeps {
  return {
    activeBridge,
    route: 'home',
    isLoading: false,
    selectedAnimalId: null,
    setSelectedAnimalId: vi.fn(),
    setRoute: vi.fn(),
    ...over,
  };
}

function noticeDeps(over: Partial<WorkspaceStoreNoticesDeps> = {}): WorkspaceStoreNoticesDeps {
  return {
    errorMessage: null,
    startupSchemaNotice: null,
    schemaNoticeDismissed: false,
    setStatusMessage: vi.fn(),
    setErrorMessage: vi.fn(),
    setImportConflictAlert: vi.fn(),
    setActiveSpeciesName: vi.fn(),
    setSelectedAnimalId: vi.fn(),
    setRequestedHerdConflictNonce: vi.fn(),
    setRoute: vi.fn(),
    selectSpeciesWorkspace: vi.fn(),
    setSchemaNoticeDismissed: vi.fn(),
    ...over,
  };
}

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  window.history.replaceState(null, '', '/');
  document.body.innerHTML = '';
});

describe('useWorkspaceRouteHistory — address bar and route stack', () => {
  it('writes the clean boot route to the address bar and keeps a deep-link query', () => {
    const { bridge } = makeBridge();
    const replaceState = vi.spyOn(window.history, 'replaceState');

    const view = renderHook(() => useWorkspaceRouteHistory(routeDeps(bridge, { route: 'herd' })));
    expect(replaceState).toHaveBeenCalledWith(
      { pedigreeRoute: 'herd' },
      '',
      '/herd/'
    );
    view.unmount();

    window.history.replaceState(null, '', '/?animalId=a1');
    replaceState.mockClear();
    const deps = routeDeps(bridge, { route: 'herd', isLoading: true });
    const queryView = renderHook(
      (props: WorkspaceRouteHistoryDeps) => useWorkspaceRouteHistory(props),
      { initialProps: deps }
    );
    expect(replaceState).not.toHaveBeenCalled();
    queryView.rerender({ ...deps, isLoading: false });
    expect(replaceState).toHaveBeenCalledWith(
      { pedigreeRoute: 'herd' },
      '',
      window.location.href
    );
  });

  it('keeps the current path for a screen with no published deep link and preserves existing history state', () => {
    const { bridge } = makeBridge();
    const replaceState = vi.spyOn(window.history, 'replaceState');
    window.history.replaceState({ existing: true }, '', '/');

    renderHook(() => useWorkspaceRouteHistory(routeDeps(bridge, { route: 'feed' })));
    expect(replaceState).toHaveBeenCalledWith(
      { existing: true, pedigreeRoute: 'feed' },
      '',
      '/'
    );
  });

  it('pushes route changes, resets the stack on home, and truncates after fifty entries', () => {
    const { bridge } = makeBridge();
    const replaceState = vi.spyOn(window.history, 'replaceState');
    const pushState = vi.spyOn(window.history, 'pushState');
    const deps = routeDeps(bridge, { route: 'herd' });
    const view = renderHook((props: WorkspaceRouteHistoryDeps) => useWorkspaceRouteHistory(props), {
      initialProps: deps,
    });
    expect(replaceState).toHaveBeenCalledTimes(1);

    view.rerender({ ...deps, route: 'breeding' });
    expect(pushState).toHaveBeenLastCalledWith(
      { pedigreeRoute: 'breeding' },
      '',
      '/breeding/'
    );

    view.rerender({ ...deps, route: 'breeding' });
    expect(pushState).toHaveBeenCalledTimes(1);

    for (let index = 0; index < 55; index += 1) {
      view.rerender({ ...deps, route: index % 2 === 0 ? 'herd' : 'breeding' });
    }
    expect(pushState.mock.calls.length).toBeGreaterThan(50);
    expect(replaceState.mock.calls.length).toBe(1);

    view.rerender({ ...deps, route: 'home' });
    expect(pushState).toHaveBeenLastCalledWith({ pedigreeRoute: 'home' }, '', '/');
    pushState.mockClear();
    view.rerender({ ...deps, route: 'home' });
    expect(pushState).not.toHaveBeenCalled();
  });

  it('skips a wrapped bridge and history restrictions without throwing', () => {
    const wrapped = makeBridge(true);
    const replaceState = vi.spyOn(window.history, 'replaceState');
    const pushState = vi.spyOn(window.history, 'pushState');
    const deps = routeDeps(wrapped.bridge, { route: 'herd' });
    const view = renderHook((props: WorkspaceRouteHistoryDeps) => useWorkspaceRouteHistory(props), {
      initialProps: deps,
    });
    view.rerender({ ...deps, route: 'breeding' });
    expect(replaceState).not.toHaveBeenCalled();
    expect(pushState).not.toHaveBeenCalled();

    const plain = makeBridge(false);
    replaceState.mockImplementation(() => {
      throw new Error('history blocked');
    });
    pushState.mockImplementation(() => {
      throw new Error('history blocked');
    });
    const blocked = routeDeps(plain.bridge, { route: 'herd' });
    const second = renderHook(
      (props: WorkspaceRouteHistoryDeps) => useWorkspaceRouteHistory(props),
      { initialProps: blocked }
    );
    expect(() => second.rerender({ ...blocked, route: 'breeding' })).not.toThrow();
    expect(() => second.rerender({ ...blocked, route: 'home' })).not.toThrow();
  });

  it('steps back through pushed routes and stops at home', () => {
    const { bridge } = makeBridge();
    const replaceState = vi.spyOn(window.history, 'replaceState');
    const deps = routeDeps(bridge, { route: 'home' });
    const view = renderHook((props: WorkspaceRouteHistoryDeps) => useWorkspaceRouteHistory(props), {
      initialProps: deps,
    });

    expect(view.result.current.stepBack()).toBe(false);

    view.rerender({ ...deps, route: 'herd' });
    view.rerender({ ...deps, route: 'breeding' });
    replaceState.mockClear();

    expect(view.result.current.stepBack()).toBe(true);
    expect(deps.setRoute).toHaveBeenLastCalledWith('herd');
    expect(replaceState).toHaveBeenLastCalledWith({ pedigreeRoute: 'herd' }, '', '/herd/');

    expect(view.result.current.stepBack()).toBe(true);
    expect(deps.setRoute).toHaveBeenLastCalledWith('home');
    expect(replaceState).toHaveBeenLastCalledWith({ pedigreeRoute: 'home' }, '', '/');

    expect(view.result.current.stepBack()).toBe(true);
    expect(deps.setRoute).toHaveBeenLastCalledWith('home');
  });

  it('steps back to home when the stack has only the current route and tolerates blocked replaceState', () => {
    const { bridge } = makeBridge();
    const replaceState = vi.spyOn(window.history, 'replaceState');
    const deps = routeDeps(bridge, { route: 'herd' });
    const view = renderHook((props: WorkspaceRouteHistoryDeps) => useWorkspaceRouteHistory(props), {
      initialProps: deps,
    });
    replaceState.mockImplementation(() => {
      throw new Error('blocked');
    });
    expect(view.result.current.stepBack()).toBe(true);
    expect(deps.setRoute).toHaveBeenLastCalledWith('home');
  });

  it('registers the priority-0 back handler and unwinds it on unmount', () => {
    const { bridge, backHandlers, unregister } = makeBridge();
    const { unmount } = renderHook(() => useWorkspaceRouteHistory(routeDeps(bridge)));
    expect(backHandlers).toHaveLength(1);
    expect(backHandlers[0].priority).toBe(0);
    expect(backHandlers[0].handler()).toBe(false);
    unmount();
    expect(unregister).toHaveBeenCalled();
  });
});

describe('useWorkspaceRouteHistory — animal detail history and popstate', () => {
  it('pushes one detail entry, replaces it when switching animals, and steps back on close', () => {
    const { bridge } = makeBridge();
    const pushState = vi.spyOn(window.history, 'pushState');
    const replaceState = vi.spyOn(window.history, 'replaceState');
    const back = vi.spyOn(window.history, 'back').mockImplementation(() => {});
    const deps = routeDeps(bridge, { route: 'herd', selectedAnimalId: 'animal-1' });
    const view = renderHook((props: WorkspaceRouteHistoryDeps) => useWorkspaceRouteHistory(props), {
      initialProps: deps,
    });

    expect(pushState).toHaveBeenCalledTimes(1);
    expect(pushState).toHaveBeenCalledWith(
      { pedigreeRoute: 'herd', pedigreeAnimalDetail: 'animal-1' },
      '',
      '/herd/'
    );
    view.rerender({ ...deps, selectedAnimalId: 'animal-1' });
    expect(pushState).toHaveBeenCalledTimes(1);

    view.rerender({ ...deps, selectedAnimalId: 'animal-2' });
    expect(replaceState).toHaveBeenLastCalledWith(
      { pedigreeRoute: 'herd', pedigreeAnimalDetail: 'animal-2' },
      '',
      '/herd/'
    );

    view.rerender({ ...deps, selectedAnimalId: null });
    expect(back).toHaveBeenCalledTimes(1);
    expect(deps.setSelectedAnimalId).not.toHaveBeenCalled();

    view.rerender({ ...deps, selectedAnimalId: 'animal-3', route: 'breeding' });
    view.rerender({ ...deps, selectedAnimalId: null, route: 'breeding' });
    expect(back).toHaveBeenCalledTimes(1);
  });

  it('registers a priority-5 back handler for an animal detail and clears the animal', () => {
    const { bridge, backHandlers } = makeBridge();
    const deps = routeDeps(bridge, { route: 'herd', selectedAnimalId: 'animal-1' });
    renderHook(() => useWorkspaceRouteHistory(deps));
    const detail = backHandlers.find((entry) => entry.priority === 5);
    expect(detail).toBeDefined();
    expect(detail?.handler()).toBe(true);
    expect(deps.setSelectedAnimalId).toHaveBeenCalledWith(null);
  });

  it('handles popstate back to the already-active route, modal entries, hash moves and loading', () => {
    const { bridge } = makeBridge();
    const deps = routeDeps(bridge, { route: 'herd' });
    const view = renderHook((props: WorkspaceRouteHistoryDeps) => useWorkspaceRouteHistory(props), {
      initialProps: deps,
    });
    view.rerender({ ...deps, route: 'breeding' });

    act(() => {
      window.dispatchEvent(
        new PopStateEvent('popstate', { state: { pedigreeRoute: 'breeding' } })
      );
    });
    expect(deps.setRoute).not.toHaveBeenCalled();

    act(() => {
      window.dispatchEvent(new PopStateEvent('popstate', { state: { pedigreeModal: true } }));
    });
    expect(deps.setRoute).not.toHaveBeenCalled();

    window.history.replaceState(null, '', '/herd/#animals');
    act(() => {
      window.dispatchEvent(new PopStateEvent('popstate', { state: null }));
    });
    expect(deps.setRoute).not.toHaveBeenCalled();

    const loadingDeps = routeDeps(bridge, { route: 'herd', isLoading: true });
    const loading = renderHook(
      (props: WorkspaceRouteHistoryDeps) => useWorkspaceRouteHistory(props),
      { initialProps: loadingDeps }
    );
    loading.rerender({ ...loadingDeps, isLoading: false });
    loading.rerender({ ...loadingDeps, isLoading: true });
    act(() => {
      window.dispatchEvent(
        new PopStateEvent('popstate', { state: { pedigreeRoute: 'breeding' } })
      );
    });
    expect(loadingDeps.setRoute).not.toHaveBeenCalled();
  });

  it('pops routes on popstate, falls back to home on an empty state, and skips a detail return', () => {
    const { bridge } = makeBridge();
    const deps = routeDeps(bridge, { route: 'home' });
    const view = renderHook((props: WorkspaceRouteHistoryDeps) => useWorkspaceRouteHistory(props), {
      initialProps: deps,
    });
    view.rerender({ ...deps, route: 'herd' });
    view.rerender({ ...deps, route: 'breeding' });

    act(() => {
      window.dispatchEvent(
        new PopStateEvent('popstate', { state: { pedigreeRoute: 'herd' } })
      );
    });
    expect(deps.setRoute).toHaveBeenLastCalledWith('herd');

    act(() => {
      window.dispatchEvent(new PopStateEvent('popstate', { state: null }));
    });
    expect(deps.setRoute).toHaveBeenLastCalledWith('home');

    act(() => {
      window.dispatchEvent(
        new PopStateEvent('popstate', {
          state: { pedigreeRoute: 'herd', pedigreeAnimalDetail: 'animal-9' },
        })
      );
    });
    expect(deps.setSelectedAnimalId).toHaveBeenLastCalledWith('animal-9');
    expect(deps.setRoute).toHaveBeenLastCalledWith('herd');

    act(() => {
      window.dispatchEvent(
        new PopStateEvent('popstate', { state: { pedigreeRoute: 'herd' } })
      );
    });
    expect(deps.setSelectedAnimalId).toHaveBeenLastCalledWith(null);
  });

  it('pops out of a detail on Back and returns to a forward animal detail', () => {
    const { bridge } = makeBridge();
    const deps = routeDeps(bridge, { route: 'herd', selectedAnimalId: 'animal-1' });
    const view = renderHook((props: WorkspaceRouteHistoryDeps) => useWorkspaceRouteHistory(props), {
      initialProps: deps,
    });

    act(() => {
      window.dispatchEvent(
        new PopStateEvent('popstate', { state: { pedigreeRoute: 'herd' } })
      );
    });
    expect(deps.setSelectedAnimalId).toHaveBeenLastCalledWith(null);
    view.rerender({ ...deps, selectedAnimalId: null });

    act(() => {
      window.dispatchEvent(
        new PopStateEvent('popstate', {
          state: { pedigreeRoute: 'herd', pedigreeAnimalDetail: 'animal-4' },
        })
      );
    });
    expect(deps.setSelectedAnimalId).toHaveBeenLastCalledWith('animal-4');
  });

  it('handles Back from an animal detail when the route stack is not on herd', () => {
    const { bridge } = makeBridge();
    const deps = routeDeps(bridge, { route: 'breeding' });
    const view = renderHook((props: WorkspaceRouteHistoryDeps) => useWorkspaceRouteHistory(props), {
      initialProps: deps,
    });
    view.rerender({ ...deps, route: 'home' });
    view.rerender({ ...deps, route: 'breeding' });

    act(() => {
      window.dispatchEvent(
        new PopStateEvent('popstate', {
          state: { pedigreeRoute: 'herd', pedigreeAnimalDetail: 'animal-7' },
        })
      );
    });
    expect(deps.setSelectedAnimalId).toHaveBeenLastCalledWith('animal-7');
    expect(deps.setRoute).toHaveBeenLastCalledWith('herd');

    view.rerender({ ...deps, route: 'herd', selectedAnimalId: 'animal-7' });
    act(() => {
      window.dispatchEvent(
        new PopStateEvent('popstate', { state: { pedigreeRoute: 'herd' } })
      );
    });
    expect(deps.setSelectedAnimalId).toHaveBeenLastCalledWith(null);
    expect(deps.setRoute).toHaveBeenLastCalledWith('herd');
  });

  it('ignores detail history effects on a native bridge and ignores restricted history', () => {
    const native = makeBridge(true);
    const pushState = vi.spyOn(window.history, 'pushState');
    renderHook(() =>
      useWorkspaceRouteHistory(
        routeDeps(native.bridge, { route: 'herd', selectedAnimalId: 'animal-1' })
      )
    );
    expect(pushState).not.toHaveBeenCalled();

    const plain = makeBridge(false);
    pushState.mockImplementation(() => {
      throw new Error('blocked');
    });
    renderHook(() =>
      useWorkspaceRouteHistory(
        routeDeps(plain.bridge, { route: 'herd', selectedAnimalId: 'animal-1' })
      )
    );
  });
});

describe('useWorkspaceStoreNotices', () => {
  it('resolves the banner precedence and clears the visible error only', () => {
    const deps = noticeDeps({ errorMessage: 'Save failed', startupSchemaNotice: 'Newer DB' });
    const dismiss = vi.spyOn(storageProtection, 'dismissStorageFullBanner');
    const clearNotice = vi.spyOn(saveFailureNotice, 'clearSaveFailureNotice');
    const { result } = renderHook(() => useWorkspaceStoreNotices(deps));
    expect(result.current.bannerMessage).toBe('Save failed');

    act(() => {
      result.current.clearErrorMessage();
    });
    expect(deps.setErrorMessage).toHaveBeenCalledWith(null);
    expect(deps.setSchemaNoticeDismissed).not.toHaveBeenCalled();
    expect(dismiss).toHaveBeenCalled();
    expect(clearNotice).toHaveBeenCalled();
  });

  it('shows and dismisses the newer-database notice when no error is visible', () => {
    const deps = noticeDeps({
      startupSchemaNotice: 'This workspace was written by a newer build.',
      schemaNoticeDismissed: false,
    });
    const { result } = renderHook(() => useWorkspaceStoreNotices(deps));
    expect(result.current.bannerMessage).toBe('This workspace was written by a newer build.');
    expect(result.current.bannerMessage).not.toBeNull();

    act(() => {
      result.current.storeNoticeActions.clearErrorMessage();
    });
    expect(deps.setSchemaNoticeDismissed).toHaveBeenCalledWith(true);
    expect(deps.setErrorMessage).not.toHaveBeenCalled();

    const dismissed = noticeDeps({
      startupSchemaNotice: 'Newer notice',
      schemaNoticeDismissed: true,
    });
    const second = renderHook(() => useWorkspaceStoreNotices(dismissed));
    expect(second.result.current.bannerMessage).toBeNull();
  });

  it('offers the status, import-alert and conflict-locate actions', () => {
    const deps = noticeDeps();
    const { result } = renderHook(() => useWorkspaceStoreNotices(deps));

    act(() => {
      result.current.storeNoticeActions.clearStatusMessage();
      result.current.storeNoticeActions.dismissImportConflictAlert();
    });
    expect(deps.setStatusMessage).toHaveBeenCalledWith(null);
    expect(deps.setImportConflictAlert).toHaveBeenCalledWith(null);

    act(() => {
      result.current.locateConflictsInHerd('Rabbit');
    });
    expect(deps.selectSpeciesWorkspace).toHaveBeenCalledWith('Rabbit', 'herd');
    expect(deps.setActiveSpeciesName).not.toHaveBeenCalled();
    expect(deps.setSelectedAnimalId).not.toHaveBeenCalled();
    expect(deps.setRoute).not.toHaveBeenCalled();
    const nonceUpdater = vi.mocked(deps.setRequestedHerdConflictNonce).mock.calls[0]?.[0];
    expect(typeof nonceUpdater).toBe('function');
    if (typeof nonceUpdater === 'function') expect(nonceUpdater(3)).toBe(4);

    act(() => {
      result.current.locateConflictsInHerd();
    });
    expect(deps.setSelectedAnimalId).toHaveBeenCalledWith(null);
    expect(deps.setRoute).toHaveBeenCalledWith('herd');
  });

  it('sets the active species and navigates when no workspace switcher is provided', () => {
    const deps = noticeDeps({ selectSpeciesWorkspace: undefined });
    const { result } = renderHook(() => useWorkspaceStoreNotices(deps));
    act(() => {
      result.current.locateConflictsInHerd('Goat');
    });
    expect(deps.setActiveSpeciesName).toHaveBeenCalledWith('Goat');
    expect(deps.setSelectedAnimalId).toHaveBeenCalledWith(null);
    expect(deps.setRoute).toHaveBeenCalledWith('herd');
    expect(deps.setRequestedHerdConflictNonce).toHaveBeenCalled();
  });
});

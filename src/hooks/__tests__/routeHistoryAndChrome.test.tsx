// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Browser history and screen chrome for the shell: the Back button and phone
 * Back step through the screens a keeper visited, the animal detail opens its own history entry,
 * the page title and head tags follow the route, and "today" stays current.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Behavioral tests for the route-history concern (`useWorkspaceRouteHistory`), the store notice
 * concern (`useWorkspaceStoreNotices`), `useRouteChrome`, and the shared today-date hooks.
 */

import { act, cleanup, render, renderHook } from '@testing-library/react';
import { useState, type Dispatch, type SetStateAction } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { IPlatformBridge } from '@engine/bridge/index';
import {
  useWorkspaceRouteHistory,
  useWorkspaceStoreNotices,
} from '../workspaceStore/workspaceStoreConcerns';
import type { WorkspaceRoute } from '../workspaceStore/workspaceRoutes';
import { routeDocumentTitle, useRouteChrome } from '../useRouteChrome';
import { useDefaultDateIso, useTodayDateIso } from '../useTodayDateIso';
import { todayDateIso } from '../../domain/models';

interface BackHandler {
  fn: () => boolean;
  priority: number;
}

function makeBridge(hasNativeBridge = false) {
  const handlers: BackHandler[] = [];
  const unregister = vi.fn();
  const bridge = {
    getCapabilities: () => ({ hasNativeBridge }),
    registerBackHandler: (fn: () => boolean, priority = 0) => {
      handlers.push({ fn, priority });
      return unregister;
    },
  } as unknown as IPlatformBridge;
  return { bridge, handlers, unregister };
}

interface RouteHarness {
  route: WorkspaceRoute;
  selectedAnimalId: string | null;
  setRoute: (route: WorkspaceRoute) => void;
  setSelectedAnimalId: (id: string | null) => void;
  stepBack: () => boolean;
}

function renderRouteHistory(initial: {
  route?: WorkspaceRoute;
  selectedAnimalId?: string | null;
  bridge?: IPlatformBridge;
  isLoading?: boolean;
}) {
  const state: RouteHarness = {
    route: initial.route ?? 'herd',
    selectedAnimalId: initial.selectedAnimalId ?? null,
    setRoute: () => {},
    setSelectedAnimalId: () => {},
    stepBack: () => false,
  };
  function Harness() {
    const [route, setRoute] = useState<WorkspaceRoute>(initial.route ?? 'herd');
    const [selectedAnimalId, setSelectedAnimalId] = useState<string | null>(
      initial.selectedAnimalId ?? null
    );
    const { stepBack } = useWorkspaceRouteHistory({
      activeBridge: initial.bridge ?? makeBridge().bridge,
      route,
      isLoading: initial.isLoading ?? false,
      selectedAnimalId,
      setSelectedAnimalId,
      setRoute,
    });
    state.route = route;
    state.selectedAnimalId = selectedAnimalId;
    state.setRoute = setRoute;
    state.setSelectedAnimalId = setSelectedAnimalId;
    state.stepBack = stepBack;
    return <div data-testid="route">{`${route}|${selectedAnimalId ?? ''}`}</div>;
  }
  const view = render(<Harness />);
  return { view, state };
}

afterEach(() => {
  cleanup();
  window.history.replaceState(null, '', '/');
  vi.unstubAllGlobals();
});

describe('useWorkspaceRouteHistory', () => {
  it('records the first route in history and steps back through screens to home', () => {
    const { bridge, handlers } = makeBridge();
    const { state } = renderRouteHistory({ route: 'herd', bridge });
    expect(window.history.state).toMatchObject({ pedigreeRoute: 'herd' });

    act(() => state.setRoute('breeding'));
    act(() => state.setRoute('tasks'));
    expect(window.history.state).toMatchObject({ pedigreeRoute: 'tasks' });

    act(() => {
      expect(state.stepBack()).toBe(true);
    });
    expect(state.route).toBe('breeding');
    expect(window.history.state).toMatchObject({ pedigreeRoute: 'breeding' });

    act(() => {
      expect(state.stepBack()).toBe(true);
    });
    expect(state.route).toBe('herd');

    act(() => {
      expect(state.stepBack()).toBe(true);
    });
    expect(state.route).toBe('home');

    act(() => {
      expect(state.stepBack()).toBe(false);
    });
    expect(state.route).toBe('home');
    expect(handlers.some((entry) => entry.priority === 0)).toBe(true);
  });

  it('resets the stack to home when the keeper returns home', () => {
    const { bridge } = makeBridge();
    const { state } = renderRouteHistory({ route: 'herd', bridge });
    act(() => state.setRoute('breeding'));
    act(() => state.setRoute('home'));
    expect(window.history.state).toMatchObject({ pedigreeRoute: 'home' });
    act(() => state.setRoute('herd'));
    act(() => {
      state.stepBack();
    });
    expect(state.route).toBe('home');
  });

  it('steps one route back on a popstate event and ignores a modal or the same route', () => {
    const { bridge } = makeBridge();
    const { state } = renderRouteHistory({ route: 'herd', bridge });
    act(() => state.setRoute('breeding'));
    act(() => state.setRoute('tasks'));

    act(() => {
      window.dispatchEvent(
        new PopStateEvent('popstate', { state: { pedigreeRoute: 'breeding' } })
      );
    });
    expect(state.route).toBe('breeding');

    act(() => {
      window.dispatchEvent(new PopStateEvent('popstate', { state: { pedigreeModal: true } }));
    });
    expect(state.route).toBe('breeding');

    act(() => {
      window.dispatchEvent(
        new PopStateEvent('popstate', { state: { pedigreeRoute: 'breeding' } })
      );
    });
    expect(state.route).toBe('breeding');
  });

  it('keeps the address bar for a screen without a published address', () => {
    const { bridge } = makeBridge();
    window.history.replaceState(null, '', '/?route=admin');
    const { state } = renderRouteHistory({ route: 'herd', bridge });
    act(() => state.setRoute('admin'));
    expect(window.location.pathname + window.location.search).toBe('/?route=admin');
  });

  it('opens an animal detail entry, replaces it when switching animals, and closes it with phone back', () => {
    const { bridge, handlers } = makeBridge();
    const { state } = renderRouteHistory({ route: 'herd', bridge });
    expect(window.history.state).toMatchObject({ pedigreeRoute: 'herd' });

    act(() => state.setSelectedAnimalId('animal-1'));
    expect(window.history.state).toMatchObject({
      pedigreeRoute: 'herd',
      pedigreeAnimalDetail: 'animal-1',
    });

    act(() => state.setSelectedAnimalId('animal-2'));
    expect(window.history.state).toMatchObject({ pedigreeAnimalDetail: 'animal-2' });

    const detailHandler = handlers.find((entry) => entry.priority === 5);
    expect(detailHandler).toBeTruthy();
    act(() => {
      expect(detailHandler!.fn()).toBe(true);
    });
    expect(state.selectedAnimalId).toBeNull();
  });

  it('restores an animal detail on forward history and handles detail back steps', () => {
    const { bridge } = makeBridge();
    const { state } = renderRouteHistory({ route: 'herd', selectedAnimalId: 'animal-1', bridge });

    act(() => {
      window.dispatchEvent(
        new PopStateEvent('popstate', {
          state: { pedigreeRoute: 'herd', pedigreeAnimalDetail: 'animal-2' },
        })
      );
    });
    expect(state.selectedAnimalId).toBe('animal-2');

    act(() => {
      window.dispatchEvent(new PopStateEvent('popstate', { state: { pedigreeRoute: 'herd' } }));
    });
    expect(state.selectedAnimalId).toBeNull();
  });

  it('does not write browser history in a wrapped native shell but still registers Back', () => {
    const { bridge, handlers } = makeBridge(true);
    const before = window.history.length;
    const { state } = renderRouteHistory({ route: 'herd', bridge });
    act(() => state.setRoute('breeding'));
    expect(window.history.length).toBe(before);
    expect(handlers.some((entry) => entry.priority === 0)).toBe(true);
  });
});

function makeNoticeDeps() {
  const calls = {
    status: [] as Array<string | null>,
    error: [] as Array<string | null>,
    conflict: [] as unknown[],
    species: [] as string[],
    animal: [] as Array<string | null>,
    nonce: [] as number[],
    route: [] as WorkspaceRoute[],
    dismissed: [] as boolean[],
    workspace: [] as Array<[string, WorkspaceRoute | undefined]>,
  };
  const deps = {
    errorMessage: 'Write failed' as string | null,
    startupSchemaNotice: 'Newer database',
    schemaNoticeDismissed: false,
    setStatusMessage: ((value: SetStateAction<string | null>) =>
      calls.status.push(typeof value === 'function' ? value(null) : value)) as Dispatch<
      SetStateAction<string | null>
    >,
    setErrorMessage: ((value: SetStateAction<string | null>) =>
      calls.error.push(typeof value === 'function' ? value(null) : value)) as Dispatch<
      SetStateAction<string | null>
    >,
    setImportConflictAlert: ((value: SetStateAction<{ message: string; speciesNames: string[]; conflictedCount: number } | null>) =>
      calls.conflict.push(typeof value === 'function' ? value(null) : value)) as Dispatch<
      SetStateAction<{ message: string; speciesNames: string[]; conflictedCount: number } | null>
    >,
    setActiveSpeciesName: ((value: SetStateAction<string>) =>
      calls.species.push(typeof value === 'function' ? value('') : value)) as Dispatch<
      SetStateAction<string>
    >,
    setSelectedAnimalId: ((value: SetStateAction<string | null>) =>
      calls.animal.push(typeof value === 'function' ? value(null) : value)) as Dispatch<
      SetStateAction<string | null>
    >,
    setRequestedHerdConflictNonce: ((value: SetStateAction<number>) =>
      calls.nonce.push(typeof value === 'function' ? value(0) : value)) as Dispatch<
      SetStateAction<number>
    >,
    setRoute: ((value: SetStateAction<WorkspaceRoute>) =>
      calls.route.push(typeof value === 'function' ? value('home') : value)) as Dispatch<
      SetStateAction<WorkspaceRoute>
    >,
    selectSpeciesWorkspace: (speciesName: string, targetRoute?: WorkspaceRoute) =>
      calls.workspace.push([speciesName, targetRoute]),
    setSchemaNoticeDismissed: ((value: SetStateAction<boolean>) =>
      calls.dismissed.push(typeof value === 'function' ? value(false) : value)) as Dispatch<
      SetStateAction<boolean>
    >,
  };
  return { deps, calls };
}

describe('useWorkspaceStoreNotices', () => {
  it('prefers a live error over the schema notice and hides the notice once dismissed', () => {
    const { deps } = makeNoticeDeps();
    const { result, rerender } = renderHook((props: typeof deps) => useWorkspaceStoreNotices(props), {
      initialProps: deps,
    });
    expect(result.current.bannerMessage).toBe('Write failed');

    rerender({ ...deps, errorMessage: null });
    expect(result.current.bannerMessage).toBe('Newer database');

    rerender({ ...deps, errorMessage: null, schemaNoticeDismissed: true });
    expect(result.current.bannerMessage).toBeNull();
  });

  it('clears the banner, status and conflict alert through the notice actions', () => {
    const { deps, calls } = makeNoticeDeps();
    const { result } = renderHook(() => useWorkspaceStoreNotices(deps));

    act(() => {
      result.current.clearErrorMessage();
      result.current.storeNoticeActions.clearStatusMessage();
      result.current.storeNoticeActions.dismissImportConflictAlert();
    });

    expect(calls.error).toEqual([null]);
    expect(calls.status).toEqual([null]);
    expect(calls.conflict).toEqual([null]);
    expect(calls.dismissed).toEqual([]);
  });

  it('locates conflicts in the herd with or without a species switch', () => {
    const { deps, calls } = makeNoticeDeps();
    const { result } = renderHook(() => useWorkspaceStoreNotices(deps));

    act(() => {
      result.current.locateConflictsInHerd('Rabbit');
      result.current.locateConflictsInHerd();
    });

    expect(calls.workspace).toEqual([['Rabbit', 'herd']]);
    expect(calls.nonce).toEqual([1, 1]);
    expect(calls.animal).toEqual([null]);
    expect(calls.route).toEqual(['herd']);
  });
});

describe('useRouteChrome', () => {
  it('sets the title, rewrites the head tags and keeps a non-URL canonical silent', () => {
    document.head.innerHTML = `
      <link rel="canonical" href="https://app.test/Pedigree/herd/" />
      <meta name="description" content="old" />
      <meta property="og:url" content="old" />
      <meta property="og:title" content="old" />
      <meta name="twitter:title" content="old" />
    `;
    const scrollTo = vi.fn();
    vi.stubGlobal('scrollTo', scrollTo);
    const raf = vi.fn(() => 1);
    vi.stubGlobal('requestAnimationFrame', raf);
    vi.stubGlobal('cancelAnimationFrame', vi.fn());

    const { rerender } = renderHook(({ route }: { route: WorkspaceRoute }) => useRouteChrome(route), {
      initialProps: { route: 'herd' },
    });
    expect(document.title).toBe(routeDocumentTitle('herd'));
    expect(document.querySelector('meta[property="og:url"]')?.getAttribute('content')).toContain(
      'https://app.test'
    );
    expect(window.history.scrollRestoration).toBe('manual');

    rerender({ route: 'tasks' });
    expect(document.title).toBe(routeDocumentTitle('tasks'));
    expect(scrollTo).toHaveBeenCalledWith({ top: 0, left: 0, behavior: 'auto' });
    expect(raf).toHaveBeenCalled();
  });

  it('focuses the route heading after navigation and creates no canonical when the head has none', () => {
    document.head.innerHTML = '';
    document.body.innerHTML = '<main><h1>Tasks</h1></main>';
    const scrollTo = vi.fn();
    vi.stubGlobal('scrollTo', scrollTo);
    vi.stubGlobal('requestAnimationFrame', (cb: FrameRequestCallback) => {
      cb(0);
      return 1;
    });
    vi.stubGlobal('cancelAnimationFrame', vi.fn());

    const { rerender } = renderHook(({ route }: { route: WorkspaceRoute }) => useRouteChrome(route), {
      initialProps: { route: 'herd' },
    });
    rerender({ route: 'tasks' });

    const heading = document.querySelector('h1') as HTMLElement;
    expect(heading.getAttribute('tabindex')).toBe('-1');
    expect(document.activeElement).toBe(heading);
    expect(document.querySelector('link[rel="canonical"]')).toBeNull();
  });
});

describe('today-date hooks', () => {
  it('returns today and keeps a default date until the keeper edits or resets it', () => {
    const today = renderHook(() => useTodayDateIso());
    expect(today.result.current).toBe(todayDateIso());
    act(() => {
      document.dispatchEvent(new Event('visibilitychange'));
    });
    expect(today.result.current).toBe(todayDateIso());

    const draft = renderHook(() => useDefaultDateIso('2026-01-01'));
    expect(draft.result.current[0]).toBe('2026-01-01');
    act(() => draft.result.current[1]('2026-02-02'));
    expect(draft.result.current[0]).toBe('2026-02-02');
    act(() => draft.result.current[1]((prev) => `${prev}+`));
    expect(draft.result.current[0]).toBe('2026-02-02+');
    act(() => draft.result.current[2]());
    expect(draft.result.current[0]).toBe('2026-01-01');
  });
});

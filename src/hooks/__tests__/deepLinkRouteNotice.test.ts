// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * A rejected `?route=` used to be silent. These pin the three answers: switched off, not linkable on
 * its own, and not a screen at all (no notice). They also pin the other side: a link the app does
 * open must not be told it "cannot be opened", which was the banner every `?route=herd` load showed
 * over the Herd screen it had just rendered, and a pasted `/admin/` path must say why it landed on
 * Home instead of moving there silently.
 */
import { renderHook, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { makeEmptySnapshot } from '../../domain/__tests__/testFixtures';
import type { StorageAdapter } from '../../storage/storageAdapter';
import {
  explainUnavailableRouteHint,
  routeHintFromPathname,
} from '../workspaceStore/deepLinkRouteNotice';
import { useStartupHydration } from '../workspaceStore/useStartupHydration';
import { setSandboxModuleOverride } from '../../app/moduleHiderIds';

describe('explainUnavailableRouteHint', () => {
  it('says a link needs a screen this app does not include and opens on home instead', () => {
    const notice = explainUnavailableRouteHint('herd', () => false);
    expect(notice).toBe(
      'That link needs a screen this app does not include. It opens on the home screen instead.'
    );
  });

  it('explains a screen that cannot be opened from a link alone', () => {
    const notice = explainUnavailableRouteHint('crm', () => true);
    expect(notice).toContain('Client CRM');
    expect(notice).toContain('cannot be opened from a link alone');
  });

  it('stays quiet for a name that is not a screen, an empty hint, or no hint', () => {
    expect(explainUnavailableRouteHint('not-a-screen', () => true)).toBeNull();
    expect(explainUnavailableRouteHint('   ', () => true)).toBeNull();
    expect(explainUnavailableRouteHint(null, () => true)).toBeNull();
    expect(explainUnavailableRouteHint(undefined, () => true)).toBeNull();
  });

  it('trims the hint the way the allowlist does', () => {
    expect(explainUnavailableRouteHint('  herd  ', () => false)).toBe(
      'That link needs a screen this app does not include. It opens on the home screen instead.'
    );
  });
});

describe('routeHintFromPathname', () => {
  it('names a real screen that has no published page of its own', () => {
    expect(routeHintFromPathname('/admin/', '/')).toBe('admin');
    expect(routeHintFromPathname('/judge', '/')).toBe('judge');
  });

  it('names the Hide Module Helper for its hide-module path alias', () => {
    expect(routeHintFromPathname('/hide-module/', '/')).toBe('hider-helper');
  });

  it('stays quiet for the landing page, a foreign segment and a nested path', () => {
    expect(routeHintFromPathname('/', '/')).toBeNull();
    expect(routeHintFromPathname('/not-a-screen/', '/')).toBeNull();
    expect(routeHintFromPathname('/herd/animal-1', '/')).toBeNull();
    expect(routeHintFromPathname('/outside/', '/A3-5/')).toBeNull();
  });
});

/** Mounts the real hydration hook against an in-memory adapter and a given address. */
function mountBootAt(url: string, setupCompleted = false) {
  window.history.replaceState({}, '', url);
  const snapshot = makeEmptySnapshot();
  if (setupCompleted) {
    snapshot.settings = { ...snapshot.settings, setupCompletedAt: '2026-01-01T00:00:00.000Z' };
  }
  const adapter = {
    engineName: 'sqlite-wasm',
    initialize: vi.fn(async () => snapshot),
    replaceSnapshot: vi.fn(async () => {}),
  } as unknown as StorageAdapter;
  const setStatusMessage = vi.fn();
  const setRoute = vi.fn();
  const deps = {
    adapterRef: { current: adapter },
    snapshotRef: { current: null as typeof snapshot | null },
    setSnapshot: vi.fn(),
    setIsLoading: vi.fn(),
    setWipedRecoveryContext: vi.fn(),
    setErrorMessage: vi.fn(),
    setStartupSchemaNotice: vi.fn(),
    setStatusMessage,
    setPedigreeGenerations: vi.fn(),
    setActiveSpeciesName: vi.fn(),
    setSelectedAnimalId: vi.fn(),
    setHighlightedCageId: vi.fn(),
    setHighlightedTaskId: vi.fn(),
    setRoute,
    setStorageStatus: vi.fn(),
    setSyncConflicts: vi.fn(),
    syncConflictsRef: { current: [] },
    refreshVaultAndColdStore: vi.fn(async () => {}),
    ensureMaxRevIndexInitialized: vi.fn(async () => {}),
    enqueueStoreMutation: vi.fn(async (task: () => Promise<unknown>) => task()),
  } as unknown as Parameters<typeof useStartupHydration>[0];
  renderHook(() => useStartupHydration(deps));
  return { setStatusMessage, setRoute };
}

afterEach(() => {
  window.history.replaceState({}, '', '/');
});

describe('the startup notice follows the screen that opened', () => {
  it('opens ?route=herd without a refused-link banner', async () => {
    const { setRoute, setStatusMessage } = mountBootAt('/?route=herd', true);

    await waitFor(() => expect(setRoute).toHaveBeenCalledWith('herd'));
    // The bug: Herd rendered and the banner said Herd could not be opened. An accepted address
    // answers the question, so there is nothing to explain.
    expect(setStatusMessage).not.toHaveBeenCalled();
  });

  it('opens `?route=shows` without a refused-link banner now that Shows has its own address', async () => {
    setSandboxModuleOverride('shows', 'active');
    try {
      const { setRoute, setStatusMessage } = mountBootAt('/?route=shows', true);

      await waitFor(() => expect(setRoute).toHaveBeenCalledWith('shows'));
      expect(setStatusMessage).not.toHaveBeenCalled();
    } finally {
      setSandboxModuleOverride('shows', null);
    }
  });

  it('explains a shipped screen that is not on the deep-link allowlist', async () => {
    setSandboxModuleOverride('crm', 'active');
    try {
      const { setStatusMessage } = mountBootAt('/?route=crm');

      await waitFor(() => expect(setStatusMessage).toHaveBeenCalled());
      expect(setStatusMessage.mock.calls[0][0]).toContain('Client CRM');
      expect(setStatusMessage.mock.calls[0][0]).toContain('cannot be opened from a link alone');
    } finally {
      setSandboxModuleOverride('crm', null);
    }
  });

  it('says a hidden module link needs a screen this app does not include', async () => {
    const { setStatusMessage } = mountBootAt('/?route=reports');

    await waitFor(() => expect(setStatusMessage).toHaveBeenCalled());
    expect(setStatusMessage.mock.calls[0][0]).toBe(
      'That link needs a screen this app does not include. It opens on the home screen instead.'
    );
  });

  it('says nothing on a bare landing load', async () => {
    const { setRoute, setStatusMessage } = mountBootAt('/');

    await waitFor(() => expect(setRoute).toHaveBeenCalledWith('home'));
    expect(setStatusMessage).not.toHaveBeenCalled();
  });

  it('explains a pasted /admin/ path instead of landing silently', async () => {
    const { setRoute, setStatusMessage } = mountBootAt('/admin/');

    await waitFor(() => expect(setStatusMessage).toHaveBeenCalled());
    // `admin` ships hidden (`MODULE_STATUS`), so the honest sentence is the not-included one, not
    // the link-only one that belongs to a module the build keeps.
    expect(setStatusMessage.mock.calls[0][0]).toBe(
      'That link needs a screen this app does not include. It opens on the home screen instead.'
    );
    expect(setRoute).toHaveBeenCalledWith('home');
  });

  it('stays quiet for a path segment that names no screen', async () => {
    const { setRoute, setStatusMessage } = mountBootAt('/not-a-screen/');

    await waitFor(() => expect(setRoute).toHaveBeenCalledWith('home'));
    expect(setStatusMessage).not.toHaveBeenCalled();
  });

  const hiddenNotice =
    'That link needs a screen this app does not include. It opens on the home screen instead.';

  it.each([
    ['/tasks/', 'tasks'],
    ['/bench/', 'bench'],
    ['/hide-module/', 'hider-helper'],
    ['/reports/', 'reports'],
  ] as const)(
    'says the module is hidden on %s and opens Home',
    async (pathname, moduleId) => {
      setSandboxModuleOverride(moduleId, 'hidden');
      try {
        const { setRoute, setStatusMessage } = mountBootAt(pathname, true);

        await waitFor(() => expect(setStatusMessage).toHaveBeenCalledWith(hiddenNotice));
        expect(setRoute).toHaveBeenCalledWith('home');
      } finally {
        setSandboxModuleOverride(moduleId, null);
      }
    }
  );

  it('still opens /tasks/ without a notice while the module is active', async () => {
    const { setRoute, setStatusMessage } = mountBootAt('/tasks/', true);

    await waitFor(() => expect(setRoute).toHaveBeenCalledWith('tasks'));
    expect(setStatusMessage).not.toHaveBeenCalled();
  });
});

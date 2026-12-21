// @vitest-environment jsdom
import { act, renderHook, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { makeEmptySnapshot, makeSettings } from '../../domain/__tests__/testFixtures';
import { DEFAULT_CALENDAR_SYNC_SETTINGS, type WorkspaceSnapshot } from '../../domain/models';
import { consumeGoogleCalendarOAuthCallback } from '../../app/pedigreeCalendarClient';
import type { NativeOAuthRedirectResult } from '../../app/ports/oauthRedirect';
import { pedigreeBridge } from '../../native/pedigreeBridge';
import {
  shouldTrackGoogleCalendar,
  useWorkspaceShellEffects,
  usesSyncOperationsRoute,
  type WorkspaceShellEffectsDeps,
} from '../workspaceStore/useWorkspaceShellEffects';

vi.mock('../../app/pedigreeCalendarClient', () => ({
  consumeGoogleCalendarOAuthCallback: vi.fn(async () => ({ handled: false })),
}));

function makeDeps(overrides: Partial<WorkspaceShellEffectsDeps> = {}): WorkspaceShellEffectsDeps {
  return {
    route: 'home',
    isLoading: false,
    snapshot: makeEmptySnapshot(),
    statusMessage: null,
    statusMessageId: 0,
    setStatusMessage: vi.fn(),
    setGoogleAuthConnected: vi.fn(),
    setGoogleUserEmail: vi.fn(),
    syncOperationsRef: { current: [] },
    syncOperationsHydratedRef: { current: false },
    setSyncOperations: vi.fn(),
    loadSyncOperationsFromIdbAndIndex: vi.fn(async () => []),
    ...overrides,
  };
}

describe('route and calendar gates', () => {
  it('hydrates the outbox only on the screens that render it', () => {
    expect(usesSyncOperationsRoute('dashboard')).toBe(true);
    expect(usesSyncOperationsRoute('importExport')).toBe(true);
    expect(usesSyncOperationsRoute('home')).toBe(false);
    expect(usesSyncOperationsRoute('herd')).toBe(false);
  });

  it('starts the Google listener only in direct Google Calendar mode', () => {
    expect(shouldTrackGoogleCalendar('google_calendar')).toBe(true);
    expect(shouldTrackGoogleCalendar('ics')).toBe(false);
    expect(shouldTrackGoogleCalendar(undefined)).toBe(false);
  });
});

describe('useWorkspaceShellEffects', () => {
  beforeEach(() => {
    vi.mocked(consumeGoogleCalendarOAuthCallback).mockClear();
    vi.mocked(consumeGoogleCalendarOAuthCallback).mockResolvedValue({ handled: false });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('finishes a Google sign-in result delivered by the Android wrapper bridge', async () => {
    const emitRef: { current: ((result: NativeOAuthRedirectResult) => void) | null } = {
      current: null,
    };
    vi.spyOn(pedigreeBridge, 'onOAuthResult').mockImplementation((listener) => {
      emitRef.current = listener;
      return () => {
        emitRef.current = null;
      };
    });
    vi.mocked(consumeGoogleCalendarOAuthCallback).mockResolvedValueOnce({
      handled: true,
      user: { email: 'keeper@example.com' },
    });
    const deps = makeDeps({
      snapshot: makeEmptySnapshot({
        settings: makeSettings({ calendarSync: { ...DEFAULT_CALENDAR_SYNC_SETTINGS, deliveryMode: 'google_calendar' } }),
      }),
    });

    renderHook(() => useWorkspaceShellEffects(deps));
    await waitFor(() => expect(consumeGoogleCalendarOAuthCallback).toHaveBeenCalledTimes(1));

    act(() => {
      emitRef.current?.({ outcome: 'code', code: 'auth-code', state: 'cpcal_1' });
    });

    await waitFor(() =>
      expect(consumeGoogleCalendarOAuthCallback).toHaveBeenCalledWith({
        outcome: 'code',
        code: 'auth-code',
        state: 'cpcal_1',
      })
    );
    await waitFor(() => expect(deps.setGoogleAuthConnected).toHaveBeenCalledWith(true));
    expect(deps.setGoogleUserEmail).toHaveBeenCalledWith('keeper@example.com');
  });

  it('never imports the calendar client in ics mode, and clears the connection instead', () => {
    const deps = makeDeps({
      snapshot: makeEmptySnapshot({
        settings: makeSettings({ calendarSync: { ...DEFAULT_CALENDAR_SYNC_SETTINGS, deliveryMode: 'offline_ics' } }),
      }),
    });

    renderHook(() => useWorkspaceShellEffects(deps));

    expect(consumeGoogleCalendarOAuthCallback).not.toHaveBeenCalled();
    expect(deps.setGoogleAuthConnected).toHaveBeenCalledWith(false);
    expect(deps.setGoogleUserEmail).toHaveBeenCalledWith(null);
  });

  it('finishes a Google sign-in redirect in google_calendar mode and names the account', async () => {
    vi.mocked(consumeGoogleCalendarOAuthCallback).mockResolvedValueOnce({
      handled: true,
      user: { email: 'keeper@example.com' },
    });
    const deps = makeDeps({
      snapshot: makeEmptySnapshot({
        settings: makeSettings({ calendarSync: { ...DEFAULT_CALENDAR_SYNC_SETTINGS, deliveryMode: 'google_calendar' } }),
      }),
    });

    renderHook(() => useWorkspaceShellEffects(deps));

    await waitFor(() => expect(consumeGoogleCalendarOAuthCallback).toHaveBeenCalledTimes(1));
    expect(deps.setGoogleAuthConnected).toHaveBeenCalledWith(true);
    expect(deps.setGoogleUserEmail).toHaveBeenCalledWith('keeper@example.com');
  });

  it('reports a sign-in callback error instead of silently dropping it', async () => {
    vi.mocked(consumeGoogleCalendarOAuthCallback).mockResolvedValueOnce({
      handled: true,
      error: 'Google refused the token exchange (400).',
    });
    const deps = makeDeps({
      snapshot: makeEmptySnapshot({
        settings: makeSettings({ calendarSync: { ...DEFAULT_CALENDAR_SYNC_SETTINGS, deliveryMode: 'google_calendar' } }),
      }),
    });

    renderHook(() => useWorkspaceShellEffects(deps));

    await waitFor(() => expect(consumeGoogleCalendarOAuthCallback).toHaveBeenCalledTimes(1));
    expect(deps.setGoogleAuthConnected).toHaveBeenCalledWith(false);
    expect(deps.setStatusMessage).toHaveBeenCalledWith('Google refused the token exchange (400).');
  });

  it('leaves the connection untouched when there is no sign-in callback', async () => {
    const deps = makeDeps({
      snapshot: makeEmptySnapshot({
        settings: makeSettings({ calendarSync: { ...DEFAULT_CALENDAR_SYNC_SETTINGS, deliveryMode: 'google_calendar' } }),
      }),
    });

    renderHook(() => useWorkspaceShellEffects(deps));

    await waitFor(() => expect(consumeGoogleCalendarOAuthCallback).toHaveBeenCalledTimes(1));
    expect(deps.setGoogleAuthConnected).not.toHaveBeenCalledWith(true);
  });

  it('releases a loaded outbox on a route that does not render it', () => {
    const deps = makeDeps({ route: 'herd' });
    deps.syncOperationsHydratedRef.current = true;

    renderHook(() => useWorkspaceShellEffects(deps));

    expect(deps.syncOperationsHydratedRef.current).toBe(false);
    expect(deps.setSyncOperations).toHaveBeenCalled();
    expect(deps.loadSyncOperationsFromIdbAndIndex).not.toHaveBeenCalled();
  });

  it('hydrates the outbox on the dashboard', async () => {
    const deps = makeDeps({ route: 'dashboard' });

    renderHook(() => useWorkspaceShellEffects(deps));

    await waitFor(() => expect(deps.loadSyncOperationsFromIdbAndIndex).toHaveBeenCalledTimes(1));
    expect(deps.syncOperationsHydratedRef.current).toBe(true);
    await waitFor(() => expect(deps.setSyncOperations).toHaveBeenCalledWith([]));
  });

  it('applies the dark class and the resolved theme variables to <html>', () => {
    const snapshot: WorkspaceSnapshot = makeEmptySnapshot({
      settings: makeSettings({ themeMode: 'dark' }),
    });

    renderHook(() => useWorkspaceShellEffects(makeDeps({ snapshot })));

    expect(document.documentElement.classList.contains('dark')).toBe(true);
    expect(document.documentElement.style.getPropertyValue('--workspace-canvas')).not.toBe('');
  });

  it('auto-clears the status banner after five seconds', () => {
    vi.useFakeTimers();
    try {
      const deps = makeDeps({ statusMessage: 'Saved' });
      renderHook(() => useWorkspaceShellEffects(deps));

      act(() => {
        vi.advanceTimersByTime(5000);
      });

      expect(deps.setStatusMessage).toHaveBeenCalledWith(null);
    } finally {
      vi.useRealTimers();
    }
  });

  it('keeps each interrupted action line until Dismiss, past five seconds', () => {
    vi.useFakeTimers();
    try {
      for (const message of [
        'Save did not finish. Nothing changed.',
        'Import did not finish. Nothing changed.',
        'Backup did not finish. Nothing changed.',
      ]) {
        const deps = makeDeps({ statusMessage: message });
        const { unmount } = renderHook(() => useWorkspaceShellEffects(deps));

        act(() => {
          vi.advanceTimersByTime(5000);
        });

        expect(deps.setStatusMessage).not.toHaveBeenCalledWith(null);
        unmount();
      }
    } finally {
      vi.useRealTimers();
    }
  });

  it('restarts the five-second timer when the same notice arrives again', () => {
    vi.useFakeTimers();
    try {
      const setStatusMessage = vi.fn();
      const first = makeDeps({
        statusMessage: 'Juniper (ARW-001) saved.',
        statusMessageId: 1,
        setStatusMessage,
      });
      const { rerender } = renderHook(
        (deps: WorkspaceShellEffectsDeps) => useWorkspaceShellEffects(deps),
        { initialProps: first }
      );

      // Three seconds into the first notice, an identical save notice arrives.
      act(() => {
        vi.advanceTimersByTime(3000);
      });
      expect(setStatusMessage).not.toHaveBeenCalledWith(null);
      rerender({ ...first, statusMessageId: 2 });

      // The first timer would have fired by now; the restarted one must keep the notice up.
      act(() => {
        vi.advanceTimersByTime(3000);
      });
      expect(setStatusMessage).not.toHaveBeenCalledWith(null);

      // Five seconds after the second notice, it clears.
      act(() => {
        vi.advanceTimersByTime(2000);
      });
      expect(setStatusMessage).toHaveBeenCalledWith(null);
    } finally {
      vi.useRealTimers();
    }
  });
});

// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Cloud sync is opt-in and must never look like it is saving when it is not. These tests pin the
 * states a keeper sees: off by default, the memory-only token connection (including the rejection of
 * a token that is too short), a connected folder, a clean manual sync, a tripped quota circuit
 * breaker with its reset and dismiss actions, and a failed sync that reports the error instead of
 * claiming success.
 */
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  normalizeCloudSyncPersistedState,
} from '../../domain/cloudAppFolderSync';
import type {
  CloudSyncClientState,
  RunCloudAppFolderSyncResult,
} from '../../storage/cloudAppFolderSync';
import { CloudAppFolderSyncPanel } from '../CloudAppFolderSyncPanel';

afterEach(cleanup);

function makeState(
  overrides: Partial<CloudSyncClientState> = {},
): CloudSyncClientState {
  return {
    ...normalizeCloudSyncPersistedState(undefined),
    hasMemoryTokenByProvider: { google_drive: false, onedrive: false },
    ...overrides,
  };
}

function syncResult(
  overrides: Partial<RunCloudAppFolderSyncResult> = {},
): RunCloudAppFolderSyncResult {
  return {
    ok: true,
    skipped: false,
    circuitBreakerTripped: false,
    prunedRollingCount: 0,
    pulledOpsCount: 3,
    uploadedOpsCount: 5,
    uploadedChunksCount: 2,
    uploadedRollingBackupName: null,
    chunkStrategy: 'normal',
    state: makeState(),
    ...overrides,
  };
}

function deferSyncAnswer() {
  let resolve!: (result: RunCloudAppFolderSyncResult) => void;
  const promise = new Promise<RunCloudAppFolderSyncResult>((next) => {
    resolve = next;
  });
  return { promise, resolve };
}

function renderPanel(
  cloudSyncState: CloudSyncClientState,
  overrides: {
    onSyncNow?: () => Promise<RunCloudAppFolderSyncResult>;
    onResetAndRetry?: () => Promise<RunCloudAppFolderSyncResult>;
    onConnectToken?: (provider: string, token: string) => boolean;
    onStartPkce?: (provider: string, clientId: string) => Promise<void>;
  } = {},
) {
  const handlers = {
    onUpdateSettings: vi.fn(),
    onConnectToken: vi.fn(() => true),
    onDisconnect: vi.fn(),
    onSyncNow: vi.fn(async () => syncResult()),
    onResetAndRetry: vi.fn(async () => syncResult()),
    onDismissWarning: vi.fn(),
    ...overrides,
  };
  const view = render(
    <CloudAppFolderSyncPanel
      cloudSyncState={cloudSyncState}
      cloudSyncBusy={false}
      {...handlers}
    />,
  );
  return { ...view, ...handlers };
}

const enabledState = (overrides: Partial<CloudSyncClientState> = {}) =>
  makeState({
    settings: {
      ...normalizeCloudSyncPersistedState(undefined).settings,
      enabled: true,
    },
    ...overrides,
  });

describe('CloudAppFolderSyncPanel', () => {
  it('is off by default and enables only when the keeper asks', () => {
    const { container, onUpdateSettings } = renderPanel(makeState());
    const panel = within(container);

    expect(panel.getByText('Off (Zero Cloud)')).toBeTruthy();
    expect(panel.queryByText('Sync Cloud App-Folder Now')).toBeNull();

    fireEvent.click(panel.getByRole('checkbox'));
    expect(onUpdateSettings).toHaveBeenCalledWith({ enabled: true });
  });

  it('says no cloud sync has run yet and names the sync button', () => {
    renderPanel(enabledState());

    expect(
      screen.getByText(
        'No cloud sync has run yet this session. Press Sync Cloud App-Folder Now to start one.'
      )
    ).toBeTruthy();
  });

  it('refuses a token that is too short and keeps the field open', () => {
    const { onConnectToken } = renderPanel(enabledState());

    expect(
      screen.getByText('Google Drive AppFolder Not Connected'),
    ).toBeTruthy();
    const input = screen.getByLabelText('Memory-Only OAuth Access Token');
    fireEvent.change(input, { target: { value: 'too-short' } });
    fireEvent.click(screen.getByText('Connect Token'));

    expect(screen.getByRole('alert').textContent).toContain(
      'Paste a valid OAuth Bearer access token',
    );
    expect(onConnectToken).not.toHaveBeenCalled();
  });

  it('keeps the page and says there is no connection when PKCE sign-in starts offline (NETWORK-GAIN-LOSS-1-B)', async () => {
    Object.defineProperty(window.navigator, 'onLine', { configurable: true, get: () => false });
    try {
      const onStartPkce = vi.fn(async () => undefined);
      renderPanel(enabledState(), { onStartPkce });
      fireEvent.click(
        screen.getByText('Or sign in directly using your own OAuth2 Client ID (PKCE)'),
      );
      fireEvent.change(screen.getByPlaceholderText(/OAuth2 Client ID/i), {
        target: { value: 'client-abc' },
      });
      fireEvent.click(screen.getByText('Authorize via PKCE'));

      expect((await screen.findByRole('alert')).textContent).toContain(
        'No connection. Reconnect, then press Connect to try again.',
      );
      expect(onStartPkce).not.toHaveBeenCalled();
    } finally {
      Object.defineProperty(window.navigator, 'onLine', { configurable: true, get: () => true });
    }
  });

  it('connects a valid token in memory and reports it', () => {
    const { onConnectToken } = renderPanel(enabledState());

    fireEvent.change(screen.getByLabelText('Memory-Only OAuth Access Token'), {
      target: { value: 'ya29.a0AfH6SMB-valid-memory-token' },
    });
    fireEvent.click(screen.getByText('Connect Token'));

    expect(onConnectToken).toHaveBeenCalledWith(
      'google_drive',
      'ya29.a0AfH6SMB-valid-memory-token',
    );
    expect(screen.getByRole('status').textContent).toContain(
      'token connected in memory',
    );
  });

  it('syncs on demand and reports what moved, then clears the memory token', async () => {
    const connected = makeState({
      settings: {
        ...normalizeCloudSyncPersistedState(undefined).settings,
        enabled: true,
      },
      hasMemoryTokenByProvider: { google_drive: true, onedrive: false },
    });
    const syncAnswer = deferSyncAnswer();
    const onSyncNow = vi.fn(() => syncAnswer.promise);
    const { onDisconnect } = renderPanel(connected, { onSyncNow });

    expect(
      screen.getByText('Google Drive AppFolder Connected (Memory-Only Token)'),
    ).toBeTruthy();
    fireEvent.click(screen.getByText('Sync Cloud App-Folder Now'));

    // The port's returned result is the write signal; the rendered sentence is read after it.
    await waitFor(() => expect(onSyncNow).toHaveBeenCalledTimes(1));
    const expectedResult = syncResult();
    syncAnswer.resolve(expectedResult);
    const portAnswer = onSyncNow.mock.results[0]?.value;
    expect(portAnswer).toBe(syncAnswer.promise);
    await expect(portAnswer).resolves.toBe(expectedResult);

    await waitFor(() =>
      expect(screen.getByRole('status').textContent).toContain(
        'Synced 5 delta op(s) across 2',
      ),
    );

    fireEvent.click(screen.getByText('Clear Memory Token'));
    expect(onDisconnect).toHaveBeenCalledWith('google_drive');
  });

  it('surfaces a tripped circuit breaker and lets the keeper reset or dismiss it', async () => {
    const tripped = makeState({
      circuitBreaker: {
        tripped: true,
        trippedAtIso: '2026-12-02T06:00:00Z',
        statusCode: 507,
        provider: 'google_drive',
        reason: 'Drive folder is full.',
        pausedAutomatedSync: true,
        lastPrunedCount: 4,
        warningDismissedAtIso: null,
      },
      settings: {
        ...normalizeCloudSyncPersistedState(undefined).settings,
        enabled: true,
      },
      hasMemoryTokenByProvider: { google_drive: true, onedrive: false },
    });
    const retryAnswer = deferSyncAnswer();
    const onResetAndRetry = vi.fn(() => retryAnswer.promise);
    const { onDismissWarning } = renderPanel(tripped, { onResetAndRetry });

    expect(screen.getByRole('alert').textContent).toContain('HTTP 507');
    expect(screen.getByText('Drive folder is full.')).toBeTruthy();

    fireEvent.click(screen.getByText('Reset Circuit Breaker & Retry Sync'));
    await waitFor(() => expect(onResetAndRetry).toHaveBeenCalledTimes(1));
    const retryResult = syncResult();
    retryAnswer.resolve(retryResult);
    const retryPortAnswer = onResetAndRetry.mock.results[0]?.value;
    expect(retryPortAnswer).toBe(retryAnswer.promise);
    await expect(retryPortAnswer).resolves.toBe(retryResult);

    fireEvent.click(screen.getByText('Dismiss Global Banner (Keep Paused)'));
    expect(onDismissWarning).toHaveBeenCalledTimes(1);
  });

  it('reports a failed sync instead of claiming it worked', async () => {
    const connected = makeState({
      settings: {
        ...normalizeCloudSyncPersistedState(undefined).settings,
        enabled: true,
      },
      hasMemoryTokenByProvider: { google_drive: true, onedrive: false },
    });
    const syncAnswer = deferSyncAnswer();
    const onSyncNow = vi.fn(() => syncAnswer.promise);
    renderPanel(connected, { onSyncNow });

    fireEvent.click(screen.getByText('Sync Cloud App-Folder Now'));

    await waitFor(() => expect(onSyncNow).toHaveBeenCalledTimes(1));
    const failedResult = syncResult({
      ok: false,
      circuitBreakerTripped: true,
      error: 'Cloud app folder quota exceeded.',
    });
    syncAnswer.resolve(failedResult);
    const portAnswer = onSyncNow.mock.results[0]?.value;
    expect(portAnswer).toBe(syncAnswer.promise);
    await expect(portAnswer).resolves.toBe(failedResult);

    await waitFor(() =>
      expect(screen.getByRole('alert').textContent).toContain(
        'Cloud app folder quota exceeded.',
      ),
    );
    expect(screen.queryByRole('status')).toBeNull();
  });

  it('shows a plain sentence when sync is skipped or a reset retry fails, not the raw reason', async () => {
    const connected = enabledState({
      hasMemoryTokenByProvider: { google_drive: true, onedrive: false },
    });
    const onSyncNow = vi.fn(async () =>
      syncResult({
        ok: false,
        skipped: true,
        skipReason: 'No active in-memory OAuth token is connected.',
      })
    );
    renderPanel(connected, { onSyncNow });

    fireEvent.click(screen.getByText('Sync Cloud App-Folder Now'));
    expect(
      await screen.findByText(
        'Cloud sync did not run. Check your sign-in and connection, then try sync again.'
      )
    ).toBeTruthy();
    expect(screen.queryByText(/No active in-memory OAuth token/)).toBeNull();
    cleanup();

    const tripped = enabledState({
      circuitBreaker: {
        tripped: true,
        trippedAtIso: '2026-12-02T06:00:00Z',
        statusCode: 507,
        provider: 'google_drive',
        reason: 'Drive folder is full.',
        pausedAutomatedSync: true,
        lastPrunedCount: 4,
        warningDismissedAtIso: null,
      },
      hasMemoryTokenByProvider: { google_drive: true, onedrive: false },
    });
    const onResetAndRetry = vi.fn(async () =>
      syncResult({ ok: false, error: 'OAuth token exchange failed (HTTP 400).' })
    );
    renderPanel(tripped, { onResetAndRetry });

    fireEvent.click(screen.getByText('Reset Circuit Breaker & Retry Sync'));
    expect(
      await screen.findByText(
        'Retry did not finish. Check your sign-in and connection, then try again.'
      )
    ).toBeTruthy();
    expect(screen.queryByText(/OAuth token exchange failed/)).toBeNull();
  });

  it('names the tight-storage strategy in the sync report', async () => {
    const connected = enabledState({
      hasMemoryTokenByProvider: { google_drive: true, onedrive: false },
    });
    const syncAnswer = deferSyncAnswer();
    const onSyncNow = vi.fn(() => syncAnswer.promise);
    renderPanel(connected, { onSyncNow });

    fireEvent.click(screen.getByText('Sync Cloud App-Folder Now'));

    await waitFor(() => expect(onSyncNow).toHaveBeenCalledTimes(1));
    const tightResult = syncResult({ chunkStrategy: 'tight_storage_incremental' });
    syncAnswer.resolve(tightResult);
    const portAnswer = onSyncNow.mock.results[0]?.value;
    expect(portAnswer).toBe(syncAnswer.promise);
    await expect(portAnswer).resolves.toBe(tightResult);

    await waitFor(() =>
      expect(screen.getByRole('status').textContent).toContain(
        'Synced 5 delta op(s) across 2 tight-storage incremental chunk(s) and pulled 3 remote op(s).'
      )
    );
  });

  it('stays on the token form when the host refuses the token', async () => {
    renderPanel(enabledState(), { onConnectToken: vi.fn(() => false) });

    fireEvent.change(screen.getByLabelText('Memory-Only OAuth Access Token'), {
      target: { value: 'a-long-enough-token-value' },
    });
    fireEvent.click(screen.getByText('Connect Token'));

    // A refused token is not a connection: the field stays open and nothing claims success.
    expect(screen.getByText('Connect Token')).toBeTruthy();
    expect(screen.queryByText(/token connected in memory/i)).toBeNull();
  });

  it('reports a PKCE login that the browser refused', async () => {
    let refusePkce!: (error: Error) => void;
    const pkceAttempt = new Promise<void>((_, reject) => {
      refusePkce = reject;
    });
    const onStartPkce = vi.fn(() => pkceAttempt);
    renderPanel(enabledState(), { onStartPkce });

    fireEvent.click(screen.getByText(/sign in directly using your own OAuth2 Client ID/i));
    fireEvent.change(screen.getByPlaceholderText(/OAuth2 Client ID$/), {
      target: { value: 'client-123' },
    });
    fireEvent.click(screen.getByText('Authorize via PKCE'));

    await waitFor(() => expect(onStartPkce).toHaveBeenCalledTimes(1));
    expect(onStartPkce).toHaveBeenCalledWith('google_drive', 'client-123');
    refusePkce(new Error('The sign-in window was blocked.'));
    await expect(pkceAttempt).rejects.toThrow('The sign-in window was blocked.');
    await waitFor(() =>
      expect(screen.getByRole('alert').textContent).toContain('The sign-in window was blocked.')
    );
  });
});

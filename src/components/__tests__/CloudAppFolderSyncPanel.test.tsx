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
  type CloudSyncPersistedState,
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
    const { onSyncNow, onDisconnect } = renderPanel(connected);

    expect(
      screen.getByText('Google Drive AppFolder Connected (Memory-Only Token)'),
    ).toBeTruthy();
    fireEvent.click(screen.getByText('Sync Cloud App-Folder Now'));

    await waitFor(() =>
      expect(screen.getByRole('status').textContent).toContain(
        'Synced 5 delta op(s) across 2',
      ),
    );
    expect(onSyncNow).toHaveBeenCalledTimes(1);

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
    const { onResetAndRetry, onDismissWarning } = renderPanel(tripped);

    expect(screen.getByRole('alert').textContent).toContain('HTTP 507');
    expect(screen.getByText('Drive folder is full.')).toBeTruthy();

    fireEvent.click(screen.getByText('Reset Circuit Breaker & Retry Sync'));
    await waitFor(() => expect(onResetAndRetry).toHaveBeenCalledTimes(1));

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
    renderPanel(connected, {
      onSyncNow: vi.fn(async () =>
        syncResult({
          ok: false,
          circuitBreakerTripped: true,
          error: 'Cloud app folder quota exceeded.',
        }),
      ),
    });

    fireEvent.click(screen.getByText('Sync Cloud App-Folder Now'));

    await waitFor(() =>
      expect(screen.getByRole('alert').textContent).toContain(
        'Cloud app folder quota exceeded.',
      ),
    );
    expect(screen.queryByRole('status')).toBeNull();
  });

  it('names the tight-storage strategy in the sync report', async () => {
    const connected = enabledState({
      hasMemoryTokenByProvider: { google_drive: true, onedrive: false },
    });
    renderPanel(connected, {
      onSyncNow: vi.fn(async () =>
        syncResult({ chunkStrategy: 'tight_storage_incremental' })
      ),
    });

    fireEvent.click(screen.getByText('Sync Cloud App-Folder Now'));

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
    renderPanel(enabledState(), {
      onStartPkce: vi.fn(async () => {
        throw new Error('The sign-in window was blocked.');
      }),
    });

    fireEvent.click(screen.getByText(/sign in directly using your own OAuth2 Client ID/i));
    fireEvent.change(screen.getByPlaceholderText(/OAuth2 Client ID$/), {
      target: { value: 'client-123' },
    });
    fireEvent.click(screen.getByText('Authorize via PKCE'));

    await waitFor(() =>
      expect(screen.getByRole('alert').textContent).toContain('The sign-in window was blocked.')
    );
  });
});

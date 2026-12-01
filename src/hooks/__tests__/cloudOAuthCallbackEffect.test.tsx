// @vitest-environment jsdom
import { renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { consumeCloudOAuthPkceCallback } from '../../storage/cloudAppFolderSync';
import {
  useCloudOAuthCallbackEffect,
  type CloudOAuthCallbackDeps,
} from '../workspaceStore/useCloudOAuthCallbackEffect';

vi.mock('../../storage/cloudAppFolderSync', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../storage/cloudAppFolderSync')>();
  return { ...actual, consumeCloudOAuthPkceCallback: vi.fn() };
});

function makeDeps(overrides: Partial<CloudOAuthCallbackDeps> = {}): CloudOAuthCallbackDeps {
  return {
    notify: vi.fn(),
    setCloudSyncState: vi.fn(),
    setErrorMessage: vi.fn(),
    cloudBackgroundTimerRef: { current: null },
    ...overrides,
  };
}

describe('useCloudOAuthCallbackEffect', () => {
  beforeEach(() => {
    vi.mocked(consumeCloudOAuthPkceCallback).mockReset();
    vi.mocked(consumeCloudOAuthPkceCallback).mockResolvedValue({ handled: false });
  });

  it('refreshes the cloud-sync state and names the connected folder', async () => {
    vi.mocked(consumeCloudOAuthPkceCallback).mockResolvedValue({
      handled: true,
      provider: 'onedrive',
    });
    const deps = makeDeps();

    renderHook(() => useCloudOAuthCallbackEffect(deps));

    await waitFor(() =>
      expect(deps.notify).toHaveBeenCalledWith(
        'Connected OneDrive AppRoot (memory-only OAuth token).'
      )
    );
    expect(deps.setCloudSyncState).toHaveBeenCalledTimes(1);
    expect(deps.setErrorMessage).not.toHaveBeenCalled();
  });

  it('shows the provider refusal instead of a success toast', async () => {
    vi.mocked(consumeCloudOAuthPkceCallback).mockResolvedValue({
      handled: true,
      error: 'access_denied',
    });
    const deps = makeDeps();

    renderHook(() => useCloudOAuthCallbackEffect(deps));

    await waitFor(() => expect(deps.setErrorMessage).toHaveBeenCalledWith('access_denied'));
    expect(deps.setCloudSyncState).toHaveBeenCalledTimes(1);
    expect(deps.notify).not.toHaveBeenCalled();
  });

  it('touches nothing when the page was not a callback', async () => {
    const deps = makeDeps();

    renderHook(() => useCloudOAuthCallbackEffect(deps));

    await waitFor(() => expect(consumeCloudOAuthPkceCallback).toHaveBeenCalled());
    expect(deps.setCloudSyncState).not.toHaveBeenCalled();
    expect(deps.setErrorMessage).not.toHaveBeenCalled();
    expect(deps.notify).not.toHaveBeenCalled();
  });

  it('clears the background sync timer when the workspace closes', () => {
    const ref: { current: ReturnType<typeof setTimeout> | null } = {
      current: setTimeout(() => undefined, 60_000),
    };

    const { unmount } = renderHook(() =>
      useCloudOAuthCallbackEffect(makeDeps({ cloudBackgroundTimerRef: ref }))
    );
    unmount();

    expect(ref.current).toBeNull();
  });
});

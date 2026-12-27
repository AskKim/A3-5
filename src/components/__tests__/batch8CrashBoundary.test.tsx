// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 * Batch 8: Helium 10.7 support snapshot late init settlement.
 */
import { afterEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  adapterInitialize: vi.fn(),
  adapterClose: vi.fn(),
  listRolling: vi.fn(),
  loadRolling: vi.fn(),
}));
vi.mock('@app/pedigreeAppWiring', () => ({
  createPedigreeDomainStorageAdapter: () => ({ initialize: mocks.adapterInitialize, close: mocks.adapterClose }),
}));
vi.mock('../../app/ports/storageProtection', () => ({
  listRollingSnapshotBackups: mocks.listRolling,
  loadRollingSnapshotBackup: mocks.loadRolling,
}));

import { loadBestAvailableSnapshotForSupport } from '../CrashErrorBoundary';

afterEach(() => { vi.useRealTimers(); vi.clearAllMocks(); });

describe('10.7 late adapter init', () => {
  it('closes adapter that resolves after timeout; late rejection is swallowed', async () => {
    vi.useFakeTimers();
    let resolveInit: (v: unknown) => void = () => undefined;
    mocks.adapterInitialize.mockReturnValue(new Promise((res) => { resolveInit = res; }));
    mocks.listRolling.mockResolvedValue([]);
    const pending = loadBestAvailableSnapshotForSupport(false);
    await vi.advanceTimersByTimeAsync(8_100);
    const result = await pending;
    expect(result.snapshot).toBeNull();
    resolveInit({ animals: [] });
    await vi.advanceTimersByTimeAsync(0);
    expect(mocks.adapterClose).toHaveBeenCalled();
  });

  it('closes adapter after a successful support snapshot read', async () => {
    mocks.adapterInitialize.mockResolvedValue({ animals: [], speciesProfiles: [] });
    const result = await loadBestAvailableSnapshotForSupport(false);
    expect(result.snapshot).not.toBeNull();
    expect(mocks.adapterClose).toHaveBeenCalled();
  });
});

// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Behaviour coverage for the Rescue Bundle card and backup link: hidden module
 * gate, busy/error/ready states, manifest summary statuses, and in-flight lock.
 */

import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { RescueBundleZipResult } from '../../../domain/rescueBundleManifest';
import { makeEmptySnapshot } from '../../../domain/__tests__/testFixtures';

const mocks = vi.hoisted(() => ({
  collectRescueBundle: vi.fn(),
  downloadBlobDirect: vi.fn(async (..._args: [string, Blob]) => undefined),
}));

vi.mock('../../../app/ports/rescueBundle', () => ({
  collectRescueBundle: (...args: unknown[]) => mocks.collectRescueBundle(...args),
}));

vi.mock('@utils/webFileActions', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@utils/webFileActions')>()),
  downloadBlobDirect: (name: string, blob: Blob) => mocks.downloadBlobDirect(name, blob),
}));

import { RescueBundleLink, RescueBundlePanel } from '../RescueBundlePanel';
import {
  clearSandboxModuleOverrides,
  resetSandboxModuleOverridesCache,
  setSandboxModuleOverride,
} from '../../../app/moduleHiderIds';

const snapshot = makeEmptySnapshot();

function bundleResult(overrides: Partial<RescueBundleZipResult> = {}): RescueBundleZipResult {
  return {
    filename: 'pedigree-rescue-bundle-test.zip',
    bytes: new Uint8Array([1, 2, 3]),
    includedCount: 1,
    missingCount: 1,
    unreadableCount: 1,
    summary: {
      format: 'pedigree-rescue-bundle-manifest',
      version: 1,
      generatedAtIso: '2026-12-27T00:00:00.000Z',
      appVersion: '1.0.0',
      buildCommit: null,
      storage: {
        lane: 'idb',
        laneLabel: 'IndexedDB',
        writeEpoch: 1,
        engineName: 'Unknown',
        appVersion: '1.0.0',
        schemaVersion: 1,
        persisted: true,
        usageBytes: 10,
        quotaBytes: 100,
        storageCheckedAtIso: null,
      },
      items: [
        {
          id: 'database-image',
          label: 'Database image',
          archivePath: 'rescue/database-image.sqlite',
          status: 'included',
          reason: null,
          byteSize: 512,
        },
        {
          id: 'rolling-copies',
          label: 'Rolling safety copies',
          archivePath: 'rescue/rolling-copies/',
          status: 'missing',
          reason: 'No copies stored.',
          byteSize: null,
        },
        {
          id: 'diagnostics-report',
          label: 'Diagnostics report',
          archivePath: 'diagnostics/support-report.txt',
          status: 'unreadable',
          reason: 'Could not read.',
          byteSize: null,
        },
      ],
    },
    summaryJson: '{}',
    manifestText: 'manifest',
    ...overrides,
  };
}

function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (reason: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

beforeEach(() => {
  mocks.collectRescueBundle.mockReset();
  mocks.downloadBlobDirect.mockClear();
  clearSandboxModuleOverrides();
  resetSandboxModuleOverridesCache();
});

afterEach(() => {
  cleanup();
  clearSandboxModuleOverrides();
  resetSandboxModuleOverridesCache();
});

describe('RescueBundlePanel', () => {
  it('builds the bundle, shows the manifest summary, and downloads the zip', async () => {
    mocks.collectRescueBundle.mockResolvedValue(bundleResult());
    render(
      <RescueBundlePanel snapshot={snapshot} storageStatus={null} engineName="sqlite" />
    );

    fireEvent.click(screen.getByRole('button', { name: 'Download Rescue Bundle' }));

    await waitFor(() => expect(mocks.downloadBlobDirect).toHaveBeenCalledTimes(1));
    expect(mocks.collectRescueBundle).toHaveBeenCalledWith(
      expect.objectContaining({
        snapshot,
        storageStatus: null,
        engineName: 'sqlite',
        buildInfo: expect.objectContaining({ appVersion: expect.any(String) }),
      })
    );
    expect(screen.getByText(/Rescue Bundle is ready\./)).toBeTruthy();
    expect(screen.getByText(/1 included, 1 missing, 1 unreadable/)).toBeTruthy();
    expect(screen.getByText('Included')).toBeTruthy();
    expect(screen.getByText('Missing')).toBeTruthy();
    expect(screen.getByText('Unreadable')).toBeTruthy();
    expect(screen.getByText('No copies stored.')).toBeTruthy();
    expect(screen.getByText('Database image')).toBeTruthy();
  });

  it('shows the assembling label while busy, then the plain error on failure', async () => {
    const pending = deferred<RescueBundleZipResult>();
    mocks.collectRescueBundle.mockReturnValue(pending.promise);
    render(<RescueBundlePanel snapshot={snapshot} />);

    const button = screen.getByRole('button', { name: 'Download Rescue Bundle' }) as HTMLButtonElement;
    fireEvent.click(button);
    expect((screen.getByRole('button') as HTMLButtonElement).disabled).toBe(true);
    expect(screen.getByText('Assembling Rescue Bundle...')).toBeTruthy();

    pending.reject(new Error('zip failed'));
    await waitFor(() =>
      expect(screen.getByText(/The Rescue Bundle could not be made\./)).toBeTruthy()
    );
    expect((screen.getByRole('button', { name: 'Download Rescue Bundle' }) as HTMLButtonElement).disabled).toBe(
      false
    );
  });

  it('returns early on a second click while the first assembly is pending', async () => {
    const pending = deferred<RescueBundleZipResult>();
    mocks.collectRescueBundle.mockReturnValue(pending.promise);
    render(<RescueBundlePanel snapshot={snapshot} />);

    fireEvent.click(screen.getByRole('button', { name: 'Download Rescue Bundle' }));
    fireEvent.click(screen.getByRole('button', { name: 'Assembling Rescue Bundle...' }));
    expect(mocks.collectRescueBundle).toHaveBeenCalledTimes(1);

    pending.resolve(bundleResult());
    await waitFor(() => expect(screen.getByText(/Rescue Bundle is ready\./)).toBeTruthy());
  });
});

describe('RescueBundleLink', () => {
  it('renders nothing while the rescue-bundle module is hidden', () => {
    render(<RescueBundleLink snapshot={snapshot} />);
    expect(screen.queryByRole('button')).toBeNull();
  });

  it('downloads from the link when the module is active and shows its own status line', async () => {
    setSandboxModuleOverride('rescue-bundle', 'active');
    resetSandboxModuleOverridesCache();
    mocks.collectRescueBundle.mockResolvedValue(bundleResult());
    render(<RescueBundleLink snapshot={snapshot} />);

    const button = screen.getByRole('button', { name: 'Download Rescue Bundle for a helper' });
    fireEvent.click(button);
    expect(screen.getByText('Assembling Rescue Bundle...')).toBeTruthy();

    await waitFor(() => expect(screen.getByText(/pedigree-rescue-bundle-test\.zip/)).toBeTruthy());
    expect(screen.getByText(/1 included, 1 missing, 1 unreadable\./)).toBeTruthy();
  });

  it('surfaces a failure on the link status line', async () => {
    setSandboxModuleOverride('rescue-bundle', 'active');
    resetSandboxModuleOverridesCache();
    mocks.collectRescueBundle.mockRejectedValue(new Error('denied'));
    render(<RescueBundleLink snapshot={snapshot} />);

    fireEvent.click(screen.getByRole('button', { name: 'Download Rescue Bundle for a helper' }));
    await waitFor(() =>
      expect(screen.getByText(/The Rescue Bundle could not be made\./)).toBeTruthy()
    );
  });
});

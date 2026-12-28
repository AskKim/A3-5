// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * The Rescue Bundle card and its quiet Backup Copies link: success summary, per-item statuses,
 * error message, busy state, and module gating.
 */

import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { makeEmptySnapshot } from '../../domain/__tests__/testFixtures';
import type { RescueBundleZipResult } from '../../domain/rescueBundleManifest';

const collectRescueBundle = vi.fn();
const downloadBlobDirect = vi.fn();

vi.mock('../../app/ports/rescueBundle', () => ({
  collectRescueBundle: (...args: unknown[]) => collectRescueBundle(...args),
}));
vi.mock('@utils/webFileActions', () => ({
  downloadBlobDirect: (...args: unknown[]) => downloadBlobDirect(...args),
}));

import { RescueBundleLink, RescueBundlePanel } from '../development/RescueBundlePanel';
import {
  clearSandboxModuleOverrides,
  resetSandboxModuleOverridesCache,
  setSandboxModuleOverride,
} from '../../app/moduleHiderIds';

function builtResult(): RescueBundleZipResult {
  return {
    filename: 'rescue-bundle.zip',
    bytes: new Uint8Array([1, 2, 3]),
    includedCount: 2,
    missingCount: 1,
    unreadableCount: 1,
    summary: {
      format: 'pedigree-rescue-bundle-manifest',
      version: 1,
      generatedAtIso: '2026-12-27T00:00:00.000Z',
      appVersion: '0.1.0',
      buildCommit: null,
      storage: {
        lane: 'opfs',
        laneLabel: 'OPFS',
        writeEpoch: 1,
        engineName: 'sqlite',
        appVersion: '0.1.0',
        schemaVersion: 4,
        persisted: true,
        usageBytes: 100,
        quotaBytes: 1000,
        storageCheckedAtIso: null,
      },
      items: [
        {
          id: 'db',
          label: 'Database image',
          archivePath: 'database.sqlite',
          status: 'included',
          reason: null,
          byteSize: 2048,
        },
        {
          id: 'logs',
          label: 'Error logs',
          archivePath: 'logs/error.log',
          status: 'missing',
          reason: 'No error log exists yet.',
          byteSize: null,
        },
        {
          id: 'mirror',
          label: 'JSON mirror',
          archivePath: 'mirror.json',
          status: 'unreadable',
          reason: 'Unreadable JSON.',
          byteSize: null,
        },
      ],
    },
    summaryJson: '{}',
    manifestText: 'manifest',
  };
}

beforeEach(() => {
  collectRescueBundle.mockReset();
  downloadBlobDirect.mockReset();
  downloadBlobDirect.mockResolvedValue(undefined);
  window.localStorage.clear();
});

afterEach(() => {
  cleanup();
  clearSandboxModuleOverrides();
  resetSandboxModuleOverridesCache();
});

describe('RescueBundlePanel', () => {
  it('assembles the bundle, downloads it, and lists included, missing and unreadable items', async () => {
    let resolveBuild: ((value: RescueBundleZipResult) => void) | undefined;
    collectRescueBundle.mockImplementation(
      () =>
        new Promise((resolve) => {
          resolveBuild = resolve;
        })
    );
    const storageStatus = {
      supported: true,
      persisted: true,
      usageBytes: 1,
      quotaBytes: 10,
      percentUsed: 0.1,
      checkedAtIso: '2026-12-27T00:00:00.000Z',
      isNativeWrapper: false,
      nativeContainerInfo: null,
    };
    render(
      <RescueBundlePanel
        snapshot={makeEmptySnapshot()}
        storageStatus={storageStatus}
        engineName="sqlite"
      />
    );

    const button = screen.getByRole('button', { name: /Download Rescue Bundle/ });
    fireEvent.click(button);
    expect(button.getAttribute('aria-busy')).toBe('true');
    expect(screen.getByRole('button', { name: /Assembling Rescue Bundle/ })).toBeTruthy();
    expect(collectRescueBundle).toHaveBeenCalledWith(
      expect.objectContaining({
        snapshot: expect.any(Object),
        storageStatus: expect.objectContaining({ supported: true, persisted: true }),
        engineName: 'sqlite',
      })
    );

    resolveBuild?.(builtResult());
    await waitFor(() => expect(downloadBlobDirect).toHaveBeenCalledTimes(1));
    expect(downloadBlobDirect).toHaveBeenCalledWith('rescue-bundle.zip', expect.any(Blob));
    await screen.findByText(/Rescue Bundle is ready/);
    expect(screen.getByText(/2 included, 1 missing, 1 unreadable/)).toBeTruthy();
    expect(screen.getByText('Included')).toBeTruthy();
    expect(screen.getByText('Missing')).toBeTruthy();
    expect(screen.getByText('Unreadable')).toBeTruthy();
    expect(screen.getByText('No error log exists yet.')).toBeTruthy();
    expect(screen.getByText('database.sqlite')).toBeTruthy();
  });

  it('shows a plain error message when assembling fails', async () => {
    collectRescueBundle.mockRejectedValue(new Error('no storage'));
    render(<RescueBundlePanel snapshot={makeEmptySnapshot()} />);
    fireEvent.click(screen.getByRole('button', { name: /Download Rescue Bundle/ }));
    await screen.findByText(/The Rescue Bundle could not be made/);
    expect(downloadBlobDirect).not.toHaveBeenCalled();
  });

  it('ignores a second press while busy', async () => {
    let resolveBuild: ((value: RescueBundleZipResult) => void) | undefined;
    collectRescueBundle.mockImplementation(
      () =>
        new Promise((resolve) => {
          resolveBuild = resolve;
        })
    );
    render(<RescueBundlePanel snapshot={makeEmptySnapshot()} />);
    const button = screen.getByRole('button', { name: /Download Rescue Bundle/ });
    fireEvent.click(button);
    fireEvent.click(button);
    expect(collectRescueBundle).toHaveBeenCalledTimes(1);
    resolveBuild?.(builtResult());
    await waitFor(() => expect(downloadBlobDirect).toHaveBeenCalled());
  });
});

describe('RescueBundleLink', () => {
  it('renders nothing while the rescue-bundle module is off', () => {
    const { container } = render(<RescueBundleLink snapshot={makeEmptySnapshot()} />);
    expect(container.textContent).toBe('');
  });

  it('downloads the bundle and shows a one-line summary when the module is on', async () => {
    setSandboxModuleOverride('rescue-bundle', 'active');
    resetSandboxModuleOverridesCache();
    collectRescueBundle.mockResolvedValue(builtResult());
    render(<RescueBundleLink snapshot={makeEmptySnapshot()} />);
    fireEvent.click(screen.getByRole('button', { name: /Download Rescue Bundle for a helper/ }));
    await screen.findByText(/rescue-bundle.zip · 2 included, 1 missing, 1 unreadable/);
    expect(downloadBlobDirect).toHaveBeenCalledTimes(1);
  });

  it('shows the error text when the link build fails', async () => {
    setSandboxModuleOverride('rescue-bundle', 'active');
    resetSandboxModuleOverridesCache();
    collectRescueBundle.mockRejectedValue(new Error('boom'));
    render(<RescueBundleLink snapshot={makeEmptySnapshot()} />);
    fireEvent.click(screen.getByRole('button', { name: /Download Rescue Bundle for a helper/ }));
    await screen.findByText(/The Rescue Bundle could not be made/);
  });
});

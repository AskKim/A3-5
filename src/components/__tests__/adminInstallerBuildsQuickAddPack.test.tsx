// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Proves one press on Admin → Installer builds downloads the quick-add photo
 * pack and stores it in the device cache for offline quick add.
 * PART 2 — FOR AI / DEVELOPERS: Stubs global fetch and Cache API plus the local download helper.
 */

import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AdminInstallerBuildsPage } from '../AdminInstallerBuildsPage';
import { buildAdminInstallerBuildsPageServices } from '../../app/adminViewHost';

const mocks = vi.hoisted(() => ({ downloadTextFile: vi.fn() }));

vi.mock('@utils/webFileActions', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@utils/webFileActions')>();
  return {
    ...actual,
    downloadTextFile: (...args: Parameters<typeof actual.downloadTextFile>) =>
      mocks.downloadTextFile(...args),
  };
});

const PACK_TEXT = JSON.stringify({
  version: 1,
  photos: [
    {
      id: 'pool-1',
      fileName: 'pool-1.jpg',
      mimeType: 'image/jpeg',
      width: 320,
      height: 240,
      originalBytes: 100,
      storedBytes: 100,
      thumbnailDataUrl: 'data:image/jpeg;base64,thumb',
      dataUrl: 'data:image/jpeg;base64,full',
    },
  ],
});

beforeEach(() => {
  mocks.downloadTextFile.mockReset();
  mocks.downloadTextFile.mockResolvedValue(undefined);
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('Installer builds quick-add pack', () => {
  it('downloads the pack once and writes it to the device cache', async () => {
    const entries = new Map<string, Response>();
    const fakeCache = {
      async match(key: string) {
        return entries.get(key);
      },
      async put(key: string, response: Response) {
        entries.set(key, response);
      },
    };
    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.endsWith('/admin-quick-add-pack.json')) {
        return new Response(PACK_TEXT, { status: 200, headers: { 'content-type': 'application/json' } });
      }
      throw new TypeError('offline');
    });
    vi.stubGlobal('fetch', fetchMock);
    vi.stubGlobal('caches', { open: vi.fn(async () => fakeCache) });

    render(<AdminInstallerBuildsPage
        onBackToAdmin={vi.fn()}
        services={buildAdminInstallerBuildsPageServices()}
      />);

    const link = await screen.findByRole('link', { name: /Download & cache quick-add pack/i });
    expect(link.getAttribute('href')).toContain('admin-quick-add-pack.json');
    expect(link.getAttribute('download')).toBe('admin-quick-add-pack.json');

    fireEvent.click(link);

    await waitFor(() => expect(mocks.downloadTextFile).toHaveBeenCalledTimes(1));
    expect(mocks.downloadTextFile).toHaveBeenCalledWith(
      'admin-quick-add-pack.json',
      PACK_TEXT,
      'application/json'
    );
    expect(entries.size).toBe(1);
    await waitFor(() =>
      expect(screen.getByText(/Cached on this device: 1 photo\./i)).toBeTruthy()
    );
    expect(screen.getByText(/Saved admin-quick-add-pack\.json/i)).toBeTruthy();
  });
});

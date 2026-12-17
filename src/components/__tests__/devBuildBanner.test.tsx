// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The development-only build strip says when the code on disk is ahead of the
 * page you are looking at, and stays away when the dev manifest is missing or unchanged.
 * PART 2 — FOR AI / DEVELOPERS: Drives `DevBuildBanner` with stubbed `/build.json` responses and
 * checks each behind/dirty combination, the older `+dirty` commit suffix and failed fetches.
 */

import { cleanup, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { DevBuildBanner } from '../DevBuildBanner';

function jsonResponse(body: unknown, ok = true): Response {
  return { ok, json: async () => body } as unknown as Response;
}

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe('DevBuildBanner', () => {
  it('stays hidden when the manifest is unavailable, not ok, not a dev build or not ahead', async () => {
    const fetchMock = vi.fn(async () => jsonResponse({ dev: false }));
    vi.stubGlobal('fetch', fetchMock);
    render(<DevBuildBanner />);
    await waitFor(() => expect(fetchMock).toHaveBeenCalled());
    expect(screen.queryByRole('status')).toBeNull();

    cleanup();
    fetchMock.mockResolvedValueOnce(jsonResponse({}, false));
    render(<DevBuildBanner />);
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(2));
    expect(screen.queryByRole('status')).toBeNull();

    cleanup();
    fetchMock.mockResolvedValueOnce(
      jsonResponse({ dev: true, commit: 'abc123', repoHead: 'abc123', repoDirty: false })
    );
    render(<DevBuildBanner />);
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(3));
    expect(screen.queryByRole('status')).toBeNull();
  });

  it('ignores a failed manifest request without showing a strip', async () => {
    const fetchMock = vi.fn(async () => {
      throw new Error('dev server stopped');
    });
    vi.stubGlobal('fetch', fetchMock);
    render(<DevBuildBanner />);
    await waitFor(() => expect(fetchMock).toHaveBeenCalled());
    expect(screen.queryByRole('status')).toBeNull();
  });

  it('names the repo move and uncommitted changes, stripping an older +dirty page suffix', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () =>
        jsonResponse({ dev: true, commit: 'abc123+dirty', repoHead: 'def456', repoDirty: true })
      )
    );
    render(<DevBuildBanner />);
    const status = await screen.findByRole('status');
    expect(status.textContent).toContain('the repo moved on and has uncommitted changes');
    expect(status.textContent).toContain('repo def456 · page abc123+dirty');
  });

  it('explains a repo that moved on while the page has no uncommitted changes', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () =>
        jsonResponse({ dev: true, commit: 'abc123', repoHead: 'def456', repoDirty: false })
      )
    );
    render(<DevBuildBanner />);
    const status = await screen.findByRole('status');
    expect(status.textContent).toContain('the repo moved on since this page was built');
    expect(status.textContent).toContain('repo def456 · page abc123');
  });

  it('explains uncommitted changes when the commits match, and falls back to unknown', async () => {
    const fetchMock = vi.fn(async () =>
      jsonResponse({ dev: true, commit: 'abc123+dirty', repoHead: 'abc123', repoDirty: true })
    );
    vi.stubGlobal('fetch', fetchMock);
    render(<DevBuildBanner />);
    const status = await screen.findByRole('status');
    expect(status.textContent).toContain('uncommitted changes since this page was built');
    expect(status.textContent).toContain('repo abc123');
    expect(status.textContent).not.toContain('page abc123');

    cleanup();
    fetchMock.mockResolvedValueOnce(
      jsonResponse({ dev: true, commit: '', repoHead: '', repoDirty: true })
    );
    render(<DevBuildBanner />);
    const unknown = await screen.findByRole('status');
    expect(unknown.textContent).toContain('repo unknown');
  });
});

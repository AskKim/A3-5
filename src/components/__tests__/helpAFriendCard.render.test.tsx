// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The Help a Friend card: it reads offline, prints, goes back, and checks the
 * public build list only after the keeper presses Check.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * `HelpAFriendCard` render tests. `fetchInstallerBuilds` is mocked and asserted not called on mount.
 */

import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { fetchInstallerBuilds } from '../../app/installerBuilds';
import { HelpAFriendCard } from '../HelpAFriendCard';

vi.mock('../../app/installerBuilds', () => ({
  fetchInstallerBuilds: vi.fn(),
}));

const fetchMock = vi.mocked(fetchInstallerBuilds);

afterEach(() => {
  cleanup();
  fetchMock.mockReset();
  vi.restoreAllMocks();
});

describe('HelpAFriendCard', () => {
  it('reads offline and never reads the build list until Check is pressed', async () => {
    fetchMock.mockResolvedValue({
      ok: true,
      repo: 'AskKim/A3-5',
      fetchedAtMs: 1,
      mainHeadSha: 'abc',
      mainHeadDate: null,
      builds: [
        {
          workflow: { label: 'Android APK' },
          state: 'fresh',
        },
        {
          workflow: { label: 'Windows installer' },
          state: 'stale',
        },
      ],
    } as unknown as Awaited<ReturnType<typeof fetchInstallerBuilds>>);
    const onBack = vi.fn();
    const print = vi.fn();
    vi.spyOn(window, 'print').mockImplementation(print);

    render(<HelpAFriendCard onBack={onBack} />);

    expect(screen.getByText(/Open this address/)).toBeTruthy();
    expect(screen.getByText(/Add to Home Screen/)).toBeTruthy();
    expect(fetchMock).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', { name: 'Print this card' }));
    expect(print).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole('button', { name: 'Check newest builds' }));
    expect(
      await screen.findByText('Android APK: newest build is ready. Windows installer: no fresh build yet.')
    ).toBeTruthy();
    expect(fetchMock).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole('button', { name: 'Back to Welcome back' }));
    expect(onBack).toHaveBeenCalledTimes(1);
  });
});

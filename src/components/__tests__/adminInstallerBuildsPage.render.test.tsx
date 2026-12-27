// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Tests for the Admin Installer builds page. They check the fresh and stale
 * wording, the run commit, build date, artifact names and expiry state, the exact GitHub links, the
 * newer-run-in-progress sentence, the expired artifact line, and the plain failure message when
 * GitHub cannot be reached.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Drives `AdminInstallerBuildsPage` against a stubbed public GitHub API: fresh, stale by main move,
 * expired artifact, newer run in progress, offline/failure and retry recovery, rate limit reset text,
 * exact run/workflow links and the Back to Admin button.
 */

import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AdminInstallerBuildsPage } from '../AdminInstallerBuildsPage';
import { buildAdminInstallerBuildsPageServices } from '../../app/adminViewHost';
import {
  resetConnectivityStateForTests,
  setManualOfflineMode,
} from '../../storage/storageProtection';

const MAIN_SHA = '9b3cdfb6ff6c787f7bb9324f16a0d5050708c65c';
const OLD_SHA = 'c280b0bcc2fa654d1ad06468976a2848a018f58b';
const NOW_ISO = '2026-12-17T12:00:00Z';

afterEach(() => {
  cleanup();
  resetConnectivityStateForTests();
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
  vi.useRealTimers();
});

function jsonResponse(payload: unknown, status = 200, headers: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { 'content-type': 'application/json', ...headers },
  });
}

function installFixture(
  overrides: {
    mainSha?: string;
    androidHeadSha?: string;
    androidExpired?: boolean;
    androidExpiresAt?: string;
    inProgressAndroid?: boolean;
  } = {},
  repo = 'AskKim/A3-5'
) {
  const mainSha = overrides.mainSha ?? MAIN_SHA;
  const androidHead = overrides.androidHeadSha ?? MAIN_SHA;
  const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
    const url = String(input);
    if (url.endsWith(`/repos/${repo}/commits/main`)) {
      return jsonResponse({
        sha: mainSha,
        commit: { committer: { date: '2026-12-17T16:08:27Z' } },
      });
    }
    if (url.includes('/workflows/build-android-apk.yml/runs')) {
      const runs: Array<Record<string, unknown>> = [
        {
          id: 700,
          status: 'completed',
          conclusion: 'success',
          head_sha: androidHead,
          created_at: '2026-12-17T03:40:07Z',
        },
      ];
      if (overrides.inProgressAndroid) {
        runs.push({
          id: 701,
          status: 'in_progress',
          conclusion: null,
          head_sha: MAIN_SHA,
          created_at: '2026-12-17T11:30:00Z',
        });
      }
      return jsonResponse({ workflow_runs: runs });
    }
    if (url.includes('/workflows/build-windows-installer.yml/runs')) {
      return jsonResponse({
        workflow_runs: [
          {
            id: 800,
            status: 'completed',
            conclusion: 'success',
            head_sha: MAIN_SHA,
            created_at: '2026-12-17T06:18:29Z',
          },
        ],
      });
    }
    if (url.includes('/actions/runs/700/artifacts')) {
      return jsonResponse({
        artifacts: [
          {
            id: 1,
            name: 'pedigree-debug-apk',
            expired: overrides.androidExpired === true,
            expires_at: overrides.androidExpiresAt ?? '2027-01-01T00:00:00Z',
          },
          {
            id: 2,
            name: 'pedigree-release-apk',
            expired: false,
            expires_at: '2027-01-01T00:00:00Z',
          },
        ],
      });
    }
    if (url.includes('/actions/runs/800/artifacts')) {
      return jsonResponse({
        artifacts: [
          { id: 3, name: 'windows-installer-nsis', expired: false, expires_at: '2027-03-01T00:00:00Z' },
          { id: 4, name: 'windows-installer-msi', expired: false, expires_at: '2027-03-01T00:00:00Z' },
          { id: 5, name: 'windows-portable-zip', expired: false, expires_at: '2027-03-01T00:00:00Z' },
        ],
      });
    }
    return jsonResponse({ message: 'unexpected' }, 404);
  });
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}

describe('AdminInstallerBuildsPage', () => {
  it('shows both fresh builds with run commit, build date, artifacts, expiry and live links', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date(NOW_ISO));
    installFixture();

    render(<AdminInstallerBuildsPage
        onBackToAdmin={vi.fn()}
        services={buildAdminInstallerBuildsPageServices()}
      />);

    expect(screen.getByRole('heading', { level: 1, name: 'Installer builds' })).toBeTruthy();
    await screen.findByRole('heading', { level: 2, name: 'Android APK' });
    const androidCard = screen.getByRole('article', { name: 'Android APK' });
    const windowsCard = screen.getByRole('article', { name: 'Windows installer' });

    expect(within(androidCard).getByText('Fresh')).toBeTruthy();
    expect(within(windowsCard).getByText('Fresh')).toBeTruthy();
    expect(androidCard.textContent).toContain('commit');
    expect(androidCard.textContent).toContain('9b3cdfb');
    expect(androidCard.textContent).toContain('build date 2026-12-17 03:40 UTC');
    expect(androidCard.textContent).toContain('pedigree-debug-apk');
    expect(androidCard.textContent).toContain('pedigree-release-apk');
    expect(androidCard.textContent).toContain('expires 2027-01-01 00:00 UTC');
    expect(androidCard.textContent).toContain('days left');
    expect(windowsCard.textContent).toContain('windows-installer-nsis');
    expect(windowsCard.textContent).toContain('windows-installer-msi');
    expect(windowsCard.textContent).toContain('windows-portable-zip');

    const artifactsLink = within(androidCard).getByRole('link', {
      name: 'Artifacts for run 700',
    });
    expect(artifactsLink.getAttribute('href')).toBe(
      'https://github.com/AskKim/A3-5/actions/runs/700#artifacts'
    );
    expect(artifactsLink.getAttribute('target')).toBe('_blank');
    const workflowLink = within(androidCard).getByRole('link', { name: 'Workflow page' });
    expect(workflowLink.getAttribute('href')).toBe(
      'https://github.com/AskKim/A3-5/actions/workflows/build-android-apk.yml'
    );
    expect(windowsCard.textContent).toContain('Run #800');
  });

  it('says Stale plainly when main has moved and when an artifact has expired', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date(NOW_ISO));
    installFixture({
      androidHeadSha: OLD_SHA,
      androidExpired: true,
      androidExpiresAt: '2026-12-16T00:00:00Z',
    });

    render(<AdminInstallerBuildsPage
        onBackToAdmin={vi.fn()}
        services={buildAdminInstallerBuildsPageServices()}
      />);

    const androidCard = await screen.findByRole('article', { name: 'Android APK' });
    expect(within(androidCard).getByText('Stale')).toBeTruthy();
    expect(androidCard.textContent).toContain('Main has moved past this build');
    expect(androidCard.textContent).toContain('c280b0b');
    expect(androidCard.textContent).toContain('9b3cdfb');
    expect(androidCard.textContent).toContain('Expired artifact: pedigree-debug-apk');
    expect(androidCard.textContent).toContain('Expired on 2026-12-16 00:00 UTC');

    const windowsCard = screen.getByRole('article', { name: 'Windows installer' });
    expect(within(windowsCard).getByText('Fresh')).toBeTruthy();
  });

  it('says plainly when a newer run is in progress on main', async () => {
    installFixture({ inProgressAndroid: true });

    render(<AdminInstallerBuildsPage
        onBackToAdmin={vi.fn()}
        services={buildAdminInstallerBuildsPageServices()}
      />);

    const androidCard = await screen.findByRole('article', { name: 'Android APK' });
    await waitFor(() => {
      expect(androidCard.textContent).toContain('A newer run on main is in progress');
    });
    expect(androidCard.textContent).toContain('run #701');
    expect(androidCard.textContent).toContain('in progress');
  });

  it('shows the truth when online but the build list cannot be reached, never Fresh or Stale, and retries', async () => {
    const fetchMock = vi.fn(async (_input: RequestInfo | URL): Promise<Response> => {
      throw new TypeError('Failed to fetch');
    });
    vi.stubGlobal('fetch', fetchMock);

    render(<AdminInstallerBuildsPage
        onBackToAdmin={vi.fn()}
        services={buildAdminInstallerBuildsPageServices()}
      />);

    const alert = await screen.findByRole('alert');
    expect(alert.textContent).toContain('Could not check the installer builds');
    expect(alert.textContent).toContain('could not be reached from this browser');
    expect(alert.textContent).not.toMatch(/internet connection/i);
    expect(alert.textContent).not.toContain('Could not reach GitHub');
    expect(alert.textContent).toContain('TypeError: Failed to fetch');
    expect(screen.queryByText('Fresh')).toBeNull();
    expect(screen.queryByText('Stale')).toBeNull();

    installFixture();
    fireEvent.click(within(alert).getByRole('button', { name: 'Check again' }));
    await screen.findByRole('article', { name: 'Android APK' });
    expect(screen.getByRole('article', { name: 'Windows installer' })).toBeTruthy();
  });

  it('says it could not check while offline without calling GitHub', async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    vi.stubGlobal('navigator', { onLine: false });

    render(<AdminInstallerBuildsPage
        onBackToAdmin={vi.fn()}
        services={buildAdminInstallerBuildsPageServices()}
      />);

    const alert = await screen.findByRole('alert');
    expect(alert.textContent).toContain('Could not check while offline.');
    expect(alert.textContent).not.toContain('from this browser');
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('names the rate limit reset time and recovers when the check is run again', async () => {
    const fetchMock = vi.fn(async () =>
      jsonResponse(
        { message: 'API rate limit exceeded' },
        403,
        { 'x-ratelimit-remaining': '0', 'x-ratelimit-reset': '1797527441' }
      )
    );
    vi.stubGlobal('fetch', fetchMock);

    render(<AdminInstallerBuildsPage
        onBackToAdmin={vi.fn()}
        services={buildAdminInstallerBuildsPageServices()}
      />);

    const alert = await screen.findByRole('alert');
    expect(alert.textContent).toContain("GitHub's public rate limit is used up for now.");
    expect(alert.textContent).toContain("GitHub's public limit resets at");
    expect(alert.textContent).toContain('HTTP 403');
    expect(alert.textContent).not.toMatch(/internet connection/i);
    expect(within(alert).getByRole('button', { name: 'Check again' })).toBeTruthy();
  });

  it('AdminInstallerBuildsPage returns to Admin from the back button', async () => {
    installFixture();
    const onBackToAdmin = vi.fn();
    render(<AdminInstallerBuildsPage
        onBackToAdmin={onBackToAdmin}
        services={buildAdminInstallerBuildsPageServices()}
      />);

    await screen.findByRole('article', { name: 'Android APK' });
    fireEvent.click(screen.getByRole('button', { name: 'Back to Admin' }));
    expect(onBackToAdmin).toHaveBeenCalledTimes(1);
  });

  it('settles with a plain failure and Check again when the GitHub request stalls (NETWORK-GAIN-LOSS-1-S)', async () => {
    vi.useFakeTimers();
    const fetchMock = vi.fn(() => new Promise<Response>(() => {}));
    vi.stubGlobal('fetch', fetchMock);

    render(<AdminInstallerBuildsPage
        onBackToAdmin={vi.fn()}
        services={buildAdminInstallerBuildsPageServices()}
      />);
    expect(screen.getByText('Checking the newest builds on GitHub…')).toBeTruthy();

    await act(async () => {
      await vi.advanceTimersByTimeAsync(60_000);
    });

    expect(screen.queryByText('Checking the newest builds on GitHub…')).toBeNull();
    const alert = screen.getByRole('alert');
    expect(alert.textContent).toContain('Could not check the installer builds');
    expect(alert.textContent).toContain('could not be reached from this browser');
    expect(within(alert).getByRole('button', { name: 'Check again' })).toBeTruthy();
  });

  it('honors Manual Offline Mode without calling GitHub and shows the offline message (NETWORK-GAIN-LOSS-1-T)', async () => {
    setManualOfflineMode(true);
    const fetchMock = vi.fn(async () => jsonResponse({}));
    vi.stubGlobal('fetch', fetchMock);

    render(<AdminInstallerBuildsPage
        onBackToAdmin={vi.fn()}
        services={buildAdminInstallerBuildsPageServices()}
      />);

    const alert = await screen.findByRole('alert');
    expect(alert.textContent).toContain('Could not check while offline.');
    expect(alert.textContent).not.toContain('from this browser');
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('uses the live repo identity on the live site base', async () => {
    vi.stubEnv('BASE_URL', '/Pedigree/');
    vi.resetModules();
    try {
      const { AdminInstallerBuildsPage: LivePage } = await import('../AdminInstallerBuildsPage');
      const { buildAdminInstallerBuildsPageServices: buildLiveServices } = await import(
        '../../app/adminViewHost'
      );
      installFixture({}, 'AskKim/Pedigree');
      render(<LivePage onBackToAdmin={vi.fn()} services={buildLiveServices()} />);

      const androidCard = await screen.findByRole('article', { name: 'Android APK' });
      expect(screen.getByText('AskKim/Pedigree')).toBeTruthy();
      expect(
        within(androidCard).getByRole('link', { name: 'Artifacts for run 700' }).getAttribute('href')
      ).toBe('https://github.com/AskKim/Pedigree/actions/runs/700#artifacts');
      expect(
        within(androidCard).getByRole('link', { name: 'Workflow page' }).getAttribute('href')
      ).toBe('https://github.com/AskKim/Pedigree/actions/workflows/build-android-apk.yml');
    } finally {
      vi.resetModules();
    }
  });
});

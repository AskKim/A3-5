// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * The build stamp is the only place the app admits to being an old copy, so the suite checks the
 * two answers that matter — a matching `build.json` reads current, a different entry reads
 * outdated with a Reload — and that hiding the `admin` module removes the entry entirely.
 */

import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  AdminBuildStamp,
  RUNNING_BUILD_ENTRY,
  buildReference,
  compareBuildManifest,
  reloadFromNetwork,
  runningBuildEntry,
} from '../AdminBuildStamp';
import { compareShellBuild } from '@utils/staleShell';

const adminEnabled = vi.fn((): boolean => true);

vi.mock('../../app/ModuleHider', () => ({
  isAppRouteEnabled: () => adminEnabled(),
  PEDIGREE_APP_CONFIG: { metadata: { appVersion: '0.1.0-alpha.3' } },
}));

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

beforeEach(() => {
  adminEnabled.mockReturnValue(true);
  vi.stubEnv('VITE_BUILD_COMMIT', '89d99461');
});

function stubBuildJson(payload: Record<string, unknown>) {
  const body = 'commit' in payload ? payload : { ...payload, commit: '89d99461' };
  vi.stubGlobal(
    'fetch',
    vi.fn(async () => new Response(JSON.stringify(body), { status: 200 }))
  );
}

describe('AdminBuildStamp', () => {
  it('renders nothing while the admin module is hidden', () => {
    adminEnabled.mockReturnValue(false);
    stubBuildJson({ entry: `assets/${RUNNING_BUILD_ENTRY}`, builtAt: '2026-11-30T15:51:21.348Z' });

    const { container } = render(<AdminBuildStamp />);

    expect(container.textContent).toBe('');
    expect(vi.mocked(fetch)).not.toHaveBeenCalled();
  });

  it('BUILD-STAMP-ZONE-1: shows the build time in UTC with a UTC label, not device local time', async () => {
    const originalTz = process.env.TZ;
    process.env.TZ = 'America/Chicago';
    try {
      adminEnabled.mockReturnValue(true);
      stubBuildJson({
        entry: `assets/${RUNNING_BUILD_ENTRY}`,
        builtAt: '2026-12-15T02:00:00.000Z',
      });

      render(<AdminBuildStamp />);

      const stamp = await screen.findByRole('status', { name: 'Build version' });
      expect(stamp.textContent).toContain('built 2026-12-15 02:00 UTC');
      expect(stamp.textContent).not.toContain('2026-12-14 20:00');
    } finally {
      if (originalTz === undefined) delete process.env.TZ;
      else process.env.TZ = originalTz;
    }
  });

  it('names the version and the running build reference', async () => {
    adminEnabled.mockReturnValue(true);
    stubBuildJson({ entry: `assets/${RUNNING_BUILD_ENTRY}`, builtAt: '2026-11-30T15:51:21.348Z' });

    render(<AdminBuildStamp />);

    const stamp = await screen.findByRole('status', { name: 'Build version' });
    expect(stamp.textContent).toContain('v0.1.0-alpha.3');
    expect(stamp.textContent).toContain(buildReference(RUNNING_BUILD_ENTRY));
  });

  it('says the copy is current when the server serves the same entry', async () => {
    adminEnabled.mockReturnValue(true);
    stubBuildJson({ entry: `assets/${RUNNING_BUILD_ENTRY}`, builtAt: '2026-11-30T15:51:21.348Z' });

    render(<AdminBuildStamp />);

    const stamp = await screen.findByRole('status', { name: 'Build version' });
    expect(stamp.textContent).toContain('up to date');
    expect(screen.queryByRole('button', { name: /Reload/i })).toBeNull();
  });

  it('always offers a check for update control, even when the copy reads up to date', async () => {
    adminEnabled.mockReturnValue(true);
    stubBuildJson({ entry: `assets/${RUNNING_BUILD_ENTRY}`, builtAt: '2026-11-30T15:51:21.348Z' });

    render(<AdminBuildStamp />);

    const stamp = await screen.findByRole('status', { name: 'Build version' });
    expect(stamp.textContent).toContain('up to date');
    expect(screen.getByRole('button', { name: /check for update/i })).toBeTruthy();
  });

  it('asks build.json again on demand and shows the reload when the server moved on', async () => {
    adminEnabled.mockReturnValue(true);
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({ entry: `assets/${RUNNING_BUILD_ENTRY}`, commit: '89d99461' }),
          { status: 200 }
        )
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({ entry: 'assets/index-NEWBUILD77.js', commit: 'c65ba75e' }),
          { status: 200 }
        )
      );
    vi.stubGlobal('fetch', fetchMock);

    render(<AdminBuildStamp />);
    await screen.findByText(/up to date/);

    fireEvent.click(screen.getByRole('button', { name: /check for update/i }));

    // The press is a real question to the server, and the answer is the existing notice.
    await waitFor(() =>
      expect(screen.getByText(/A new version is ready\. Reload to update\./)).toBeTruthy()
    );
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(screen.getByRole('button', { name: /Reload/i })).toBeTruthy();
  });

  it('says so plainly when an on-demand check finds no newer build', async () => {
    adminEnabled.mockReturnValue(true);
    const payload = {
      entry: `assets/${RUNNING_BUILD_ENTRY}`,
      commit: '89d99461',
      builtAt: '2026-11-30T15:51:21.348Z',
    };
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(new Response(JSON.stringify(payload), { status: 200 }))
      .mockResolvedValueOnce(new Response(JSON.stringify(payload), { status: 200 }));
    vi.stubGlobal('fetch', fetchMock);

    render(<AdminBuildStamp />);
    await screen.findByText(/up to date/);

    fireEvent.click(screen.getByRole('button', { name: /check for update/i }));

    await waitFor(() => expect(screen.getByText(/checked just now/i)).toBeTruthy());
    expect(screen.getByText(/up to date/)).toBeTruthy();
    expect(screen.queryByText(/new version is ready/i)).toBeNull();
  });

  it('flags an outdated copy and offers a reload when the entry differs', async () => {
    adminEnabled.mockReturnValue(true);
    stubBuildJson({ entry: 'assets/index-DIFFERENT123.js', builtAt: '2026-11-30T16:10:00.000Z' });

    render(<AdminBuildStamp />);

    const stamp = await screen.findByRole('status', { name: 'Build version' });
    expect(stamp.textContent).toContain('A new version is ready. Reload to update.');
    expect(stamp.textContent).toContain('DIFFERENT123');
    expect(stamp.textContent).not.toContain('up to date');
    expect(screen.getByRole('button', { name: /Reload/i })).toBeTruthy();
  });

  it('keeps browser update controls out of the Windows shell and names the shell update line (WIN-SHELL-UPDATE-1)', async () => {
    adminEnabled.mockReturnValue(true);
    const fetchMock = vi.fn(async () => new Response('{}', { status: 200 }));
    vi.stubGlobal('fetch', fetchMock);
    (window as unknown as { __TAURI_INTERNALS__?: unknown }).__TAURI_INTERNALS__ = {
      invoke: async () => undefined,
    };
    try {
      render(<AdminBuildStamp />);
      const stamp = await screen.findByRole('status', { name: 'Build version' });
      expect(fetchMock).not.toHaveBeenCalled();
      expect(screen.queryByRole('button', { name: /check for update/i })).toBeNull();
      expect(screen.queryByRole('button', { name: /reload/i })).toBeNull();
      expect(stamp.textContent).toMatch(/update line in the app/i);
      expect(stamp.textContent).not.toMatch(/not available yet/i);
    } finally {
      delete (window as unknown as { __TAURI_INTERNALS__?: unknown }).__TAURI_INTERNALS__;
    }
  });

  it('names a waiting signed shell update without showing a browser check button (WIN-SHELL-UPDATE-1)', async () => {
    adminEnabled.mockReturnValue(true);
    document.documentElement.dataset.desktopUpdateVersion = '0.1.0-alpha.4';
    const fetchMock = vi.fn(async () => new Response('{}', { status: 200 }));
    vi.stubGlobal('fetch', fetchMock);
    (window as unknown as { __TAURI_INTERNALS__?: unknown }).__TAURI_INTERNALS__ = {
      invoke: async () => undefined,
    };
    try {
      render(<AdminBuildStamp />);
      const stamp = await screen.findByRole('status', { name: 'Build version' });
      expect(fetchMock).not.toHaveBeenCalled();
      expect(screen.queryByRole('button', { name: /check for update/i })).toBeNull();
      expect(screen.queryByRole('button', { name: /reload/i })).toBeNull();
      expect(stamp.textContent).toContain(
        'Windows update v0.1.0-alpha.4 is ready. Use the update line in the app to install it.'
      );
    } finally {
      delete document.documentElement.dataset.desktopUpdateVersion;
      delete (window as unknown as { __TAURI_INTERNALS__?: unknown }).__TAURI_INTERNALS__;
    }
  });

  it('refuses to claim current when build.json has no entry', async () => {
    adminEnabled.mockReturnValue(true);
    stubBuildJson({ builtAt: '2026-11-30T15:51:21.348Z' });

    render(<AdminBuildStamp />);

    const stamp = await screen.findByRole('status', { name: 'Build version' });
    expect(stamp.textContent).toContain('v0.1.0-alpha.3');
    expect(stamp.textContent).not.toContain('up to date');
    expect(stamp.textContent).toContain('Could not check');
  });

  it('says a dev server rather than a missing build number when running in dev', async () => {
    adminEnabled.mockReturnValue(true);
    vi.stubGlobal('fetch', vi.fn(async () => new Response('not found', { status: 404 })));

    render(<AdminBuildStamp />);

    const stamp = await screen.findByRole('status', { name: 'Build version' });
    expect(stamp.textContent).toContain('v0.1.0-alpha.3');
    expect(stamp.textContent).toContain('build ');
    expect(stamp.textContent).not.toContain('up to date');
    expect(stamp.textContent).not.toContain('Outdated');
  });

  it('names the dev entry instead of a build hash', () => {
    expect(buildReference('/src/main.tsx')).toBe('dev');
    expect(buildReference('src/main.tsx')).toBe('dev');
    expect(buildReference('assets/index-DYPudGxk.js')).toBe('DYPudGxk');
  });

  it('clears the installed worker and its caches before reloading, so the reload cannot bounce back', async () => {
    const unregister = vi.fn(async () => true);
    const deleteCache = vi.fn(async () => true);
    vi.stubGlobal('navigator', {
      serviceWorker: { getRegistrations: async () => [{ scope: `${window.location.origin}/`, unregister }] },
    });
    vi.stubGlobal('caches', { keys: async () => ['workbox-precache-v2'], delete: deleteCache });
    const reload = vi.fn();
    vi.stubGlobal('location', { reload });

    await reloadFromNetwork();

    expect(unregister).toHaveBeenCalledTimes(1);
    expect(deleteCache).toHaveBeenCalledWith('workbox-precache-v2');
    expect(reload).toHaveBeenCalledTimes(1);
  });

  it('still reloads when the browser exposes no worker or caches', async () => {
    vi.stubGlobal('navigator', {});
    vi.stubGlobal('caches', undefined);
    const reload = vi.fn();
    vi.stubGlobal('location', { reload });

    await reloadFromNetwork();

    expect(reload).toHaveBeenCalledTimes(1);
  });

  it('takes the running build from the document entry script, not from this chunk', () => {
    const script = document.createElement('script');
    script.type = 'module';
    script.src = '/assets/index-ABCDEF12.js';
    document.head.appendChild(script);
    try {
      expect(runningBuildEntry()).toBe('index-ABCDEF12.js');
    } finally {
      script.remove();
    }
    expect(runningBuildEntry()).toBe(RUNNING_BUILD_ENTRY);
  });

  it('labels a dev-server manifest with the commit it serves instead of a placeholder', async () => {
    stubBuildJson({ entry: 'dev', dev: true, commit: '4d94e452', builtAt: '2026-12-07T00:34:00.000Z' });

    render(<AdminBuildStamp />);

    const stamp = await screen.findByRole('status', { name: 'Build version' });
    expect(stamp.textContent).toContain('4d94e452-dev');
    expect(stamp.textContent).toContain('dev server, not a deployed build');
    expect(stamp.textContent).not.toContain('up to date');
    expect(stamp.textContent).not.toContain('checking');
  });

  it('maps both manifest comparers for dev, missing, unknown, commit and entry mismatches', () => {
    const running = { commit: '89d99461', entry: 'assets/index-A.js' };
    const cases: Array<{
      name: string;
      manifest: Record<string, unknown> | null;
      running?: { commit: string; entry: string };
      shell: 'current' | 'stale' | 'unknown';
      admin: 'current' | 'outdated' | 'could-not-check' | 'dev';
    }> = [
      {
        name: 'dev manifest',
        manifest: { commit: '89d99461', entry: 'assets/index-A.js', dev: true },
        shell: 'unknown',
        admin: 'dev',
      },
      { name: 'missing field', manifest: {}, shell: 'unknown', admin: 'could-not-check' },
      {
        name: 'unknown running commit',
        manifest: { commit: '89d99461', entry: 'assets/index-A.js' },
        running: { ...running, commit: 'unknown' },
        shell: 'unknown',
        admin: 'could-not-check',
      },
      {
        name: 'commit mismatch',
        manifest: { commit: 'other', entry: 'assets/index-A.js' },
        shell: 'stale',
        admin: 'outdated',
      },
      {
        name: 'entry mismatch',
        manifest: { commit: '89d99461', entry: 'assets/index-B.js' },
        shell: 'stale',
        admin: 'outdated',
      },
      {
        name: 'missing running entry',
        manifest: { commit: '89d99461', entry: 'assets/index-A.js' },
        running: { commit: '89d99461', entry: '' },
        shell: 'current',
        admin: 'could-not-check',
      },
    ];
    for (const entry of cases) {
      const current = entry.running ?? running;
      expect(compareShellBuild(entry.manifest, current), entry.name).toBe(entry.shell);
      expect(compareBuildManifest(entry.manifest, current), entry.name).toBe(entry.admin);
    }
  });

  it('reads current against the document entry even when this chunk has another hash', async () => {
    const script = document.createElement('script');
    script.type = 'module';
    script.src = '/assets/index-DEPLOYED99.js';
    document.head.appendChild(script);
    stubBuildJson({ entry: 'assets/index-DEPLOYED99.js', builtAt: '2026-11-30T16:24:00.000Z' });

    render(<AdminBuildStamp />);

    const stamp = await screen.findByRole('status', { name: 'Build version' });
    expect(stamp.textContent).toContain('up to date');
    expect(stamp.textContent).toContain('DEPLOYED99');
    script.remove();
  });
});

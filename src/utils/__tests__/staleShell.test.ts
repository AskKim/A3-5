// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The app now checks, as a screen opens, whether it is running the build the
 * server is serving. This suite proves that check answers "stale" when a newer build is deployed, and
 * that it never guesses when there is nothing to compare.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Defect IMP-618. `src/utils/staleShell.ts` compares the build stamp compiled into this shell
 * (`import.meta.env.VITE_BUILD_COMMIT`, the stamp IMP-310 already set) with the deployed `/build.json`,
 * and the running entry chunk with the deployed one. These checks drive the comparison directly so a
 * later route loader can trust `getStaleShellStatus()` instead of inferring staleness from a failure.
 *
 * Every test gets a fresh module: the answer and its in-flight promise live in module state, and a
 * shared worker reuses that module across files. A static import read the previous file's cached
 * answer on CI and answered `unknown` where this file had already asked; `vi.resetModules()` plus a
 * dynamic import makes each test own its state, whatever order the files run in.
 */

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

type StaleShellModule = typeof import('../staleShell');
type StorageProtectionModule = typeof import('../../storage/storageProtection');

let shell: StaleShellModule;
let protection: StorageProtectionModule;

function buildFetch(body: unknown, status = 200): typeof fetch {
  return vi.fn(async () => {
    return new Response(JSON.stringify(body), {
      status,
      headers: { 'content-type': 'application/json' },
    });
  }) as unknown as typeof fetch;
}

function fetchCalls(fetchImpl: typeof fetch): unknown[][] {
  return (fetchImpl as unknown as { mock: { calls: unknown[][] } }).mock.calls;
}

beforeEach(async () => {
  vi.resetModules();
  protection = await import('../../storage/storageProtection');
  protection.resetConnectivityStateForTests();
  shell = await import('../staleShell');
});

afterEach(() => {
  protection.resetConnectivityStateForTests();
  shell.resetStaleShellForTests();
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  document.head.innerHTML = '';
});

describe('stale shell detection (IMP-618)', () => {
  it('reports stale when the running shell build stamp differs from the deployed build stamp', async () => {
    const fetchImpl = buildFetch({ commit: 'cccccccc', entry: 'assets/index-new.js', dev: false });

    await expect(
      shell.detectStaleShell({ fetchImpl, runningCommit: 'bbbbbbbb', runningEntry: 'index-old.js' })
    ).resolves.toBe('stale');

    expect(shell.getStaleShellStatus()).toBe('stale');
    expect(String(fetchCalls(fetchImpl)[0]?.[0])).toContain('build.json');
  });

  it('reports current when the running stamp and the deployed stamp agree', async () => {
    const fetchImpl = buildFetch({ commit: 'cccccccc', entry: 'assets/index-new.js', dev: false });

    await expect(
      shell.detectStaleShell({ fetchImpl, runningCommit: 'cccccccc', runningEntry: 'index-new.js' })
    ).resolves.toBe('current');
    expect(shell.getStaleShellStatus()).toBe('current');
  });

  it('reports stale when only the entry chunk differs, because the deployed manifest names another shell', () => {
    expect(
      shell.compareShellBuild(
        { commit: 'cccccccc', entry: 'assets/index-new.js', dev: false },
        { commit: 'cccccccc', entry: 'index-old.js' }
      )
    ).toBe('stale');
  });

  it('does not guess: no manifest, a non-JSON answer and a dev server are all unknown', async () => {
    await expect(
      shell.detectStaleShell({
        fetchImpl: buildFetch({}, 404),
        runningCommit: 'bbbbbbbb',
        runningEntry: '',
      })
    ).resolves.toBe('unknown');

    shell.resetStaleShellForTests();
    const captive = vi.fn(
      async () => new Response('<html>hotel wifi</html>', { status: 200 })
    ) as unknown as typeof fetch;
    await expect(
      shell.detectStaleShell({ fetchImpl: captive, runningCommit: 'bbbbbbbb', runningEntry: '' })
    ).resolves.toBe('unknown');

    shell.resetStaleShellForTests();
    await expect(
      shell.detectStaleShell({
        fetchImpl: buildFetch({ commit: 'dddddddd', entry: 'assets/index-dev.js', dev: true }),
        runningCommit: 'bbbbbbbb',
        runningEntry: 'main.tsx',
      })
    ).resolves.toBe('unknown');
  });

  it('does not fetch /build.json while Manual Offline Mode is on (OFFLINE-NET-2)', async () => {
    protection.setManualOfflineMode(true);
    const fetchImpl = buildFetch({ commit: 'cccccccc', entry: 'assets/index-new.js', dev: false });

    await expect(
      shell.detectStaleShell({
        fetchImpl,
        runningCommit: 'cccccccc',
        runningEntry: 'index-new.js',
        isOnline: protection.getEffectiveOnlineStatus,
      })
    ).resolves.toBe('unknown');
    expect(fetchCalls(fetchImpl)).toHaveLength(0);
  });

  it('still checks /build.json when Manual Offline Mode is off', async () => {
    protection.setManualOfflineMode(false);
    const fetchImpl = buildFetch({ commit: 'cccccccc', entry: 'assets/index-new.js', dev: false });

    await expect(
      shell.detectStaleShell({
        fetchImpl,
        runningCommit: 'cccccccc',
        runningEntry: 'index-new.js',
        isOnline: protection.getEffectiveOnlineStatus,
      })
    ).resolves.toBe('current');
    expect(fetchCalls(fetchImpl)).toHaveLength(1);
    expect(String(fetchCalls(fetchImpl)[0]?.[0])).toContain('build.json');
  });

  it('asks the origin once per load and reuses that answer', async () => {
    const fetchImpl = buildFetch({ commit: 'cccccccc', entry: 'assets/index-new.js', dev: false });

    await shell.detectStaleShell({
      fetchImpl,
      runningCommit: 'bbbbbbbb',
      runningEntry: 'index-old.js',
    });
    await shell.detectStaleShell({
      fetchImpl,
      runningCommit: 'bbbbbbbb',
      runningEntry: 'index-old.js',
    });
    await shell.detectStaleShell({
      fetchImpl,
      runningCommit: 'cccccccc',
      runningEntry: 'index-new.js',
    });

    expect(fetchCalls(fetchImpl)).toHaveLength(1);
    expect(shell.getStaleShellStatus()).toBe('stale');
  });

  it('sticks at stale once a missing route chunk has proven it, without a second request', async () => {
    shell.markShellStale();
    const fetchImpl = buildFetch({ commit: 'cccccccc', entry: 'assets/index-new.js', dev: false });

    await expect(
      shell.detectStaleShell({ fetchImpl, runningCommit: 'cccccccc', runningEntry: 'index-new.js' })
    ).resolves.toBe('stale');
    expect(fetchCalls(fetchImpl)).toHaveLength(0);
  });

  it('names the compiled build stamp it is comparing, so no second version string is invented', () => {
    // `import.meta.env.VITE_BUILD_COMMIT` is set by `vite.config.ts` from `scripts/buildIdentity.ts`,
    // the same stamp `/build.json` carries. In a test run there is no build, so it is `unknown`.
    expect(typeof shell.runningShellCommit()).toBe('string');
    expect(shell.runningShellCommit().length).toBeGreaterThan(0);
  });

  it('reads the compiled build commit stamp when VITE_BUILD_COMMIT is present', () => {
    vi.stubEnv('VITE_BUILD_COMMIT', 'abc123');
    expect(shell.runningShellCommit()).toBe('abc123');

    vi.stubEnv('VITE_BUILD_COMMIT', '');
    expect(shell.runningShellCommit()).toBe('unknown');
  });

  it('reads the running entry chunk from the module script and tolerates a missing document', () => {
    document.head.innerHTML = '<script type="module" src="/assets/index-ABC.js?v=9"></script>';
    expect(shell.runningShellEntry()).toBe('index-ABC.js');

    document.head.innerHTML = '';
    expect(shell.runningShellEntry()).toBe('');
    expect(shell.runningShellEntry(undefined)).toBe('');
  });

  it('names the deployed manifest beside index.html whatever the base', () => {
    expect(shell.shellManifestUrl('/')).toBe('/build.json');
    expect(shell.shellManifestUrl('/app')).toBe('/app/build.json');
    expect(shell.shellManifestUrl('https://example.test/app/')).toBe(
      'https://example.test/app/build.json'
    );
  });

  it('reports unknown when nothing honest can be compared', () => {
    expect(shell.compareShellBuild(null, { commit: 'c', entry: 'index.js' })).toBe('unknown');
    expect(shell.compareShellBuild(undefined, { commit: 'c', entry: 'index.js' })).toBe('unknown');
    expect(
      shell.compareShellBuild({ commit: 42, entry: null }, { commit: 'c', entry: 'index.js' })
    ).toBe('unknown');
    expect(shell.compareShellBuild({ commit: '  ' }, { commit: 'c', entry: 'index.js' })).toBe(
      'unknown'
    );
    expect(shell.compareShellBuild({ commit: 'c' }, { commit: 'unknown', entry: '' })).toBe(
      'unknown'
    );
    expect(
      shell.compareShellBuild(
        { entry: 'assets/index-a.js' },
        { commit: 'unknown', entry: 'index-a.js' }
      )
    ).toBe('unknown');
  });

  it('reports stale when only the entry chunks differ and the commit cannot be compared', () => {
    expect(
      shell.compareShellBuild(
        { entry: 'assets/index-a.js' },
        { commit: 'unknown', entry: 'index-b.js' }
      )
    ).toBe('stale');
  });

  it('treats a blocked session storage read as no spent reload', () => {
    const getItem = vi.spyOn(globalThis.sessionStorage, 'getItem').mockImplementation(() => {
      throw new Error('blocked');
    });
    try {
      expect(shell.freshReloadPending()).toBe(false);
    } finally {
      getItem.mockRestore();
    }
  });

  it('answers unknown on a host with no fetch function', async () => {
    vi.stubGlobal('fetch', undefined);
    await expect(shell.detectStaleShell()).resolves.toBe('unknown');
  });

  it('falls back to the running shell when no runner stamp is passed', async () => {
    const fetchImpl = buildFetch({ commit: 'c', entry: 'assets/index-a.js', dev: false });
    await expect(shell.detectStaleShell({ fetchImpl })).resolves.toBe('unknown');
  });

  it('lets a proven stale result win over a slow current manifest', async () => {
    let release: (response: Response) => void = () => undefined;
    const fetchImpl = vi.fn(
      () =>
        new Promise<Response>((resolve) => {
          release = resolve;
        })
    ) as unknown as typeof fetch;

    const pending = shell.detectStaleShell({
      fetchImpl,
      runningCommit: 'c',
      runningEntry: 'index.js',
    });
    shell.markShellStale();
    release(
      new Response(JSON.stringify({ commit: 'c', entry: 'assets/index.js', dev: false }), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      })
    );

    await expect(pending).resolves.toBe('stale');
  });
});

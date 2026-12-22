// @vitest-environment node
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Tests for the Admin installer-builds data module: which run is picked, when
 * a build is fresh or stale, how expiry and missing artifacts read, when a newer run is in progress,
 * and how offline, rate-limited and failed GitHub answers are reported.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Covers `@app/installerBuilds`: public API parsing, latest successful run selection, stale reasons
 * (main moved, expired, missing, no success), in-progress newer run, exact run/workflow links, and
 * the fetch orchestration with mocked public API responses and failure kinds.
 */

import { readFileSync } from 'node:fs';
import { describe, expect, it, vi } from 'vitest';
import { contentSecurityPolicy } from '../../../scripts/vite-plugin-csp';
import {
  resetConnectivityStateForTests,
  setManualOfflineMode,
} from '../../storage/storageProtection';
import {
  INSTALLER_API_BASE,
  INSTALLER_REPO,
  INSTALLER_WORKFLOWS,
  evaluateInstallerBuild,
  fetchInstallerBuilds,
  formatUtc,
  parseGitHubArtifacts,
  parseGitHubRuns,
  parseMainHead,
  resolveInstallerRepo,
  shortSha,
  type InstallerArtifact,
  type InstallerRun,
} from '../installerBuilds';

const MAIN_SHA = 'aaaaaaa1111111111111111111111111111111111';
const OLD_SHA = 'bbbbbbb2222222222222222222222222222222222';
const NOW_MS = Date.parse('2026-12-17T12:00:00Z');

const android = INSTALLER_WORKFLOWS.find((workflow) => workflow.id === 'android')!;
const windows = INSTALLER_WORKFLOWS.find((workflow) => workflow.id === 'windows')!;

function run(overrides: Partial<InstallerRun> = {}): InstallerRun {
  return {
    id: 500,
    status: 'completed',
    conclusion: 'success',
    headSha: MAIN_SHA,
    createdAt: '2026-12-17T03:40:07Z',
    updatedAt: '2026-12-17T03:46:54Z',
    htmlUrl: null,
    ...overrides,
  };
}

function artifact(name: string, overrides: Partial<InstallerArtifact> = {}): InstallerArtifact {
  return {
    id: 9001,
    name,
    sizeInBytes: 4_833_169,
    expired: false,
    createdAt: '2026-12-17T03:46:00Z',
    expiresAt: '2026-12-31T03:46:00Z',
    ...overrides,
  };
}

function jsonResponse(payload: unknown, status = 200, headers: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { 'content-type': 'application/json', ...headers },
  });
}

describe('installer build parsing', () => {
  it('reads runs, artifacts and the main head, and rejects unreadable payloads', () => {
    expect(
      parseGitHubRuns({
        workflow_runs: [
          {
            id: 7,
            status: 'completed',
            conclusion: 'success',
            head_sha: MAIN_SHA,
            created_at: '2026-12-17T03:40:07Z',
            updated_at: '2026-12-17T03:46:54Z',
          },
        ],
      })
    ).toEqual([
      {
        id: 7,
        status: 'completed',
        conclusion: 'success',
        headSha: MAIN_SHA,
        createdAt: '2026-12-17T03:40:07Z',
        updatedAt: '2026-12-17T03:46:54Z',
        htmlUrl: null,
      },
    ]);
    expect(parseGitHubRuns({ nope: [] })).toBeNull();
    expect(parseGitHubRuns(null)).toBeNull();

    expect(
      parseGitHubArtifacts({
        artifacts: [
          {
            id: 12,
            name: 'pedigree-debug-apk',
            size_in_bytes: 10,
            expired: false,
            expires_at: '2026-12-31T00:00:00Z',
          },
        ],
      })
    ).toEqual([
      {
        id: 12,
        name: 'pedigree-debug-apk',
        sizeInBytes: 10,
        expired: false,
        createdAt: null,
        expiresAt: '2026-12-31T00:00:00Z',
      },
    ]);
    expect(parseGitHubArtifacts({})).toBeNull();

    expect(
      parseMainHead({ sha: MAIN_SHA, commit: { committer: { date: '2026-12-17T16:08:27Z' } } })
    ).toEqual({ sha: MAIN_SHA, date: '2026-12-17T16:08:27Z' });
    expect(parseMainHead({ commit: {} })).toBeNull();
  });

  it('formats UTC times and short shas plainly', () => {
    expect(formatUtc('2026-12-17T03:40:07Z')).toBe('2026-12-17 03:40 UTC');
    expect(formatUtc('not-a-date')).toBeNull();
    expect(formatUtc(null)).toBeNull();
    expect(shortSha(MAIN_SHA)).toBe('aaaaaaa');
    expect(shortSha(null)).toBe('unknown');
  });
});

describe('evaluateInstallerBuild', () => {
  it('reports a fresh build when the run matches main and every artifact is available', () => {
    const report = evaluateInstallerBuild({
      workflow: android,
      runs: [run({ id: 700, headSha: MAIN_SHA })],
      artifacts: [artifact('pedigree-debug-apk'), artifact('pedigree-release-apk')],
      mainHeadSha: MAIN_SHA,
      nowMs: NOW_MS,
    });

    expect(report.state).toBe('fresh');
    expect(report.staleReasons).toEqual([]);
    expect(report.run?.id).toBe(700);
    expect(report.inProgressRun).toBeNull();
    expect(report.artifacts.map((item) => item.state)).toEqual(['available', 'available']);
    expect(report.workflowUrl).toBe(
      'https://github.com/AskKim/A3-5/actions/workflows/build-android-apk.yml'
    );
    expect(report.artifactsUrl).toBe('https://github.com/AskKim/A3-5/actions/runs/700#artifacts');
  });

  it('marks a build stale when main has moved past its commit', () => {
    const report = evaluateInstallerBuild({
      workflow: windows,
      runs: [run({ id: 800, headSha: OLD_SHA })],
      artifacts: [
        artifact('windows-installer-nsis'),
        artifact('windows-installer-msi'),
        artifact('windows-portable-zip'),
      ],
      mainHeadSha: MAIN_SHA,
      nowMs: NOW_MS,
    });

    expect(report.state).toBe('stale');
    expect(report.staleReasons.join(' ')).toContain('Main has moved past this build');
    expect(report.staleReasons.join(' ')).toContain('bbbbbbb');
    expect(report.staleReasons.join(' ')).toContain('aaaaaaa');
  });

  it('marks a build stale when an artifact is expired by flag or by its expiry date', () => {
    const flagged = evaluateInstallerBuild({
      workflow: android,
      runs: [run()],
      artifacts: [
        artifact('pedigree-debug-apk', { expired: true }),
        artifact('pedigree-release-apk'),
      ],
      mainHeadSha: MAIN_SHA,
      nowMs: NOW_MS,
    });
    expect(flagged.state).toBe('stale');
    expect(flagged.artifacts[0].state).toBe('expired');
    expect(flagged.staleReasons.join(' ')).toContain('Expired artifact: pedigree-debug-apk');

    const dated = evaluateInstallerBuild({
      workflow: android,
      runs: [run()],
      artifacts: [
        artifact('pedigree-debug-apk', { expiresAt: '2026-12-16T00:00:00Z' }),
        artifact('pedigree-release-apk'),
      ],
      mainHeadSha: MAIN_SHA,
      nowMs: NOW_MS,
    });
    expect(dated.state).toBe('stale');
    expect(dated.artifacts[0].state).toBe('expired');
    expect(dated.staleReasons.join(' ')).toContain('2026-12-16 00:00 UTC');
  });

  it('marks a build stale when an expected artifact is missing', () => {
    const report = evaluateInstallerBuild({
      workflow: android,
      runs: [run()],
      artifacts: [artifact('pedigree-debug-apk')],
      mainHeadSha: MAIN_SHA,
      nowMs: NOW_MS,
    });

    expect(report.state).toBe('stale');
    expect(report.artifacts[1]).toEqual({
      name: 'pedigree-release-apk',
      state: 'missing',
      sizeInBytes: null,
      expiresAt: null,
    });
    expect(report.staleReasons).toContain('Missing artifact: pedigree-release-apk.');
  });

  it('reports no successful build as stale instead of fresh', () => {
    const report = evaluateInstallerBuild({
      workflow: windows,
      runs: [],
      artifacts: [],
      mainHeadSha: MAIN_SHA,
      nowMs: NOW_MS,
    });

    expect(report.state).toBe('stale');
    expect(report.run).toBeNull();
    expect(report.staleReasons).toEqual(['No successful build on main yet.']);
    expect(report.artifacts.every((item) => item.state === 'missing')).toBe(true);
    expect(report.artifactsUrl).toBeNull();
  });

  it('picks the newest successful run and reports a newer in-progress run beside it', () => {
    const report = evaluateInstallerBuild({
      workflow: android,
      runs: [
        run({ id: 400, headSha: OLD_SHA, createdAt: '2026-12-06T18:27:52Z' }),
        run({ id: 401, status: 'completed', conclusion: 'failure', headSha: MAIN_SHA }),
        run({ id: 402, headSha: MAIN_SHA, createdAt: '2026-12-17T03:40:07Z' }),
        run({
          id: 403,
          status: 'in_progress',
          conclusion: null,
          headSha: MAIN_SHA,
          createdAt: '2026-12-17T11:00:00Z',
        }),
      ],
      artifacts: [artifact('pedigree-debug-apk'), artifact('pedigree-release-apk')],
      mainHeadSha: MAIN_SHA,
      nowMs: NOW_MS,
    });

    expect(report.run?.id).toBe(402);
    expect(report.state).toBe('fresh');
    expect(report.inProgressRun?.id).toBe(403);
  });
});

describe('fetchInstallerBuilds', () => {
  function apiSuccessFetch() {
    return vi.fn(async (input: RequestInfo | URL, _init?: RequestInit) => {
      const url = String(input);
      if (url === `${INSTALLER_API_BASE}/repos/${INSTALLER_REPO}/commits/main`) {
        return jsonResponse({
          sha: MAIN_SHA,
          commit: { committer: { date: '2026-12-17T16:08:27Z' } },
        });
      }
      if (url.includes('/workflows/build-android-apk.yml/runs')) {
        return jsonResponse({ workflow_runs: [{ id: 700, status: 'completed', conclusion: 'success', head_sha: MAIN_SHA, created_at: '2026-12-17T03:40:07Z' }] });
      }
      if (url.includes('/workflows/build-windows-installer.yml/runs')) {
        return jsonResponse({ workflow_runs: [{ id: 800, status: 'completed', conclusion: 'success', head_sha: MAIN_SHA, created_at: '2026-12-17T06:18:29Z' }] });
      }
      if (url.includes('/actions/runs/700/artifacts')) {
        return jsonResponse({
          artifacts: [
            { id: 1, name: 'pedigree-debug-apk', expired: false, expires_at: '2027-01-01T00:00:00Z' },
            { id: 2, name: 'pedigree-release-apk', expired: false, expires_at: '2027-01-01T00:00:00Z' },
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
  }

  it('reads the public API without a token and returns both build reports', async () => {
    const fetchImpl = apiSuccessFetch();
    const snapshot = await fetchInstallerBuilds({
      fetchImpl: fetchImpl as unknown as typeof fetch,
      nowMs: NOW_MS,
      isOffline: () => false,
    });

    expect(snapshot.ok).toBe(true);
    if (!snapshot.ok) return;
    expect(snapshot.repo).toBe('AskKim/A3-5');
    expect(snapshot.mainHeadSha).toBe(MAIN_SHA);
    expect(snapshot.builds.map((build) => build.workflow.id)).toEqual(['android', 'windows']);
    expect(snapshot.builds.every((build) => build.state === 'fresh')).toBe(true);
    expect(snapshot.builds[0].workflowUrl).toBe(
      'https://github.com/AskKim/A3-5/actions/workflows/build-android-apk.yml'
    );

    for (const call of fetchImpl.mock.calls) {
      const url = String(call[0]);
      expect(url.startsWith(INSTALLER_API_BASE)).toBe(true);
      expect(url).not.toContain('archive_download_url');
      const init = call[1] as RequestInit;
      expect(init.cache).toBe('no-store');
      expect(JSON.stringify(init.headers)).not.toMatch(/authorization|token/i);
    }
  });

  it('reports offline without calling fetch at all', async () => {
    const fetchImpl = vi.fn();
    const snapshot = await fetchInstallerBuilds({
      fetchImpl: fetchImpl as unknown as typeof fetch,
      isOffline: () => true,
    });

    expect(snapshot.ok).toBe(false);
    if (snapshot.ok) return;
    expect(snapshot.kind).toBe('offline');
    expect(snapshot.message).toContain('offline');
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it('reports offline without calling fetch while Manual Offline Mode is on (NETWORK-GAIN-LOSS-1-T)', async () => {
    setManualOfflineMode(true);
    try {
      const fetchImpl = vi.fn(async () => jsonResponse({}));
      const snapshot = await fetchInstallerBuilds({
        fetchImpl: fetchImpl as unknown as typeof fetch,
      });

      expect(snapshot.ok).toBe(false);
      if (snapshot.ok) return;
      expect(snapshot.kind).toBe('offline');
      expect(fetchImpl).not.toHaveBeenCalled();
    } finally {
      resetConnectivityStateForTests();
    }
  });

  it('reports an online fetch failure plainly without blaming the internet connection', async () => {
    const snapshot = await fetchInstallerBuilds({
      fetchImpl: vi.fn(async () => {
        throw new TypeError('Failed to fetch');
      }) as unknown as typeof fetch,
      isOffline: () => false,
    });

    expect(snapshot.ok).toBe(false);
    if (snapshot.ok) return;
    expect(snapshot.kind).toBe('network');
    expect(snapshot.message).toContain('could not be reached from this browser');
    expect(snapshot.message).not.toMatch(/internet connection/i);
    expect(snapshot.message).not.toMatch(/could not reach github/i);
    expect(snapshot.detail).toContain('TypeError');
    expect(snapshot.detail).toContain('Failed to fetch');
  });

  it('keeps the offline failure when the browser reports offline', async () => {
    const snapshot = await fetchInstallerBuilds({
      fetchImpl: vi.fn(async () => {
        throw new TypeError('Failed to fetch');
      }) as unknown as typeof fetch,
      isOffline: () => true,
    });

    expect(snapshot.ok).toBe(false);
    if (snapshot.ok) return;
    expect(snapshot.kind).toBe('offline');
    expect(snapshot.message).toContain('offline');
    expect(snapshot.message).not.toContain('from this browser');
    expect(snapshot.detail).toBeNull();
  });

  it('reports a rate-limited answer with its reset time', async () => {
    const snapshot = await fetchInstallerBuilds({
      fetchImpl: vi.fn(async () =>
        jsonResponse(
          { message: 'API rate limit exceeded' },
          403,
          { 'x-ratelimit-remaining': '0', 'x-ratelimit-reset': '1797527441' }
        )
      ) as unknown as typeof fetch,
      isOffline: () => false,
    });

    expect(snapshot.ok).toBe(false);
    if (snapshot.ok) return;
    expect(snapshot.kind).toBe('rate-limited');
    expect(snapshot.rateLimitResetMs).toBe(1797527441 * 1000);
    expect(snapshot.message).toContain('rate limit');
    expect(snapshot.detail).toContain('HTTP 403');
  });

  it('picks up the reset time from Retry-After when the rate-limit reset header is absent', async () => {
    const nowMs = Date.parse('2026-12-18T01:00:00Z');
    const nowSpy = vi.spyOn(Date, 'now').mockReturnValue(nowMs);
    const snapshot = await fetchInstallerBuilds({
      fetchImpl: vi.fn(async () =>
        jsonResponse({ message: 'API rate limit exceeded' }, 429, { 'retry-after': '120' })
      ) as unknown as typeof fetch,
      isOffline: () => false,
    });
    nowSpy.mockRestore();

    expect(snapshot.ok).toBe(false);
    if (snapshot.ok) return;
    expect(snapshot.kind).toBe('rate-limited');
    expect(snapshot.rateLimitResetMs).toBe(nowMs + 120_000);
    expect(snapshot.detail).toContain('HTTP 429');
  });

  it('reports an HTTP failure and an unreadable answer gracefully', async () => {
    const http = await fetchInstallerBuilds({
      fetchImpl: vi.fn(async () => jsonResponse({ message: 'nope' }, 500)) as unknown as typeof fetch,
      isOffline: () => false,
    });
    expect(http.ok).toBe(false);
    if (!http.ok) {
      expect(http.kind).toBe('http');
      expect(http.detail).toContain('HTTP 500');
    }

    const bad = await fetchInstallerBuilds({
      fetchImpl: vi.fn(async () => new Response('not json', { status: 200 })) as unknown as typeof fetch,
      isOffline: () => false,
    });
    expect(bad.ok).toBe(false);
    if (!bad.ok) {
      expect(bad.kind).toBe('bad-response');
      expect(bad.detail).toBeNull();
    }
  });
});

describe('installer repo identity', () => {
  it('resolves the dev repo from the dev preview base', () => {
    expect(resolveInstallerRepo('/A3-5/')).toBe('AskKim/A3-5');
  });

  it('resolves the live repo from the live site base', () => {
    expect(resolveInstallerRepo('/Pedigree/')).toBe('AskKim/Pedigree');
  });

  it('falls back to the dev repo for a root build', () => {
    expect(resolveInstallerRepo('/')).toBe('AskKim/A3-5');
  });

  it('uses the live repo for API calls and links when the build base is /Pedigree/', async () => {
    vi.stubEnv('BASE_URL', '/Pedigree/');
    vi.resetModules();
    try {
      const live = await import('../installerBuilds');
      expect(live.INSTALLER_REPO).toBe('AskKim/Pedigree');
      const fetchImpl = vi.fn(async (input: RequestInfo | URL) => {
        const url = String(input);
        if (url === `${live.INSTALLER_API_BASE}/repos/AskKim/Pedigree/commits/main`) {
          return jsonResponse({
            sha: MAIN_SHA,
            commit: { committer: { date: '2026-12-17T16:08:27Z' } },
          });
        }
        if (url.includes('/workflows/build-android-apk.yml/runs')) {
          return jsonResponse({
            workflow_runs: [
              {
                id: 700,
                status: 'completed',
                conclusion: 'success',
                head_sha: MAIN_SHA,
                created_at: '2026-12-17T03:40:07Z',
              },
            ],
          });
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
              { id: 1, name: 'pedigree-debug-apk', expired: false, expires_at: '2027-01-01T00:00:00Z' },
              { id: 2, name: 'pedigree-release-apk', expired: false, expires_at: '2027-01-01T00:00:00Z' },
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

      const snapshot = await live.fetchInstallerBuilds({
        fetchImpl: fetchImpl as unknown as typeof fetch,
        nowMs: NOW_MS,
        isOffline: () => false,
      });

      expect(snapshot.ok).toBe(true);
      if (!snapshot.ok) return;
      expect(snapshot.repo).toBe('AskKim/Pedigree');
      expect(snapshot.builds[0].workflowUrl).toBe(
        'https://github.com/AskKim/Pedigree/actions/workflows/build-android-apk.yml'
      );
      expect(snapshot.builds[0].artifactsUrl).toBe(
        'https://github.com/AskKim/Pedigree/actions/runs/700#artifacts'
      );
      for (const call of fetchImpl.mock.calls) {
        expect(String(call[0])).toContain('/repos/AskKim/Pedigree/');
        expect(String(call[0])).not.toContain('/repos/AskKim/A3-5/');
      }
    } finally {
      vi.unstubAllEnvs();
      vi.resetModules();
    }
  });
});

describe('installer builds connect-src policy', () => {
  it('allows the public GitHub API in both the built page CSP and the desktop shell CSP', () => {
    const webPolicy = contentSecurityPolicy('');
    const connect = webPolicy.split('; ').find((part) => part.startsWith('connect-src '));
    expect(connect).toBeDefined();
    expect(connect).toContain('https://api.github.com');

    const tauri = JSON.parse(
      readFileSync('desktop-wrapper/src-tauri/tauri.conf.json', 'utf8')
    ) as { app: { security: { csp: string } } };
    expect(tauri.app.security.csp).toContain('https://api.github.com');
  });
});

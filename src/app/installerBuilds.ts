/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Reads the public GitHub list of the newest successful Android APK and
 * Windows installer builds on `main`, and says plainly whether each build is fresh or stale. A
 * build is stale when `main` has moved past its commit, or when an expected artifact is expired or
 * missing. No token is sent and nothing is stored.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Installer build status (`@app/installerBuilds`) for the Admin "Installer builds" panel.
 *
 * The two manual `workflow_dispatch` workflows (`.github/workflows/build-android-apk.yml` and
 * `.github/workflows/build-windows-installer.yml`) upload artifacts and never publish a release.
 * This module reads only the public GitHub REST API for the active deployment's repository (the
 * dev preview's repo or the live site's `AskKim/Pedigree`):
 * - `GET /repos/<owner>/<repo>/commits/main` for the current tip the build is compared with;
 * - `GET /repos/<owner>/<repo>/actions/workflows/<file>/runs?branch=main&per_page=10` for the recent
 *   runs on `main`, from which the newest successful run and any newer in-progress run are chosen;
 * - `GET /repos/<owner>/<repo>/actions/runs/<run_id>/artifacts?per_page=100` for that run's artifacts.
 *
 * Public artifact archive downloads answer HTTP 401 without a GitHub token (measured 2026-12-17),
 * so the page links to the exact run's Artifacts section (`…#artifacts`) and the workflow page
 * instead of an `archive_download_url` that would fail for the owner. Everything is read-only: no
 * Authorization header, no localStorage, no store writes. Offline, rate-limited, unreachable and
 * malformed responses come back as a failure object with a plain message and the real detail
 * (HTTP status or error name, and reset time when known), never as a fake fresh result. When the
 * browser is online and the request throws, the message says the build list could not be reached
 * from this browser and never guesses that the internet connection is down.
 */

import { getEffectiveOnlineStatus } from './ports/storageProtection';

const INSTALLER_REPO_OWNER = 'AskKim';
const INSTALLER_DEV_REPO = 'AskKim/A3-5';

/**
 * Resolves the GitHub `owner/repo` for the active deployment from Vite's `BASE_URL`.
 *
 * The dev preview is served at `/<repo>/` (for example `/A3-5/`) and the live site at
 * `/Pedigree/`; a root build (`/`) is the dev/admin-test direction. The repository name comes
 * from the base path, so a rotated dev repo needs no source edit.
 */
export function resolveInstallerRepo(baseUrl: string = import.meta.env.BASE_URL || '/'): string {
  const raw = (baseUrl ?? '').split(/[?#]/, 1)[0].trim();
  const stripped = raw.replace(/^\/+|\/+$/g, '');
  if (!stripped || stripped === '.') return INSTALLER_DEV_REPO;
  const slug = stripped.split('/')[0]?.trim();
  if (!slug) return INSTALLER_DEV_REPO;
  return `${INSTALLER_REPO_OWNER}/${slug}`;
}

/** The repository for this build's active deployment (dev preview or live site). */
export const INSTALLER_REPO = resolveInstallerRepo();
export const INSTALLER_API_BASE = 'https://api.github.com';

export type InstallerWorkflowId = 'android' | 'windows';

export interface InstallerWorkflowSpec {
  readonly id: InstallerWorkflowId;
  readonly label: string;
  readonly workflowFile: string;
  readonly expectedArtifacts: readonly string[];
}

export const INSTALLER_WORKFLOWS: readonly InstallerWorkflowSpec[] = [
  {
    id: 'android',
    label: 'Android APK',
    workflowFile: 'build-android-apk.yml',
    expectedArtifacts: ['pedigree-debug-apk', 'pedigree-release-apk'],
  },
  {
    id: 'windows',
    label: 'Windows installer',
    workflowFile: 'build-windows-installer.yml',
    expectedArtifacts: [
      'windows-installer-nsis',
      'windows-installer-msi',
      'windows-portable-zip',
    ],
  },
];

export interface InstallerArtifact {
  readonly id: number | null;
  readonly name: string;
  readonly sizeInBytes: number | null;
  readonly expired: boolean;
  readonly createdAt: string | null;
  readonly expiresAt: string | null;
}

export interface InstallerRun {
  readonly id: number;
  readonly status: string;
  readonly conclusion: string | null;
  readonly headSha: string;
  readonly createdAt: string | null;
  readonly updatedAt: string | null;
  readonly htmlUrl: string | null;
}

export type InstallerArtifactState = 'available' | 'expired' | 'missing';

export interface InstallerArtifactView {
  readonly name: string;
  readonly state: InstallerArtifactState;
  readonly sizeInBytes: number | null;
  readonly expiresAt: string | null;
}

export interface InstallerBuildReport {
  readonly workflow: InstallerWorkflowSpec;
  readonly state: 'fresh' | 'stale';
  readonly staleReasons: readonly string[];
  readonly run: InstallerRun | null;
  readonly artifacts: readonly InstallerArtifactView[];
  readonly inProgressRun: InstallerRun | null;
  readonly workflowUrl: string;
  readonly runUrl: string | null;
  readonly artifactsUrl: string | null;
}

export type InstallerBuildsFailureKind =
  | 'offline'
  | 'rate-limited'
  | 'network'
  | 'http'
  | 'bad-response';

export interface InstallerBuildsFailure {
  readonly ok: false;
  readonly kind: InstallerBuildsFailureKind;
  readonly message: string;
  readonly detail: string | null;
  readonly status: number | null;
  readonly rateLimitResetMs: number | null;
}

export interface InstallerBuildsSuccess {
  readonly ok: true;
  readonly repo: string;
  readonly fetchedAtMs: number;
  readonly mainHeadSha: string;
  readonly mainHeadDate: string | null;
  readonly builds: readonly InstallerBuildReport[];
}

export type InstallerBuildsSnapshot = InstallerBuildsSuccess | InstallerBuildsFailure;

function asRecord(value: unknown): Record<string, unknown> | null {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

function asString(value: unknown): string | null {
  return typeof value === 'string' && value.trim() !== '' ? value.trim() : null;
}

function asNumber(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) ? value : null;
}

/** Reads a GitHub workflow-runs response; null when the payload has no readable run list. */
export function parseGitHubRuns(payload: unknown): InstallerRun[] | null {
  const body = asRecord(payload);
  if (!body || !Array.isArray(body.workflow_runs)) return null;
  const runs: InstallerRun[] = [];
  for (const raw of body.workflow_runs) {
    const run = asRecord(raw);
    if (!run) continue;
    const id = asNumber(run.id);
    const status = asString(run.status);
    const headSha = asString(run.head_sha);
    if (id === null || status === null || headSha === null) continue;
    runs.push({
      id,
      status,
      conclusion: asString(run.conclusion),
      headSha,
      createdAt: asString(run.created_at),
      updatedAt: asString(run.updated_at),
      htmlUrl: asString(run.html_url),
    });
  }
  return runs;
}

/** Reads a GitHub run-artifacts response; null when the payload has no readable artifact list. */
export function parseGitHubArtifacts(payload: unknown): InstallerArtifact[] | null {
  const body = asRecord(payload);
  if (!body || !Array.isArray(body.artifacts)) return null;
  const artifacts: InstallerArtifact[] = [];
  for (const raw of body.artifacts) {
    const artifact = asRecord(raw);
    if (!artifact) continue;
    const name = asString(artifact.name);
    if (name === null) continue;
    artifacts.push({
      id: asNumber(artifact.id),
      name,
      sizeInBytes: asNumber(artifact.size_in_bytes),
      expired: artifact.expired === true,
      createdAt: asString(artifact.created_at),
      expiresAt: asString(artifact.expires_at),
    });
  }
  return artifacts;
}

/** Reads the current `main` commit; null when the payload has no readable sha. */
export function parseMainHead(payload: unknown): { sha: string; date: string | null } | null {
  const body = asRecord(payload);
  if (!body) return null;
  const sha = asString(body.sha);
  if (sha === null) return null;
  const commit = asRecord(body.commit);
  const committer = commit ? asRecord(commit.committer) : null;
  return { sha, date: committer ? asString(committer.date) : null };
}

/** First seven characters of a commit sha, or the whole string when it is shorter. */
export function shortSha(sha: string | null): string {
  if (!sha) return 'unknown';
  return sha.slice(0, 7);
}

/** Deterministic `YYYY-MM-DD HH:MM UTC` text, or null when the date is absent or unreadable. */
export function formatUtc(iso: string | null): string | null {
  if (!iso) return null;
  const ms = Date.parse(iso);
  if (Number.isNaN(ms)) return null;
  const date = new Date(ms);
  const pad = (value: number) => String(value).padStart(2, '0');
  return `${date.getUTCFullYear()}-${pad(date.getUTCMonth() + 1)}-${pad(date.getUTCDate())} ${pad(
    date.getUTCHours()
  )}:${pad(date.getUTCMinutes())} UTC`;
}

/** Whole days from `nowMs` until an ISO date (rounded up), or null when unreadable. */
export function daysUntil(iso: string | null, nowMs: number): number | null {
  if (!iso) return null;
  const ms = Date.parse(iso);
  if (Number.isNaN(ms)) return null;
  return Math.ceil((ms - nowMs) / 86_400_000);
}

/** Compact file size for an artifact summary, or null when GitHub reported none. */
export function formatBytes(bytes: number | null): string | null {
  if (bytes === null || bytes < 0) return null;
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

/** Plain words for a GitHub run status, so no status token is shown raw. */
export function plainRunStatus(status: string): string {
  switch (status) {
    case 'in_progress':
      return 'in progress';
    case 'queued':
      return 'queued';
    case 'waiting':
    case 'pending':
    case 'requested':
      return 'waiting to start';
    default:
      return status.replace(/_/g, ' ');
  }
}

function runTimeMs(run: InstallerRun): number {
  if (!run.createdAt) return Number.NaN;
  return Date.parse(run.createdAt);
}

function isRunNewer(candidate: InstallerRun, than: InstallerRun): boolean {
  const candidateMs = runTimeMs(candidate);
  const thanMs = runTimeMs(than);
  if (!Number.isNaN(candidateMs) && !Number.isNaN(thanMs) && candidateMs !== thanMs) {
    return candidateMs > thanMs;
  }
  return candidate.id > than.id;
}

function newestFirst(runs: readonly InstallerRun[]): InstallerRun[] {
  return [...runs].sort((left, right) => {
    if (isRunNewer(left, right)) return -1;
    if (isRunNewer(right, left)) return 1;
    return 0;
  });
}

function buildUrl(repo: string, workflowFile: string): string {
  return `https://github.com/${repo}/actions/workflows/${workflowFile}`;
}

function runPageUrl(repo: string, runId: number): string {
  return `https://github.com/${repo}/actions/runs/${runId}`;
}

export interface EvaluateInstallerBuildInput {
  readonly workflow: InstallerWorkflowSpec;
  readonly runs: readonly InstallerRun[];
  readonly artifacts: readonly InstallerArtifact[];
  readonly mainHeadSha: string | null;
  readonly nowMs: number;
  readonly repo?: string;
}

/**
 * Decides whether one workflow's latest successful run on `main` is fresh or stale.
 *
 * Stale means at least one of: no successful run exists; the current `main` tip is unknown; the
 * run's `head_sha` differs from the `main` tip; an expected artifact is missing from the run; or an
 * expected artifact is flagged `expired` or has an `expires_at` at or before `nowMs`. A newer
 * non-completed run is reported beside the result, plainly, without changing freshness by itself.
 */
export function evaluateInstallerBuild(input: EvaluateInstallerBuildInput): InstallerBuildReport {
  const { workflow, runs, artifacts, mainHeadSha, nowMs } = input;
  const repo = input.repo ?? INSTALLER_REPO;
  const workflowUrl = buildUrl(repo, workflow.workflowFile);
  const sorted = newestFirst(runs);
  const latestSuccess =
    sorted.find((run) => run.status === 'completed' && run.conclusion === 'success') ?? null;
  const activeRuns = sorted.filter((run) => run.status !== 'completed');
  const inProgressRun = latestSuccess
    ? activeRuns.find((run) => isRunNewer(run, latestSuccess)) ?? null
    : activeRuns[0] ?? null;

  if (!latestSuccess) {
    return {
      workflow,
      state: 'stale',
      staleReasons: ['No successful build on main yet.'],
      run: null,
      artifacts: workflow.expectedArtifacts.map((name) => ({
        name,
        state: 'missing',
        sizeInBytes: null,
        expiresAt: null,
      })),
      inProgressRun,
      workflowUrl,
      runUrl: null,
      artifactsUrl: null,
    };
  }

  const byName = new Map<string, InstallerArtifact>();
  for (const artifact of artifacts) {
    if (!byName.has(artifact.name)) byName.set(artifact.name, artifact);
  }

  const staleReasons: string[] = [];
  if (!mainHeadSha) {
    staleReasons.push('Current main tip is unknown, so this build cannot be confirmed fresh.');
  } else if (latestSuccess.headSha !== mainHeadSha) {
    staleReasons.push(
      `Main has moved past this build: built from ${shortSha(
        latestSuccess.headSha
      )}, and main is at ${shortSha(mainHeadSha)}.`
    );
  }

  const artifactViews: InstallerArtifactView[] = workflow.expectedArtifacts.map((name) => {
    const found = byName.get(name);
    if (!found) {
      staleReasons.push(`Missing artifact: ${name}.`);
      return { name, state: 'missing', sizeInBytes: null, expiresAt: null };
    }
    const expiresMs = found.expiresAt ? Date.parse(found.expiresAt) : Number.NaN;
    const expired =
      found.expired || (!Number.isNaN(expiresMs) && expiresMs <= nowMs);
    if (expired) {
      const when = formatUtc(found.expiresAt);
      staleReasons.push(`Expired artifact: ${name}${when ? ` (expired ${when})` : ''}.`);
    }
    return {
      name,
      state: expired ? 'expired' : 'available',
      sizeInBytes: found.sizeInBytes,
      expiresAt: found.expiresAt,
    };
  });

  const runUrl = runPageUrl(repo, latestSuccess.id);
  return {
    workflow,
    state: staleReasons.length === 0 ? 'fresh' : 'stale',
    staleReasons,
    run: latestSuccess,
    artifacts: artifactViews,
    inProgressRun,
    workflowUrl,
    runUrl,
    artifactsUrl: `${runUrl}#artifacts`,
  };
}

function offlineFailure(): InstallerBuildsFailure {
  return {
    ok: false,
    kind: 'offline',
    message: 'Could not check while offline. Connect to the internet and check again.',
    detail: null,
    status: null,
    rateLimitResetMs: null,
  };
}

/** NETWORK-GAIN-LOSS-1-S: bound a stalled GitHub check so the page never spins forever. */
export const INSTALLER_FETCH_TIMEOUT_MS = 10_000;

function timeoutFailure(timeoutMs: number): InstallerBuildsFailure {
  return {
    ok: false,
    kind: 'network',
    message: 'The build list could not be reached from this browser. Check again in a moment.',
    detail: `Timeout: no answer after ${Math.round(timeoutMs / 1000)} seconds.`,
    status: null,
    rateLimitResetMs: null,
  };
}

/** The thrown error's own name and text, for the detail line under the plain message. */
function errorDetail(error: unknown): string | null {
  if (error instanceof Error) {
    const name = error.name || 'Error';
    const message = error.message.trim();
    return message ? `${name}: ${message}` : name;
  }
  const text = typeof error === 'string' ? error.trim() : '';
  return text === '' ? null : text;
}

function failureFromResponse(response: Response, body: unknown): InstallerBuildsFailure {
  const remaining = response.headers.get('x-ratelimit-remaining');
  const resetSeconds = Number(response.headers.get('x-ratelimit-reset') ?? '');
  const retryAfterSeconds = Number(response.headers.get('retry-after') ?? '');
  const rateLimitResetMs =
    Number.isFinite(resetSeconds) && resetSeconds > 0
      ? resetSeconds * 1000
      : Number.isFinite(retryAfterSeconds) && retryAfterSeconds > 0
        ? Date.now() + retryAfterSeconds * 1000
        : null;
  const record = asRecord(body);
  const apiMessage = record ? asString(record.message) ?? '' : '';
  const statusDetail = `HTTP ${response.status}${apiMessage ? ` — ${apiMessage}` : ''}`;
  const rateLimited =
    response.status === 429 ||
    (remaining === '0' && response.status === 403) ||
    /\brate limit\b/i.test(apiMessage) ||
    /\btoo many requests\b/i.test(apiMessage);
  if (rateLimited) {
    return {
      ok: false,
      kind: 'rate-limited',
      message: "GitHub's public rate limit is used up for now.",
      detail: statusDetail,
      status: response.status,
      rateLimitResetMs,
    };
  }
  return {
    ok: false,
    kind: 'http',
    message: `GitHub answered HTTP ${response.status} for the public build list.`,
    detail: statusDetail,
    status: response.status,
    rateLimitResetMs: null,
  };
}

type JsonResult =
  | { readonly ok: true; readonly body: unknown }
  | { readonly ok: false; readonly failure: InstallerBuildsFailure };

async function getPublicJson(
  fetchImpl: typeof fetch,
  url: string,
  signal: AbortSignal | undefined,
  isOffline: () => boolean
): Promise<JsonResult> {
  let response: Response;
  try {
    response = await fetchImpl(url, {
      method: 'GET',
      headers: { Accept: 'application/vnd.github+json' },
      cache: 'no-store',
      signal,
    });
  } catch (error) {
    if (signal?.aborted) throw error;
    // A network or offline failure is the page's plain message, never a silent empty list.
    if (isOffline()) return { ok: false, failure: offlineFailure() };
    // Online and the request threw: the browser blocked or could not make the call. Say just
    // that, with the error name, and never guess that the internet connection is down.
    return {
      ok: false,
      failure: {
        ok: false,
        kind: 'network',
        message: 'The build list could not be reached from this browser. Check again in a moment.',
        detail: errorDetail(error),
        status: null,
        rateLimitResetMs: null,
      },
    };
  }

  let body: unknown = null;
  try {
    const text = await response.text();
    body = text ? JSON.parse(text) : null;
  } catch {
    // A non-JSON error page or truncated answer is reported below as an unreadable response.
    body = null;
  }

  if (!response.ok) return { ok: false, failure: failureFromResponse(response, body) };
  if (body === null) {
    return {
      ok: false,
      failure: {
        ok: false,
        kind: 'bad-response',
        message: 'GitHub returned an answer this page could not read.',
        detail: `HTTP ${response.status}`,
        status: response.status,
        rateLimitResetMs: null,
      },
    };
  }
  return { ok: true, body };
}

export interface FetchInstallerBuildsOptions {
  readonly fetchImpl?: typeof fetch;
  readonly signal?: AbortSignal;
  readonly nowMs?: number;
  readonly repo?: string;
  readonly apiBase?: string;
  readonly isOffline?: () => boolean;
  readonly timeoutMs?: number;
}

function defaultIsOffline(): boolean {
  // NETWORK-GAIN-LOSS-1-T: honour effective connectivity, including Manual Offline Mode.
  return !getEffectiveOnlineStatus();
}

const badResponseFailure = (): InstallerBuildsFailure => ({
  ok: false,
  kind: 'bad-response',
  message: 'GitHub returned an answer this page could not read.',
  detail: null,
  status: null,
  rateLimitResetMs: null,
});

/**
 * Reads the public GitHub API for the newest successful run of both installer workflows on `main`
 * and evaluates each one. Returns a success snapshot or a failure with a plain reason.
 */
export async function fetchInstallerBuilds(
  options: FetchInstallerBuildsOptions = {}
): Promise<InstallerBuildsSnapshot> {
  const repo = options.repo ?? INSTALLER_REPO;
  const apiBase = (options.apiBase ?? INSTALLER_API_BASE).replace(/\/$/, '');
  const fetchImpl = options.fetchImpl ?? (typeof fetch === 'function' ? fetch : undefined);
  const isOffline = options.isOffline ?? defaultIsOffline;
  const parentSignal = options.signal;

  if (isOffline()) return offlineFailure();
  if (!fetchImpl) {
    return {
      ok: false,
      kind: 'network',
      message: 'The build list could not be reached from this browser. Check again in a moment.',
      detail: 'This browser has no fetch function.',
      status: null,
      rateLimitResetMs: null,
    };
  }

  const timeoutMs = options.timeoutMs ?? INSTALLER_FETCH_TIMEOUT_MS;
  const timeoutController = typeof AbortController === 'function' ? new AbortController() : null;
  const signal = timeoutController ? timeoutController.signal : parentSignal;
  const abortOnParent = () => timeoutController?.abort();
  if (parentSignal && timeoutController) {
    if (parentSignal.aborted) timeoutController.abort();
    else parentSignal.addEventListener('abort', abortOnParent);
  }
  let timer: ReturnType<typeof setTimeout> | undefined;

  const readSnapshot = async (): Promise<InstallerBuildsSnapshot> => {
    const mainResult = await getPublicJson(
      fetchImpl,
      `${apiBase}/repos/${repo}/commits/main`,
      signal,
      isOffline
    );
    if (!mainResult.ok) return mainResult.failure;
    const mainHead = parseMainHead(mainResult.body);
    if (!mainHead) return badResponseFailure();

    const runsByWorkflow = await Promise.all(
      INSTALLER_WORKFLOWS.map(async (workflow) => {
        const result = await getPublicJson(
          fetchImpl,
          `${apiBase}/repos/${repo}/actions/workflows/${workflow.workflowFile}/runs?branch=main&per_page=10`,
          signal,
          isOffline
        );
        if (!result.ok) return { ok: false as const, failure: result.failure };
        const runs = parseGitHubRuns(result.body);
        if (!runs) return { ok: false as const, failure: badResponseFailure() };
        return { ok: true as const, workflow, runs };
      })
    );
    for (const entry of runsByWorkflow) {
      if (!entry.ok) return entry.failure;
    }

    const nowMs = options.nowMs ?? Date.now();
    const builds = await Promise.all(
      runsByWorkflow.map(async (entry) => {
        if (!entry.ok) return null;
        const sorted = newestFirst(entry.runs);
        const latestSuccess =
          sorted.find((run) => run.status === 'completed' && run.conclusion === 'success') ?? null;
        let artifacts: InstallerArtifact[] = [];
        if (latestSuccess) {
          const result = await getPublicJson(
            fetchImpl,
            `${apiBase}/repos/${repo}/actions/runs/${latestSuccess.id}/artifacts?per_page=100`,
            signal,
            isOffline
          );
          if (!result.ok) return result;
          const parsed = parseGitHubArtifacts(result.body);
          if (!parsed) return { ok: false as const, failure: badResponseFailure() };
          artifacts = parsed;
        }
        return {
          ok: true as const,
          report: evaluateInstallerBuild({
            workflow: entry.workflow,
            runs: entry.runs,
            artifacts,
            mainHeadSha: mainHead.sha,
            nowMs,
            repo,
          }),
        };
      })
    );

    const reports: InstallerBuildReport[] = [];
    for (const build of builds) {
      if (build === null) continue;
      if (!build.ok) return build.failure;
      reports.push(build.report);
    }

    return {
      ok: true,
      repo,
      fetchedAtMs: nowMs,
      mainHeadSha: mainHead.sha,
      mainHeadDate: mainHead.date,
      builds: reports,
    };
  };

  try {
    return await Promise.race([
      readSnapshot(),
      new Promise<InstallerBuildsSnapshot>((resolve) => {
        timer = setTimeout(() => {
          timeoutController?.abort();
          resolve(isOffline() ? offlineFailure() : timeoutFailure(timeoutMs));
        }, timeoutMs);
      }),
    ]);
  } finally {
    if (timer !== undefined) clearTimeout(timer);
    parentSignal?.removeEventListener('abort', abortOnParent);
  }
}

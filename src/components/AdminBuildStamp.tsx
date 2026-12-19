/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: A small version stamp at the top of Settings. It names the build you are running and says so plainly when the copy you opened is no longer the one on the server.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Admin build stamp (`AdminBuildStamp`).
 *
 * Belongs to the `admin` module: it renders nothing while that module is hidden, because knowing
 * which build is deployed is an operator's question, not a keeper's.
 *
 * How "outdated" is decided without a server:
 * - The running build is the entry module the document booted from —
 *   `script[type="module"][src]`, i.e. `index-<hash>.js` — falling back to `import.meta.url` when
 *   the document names none. It is read from the document rather than from this module because
 *   every screen is its own lazy chunk: `import.meta.url` here would name the Settings chunk and
 *   would call a fresh build stale whenever that chunk's hash changed.
 * - The deployed build comes from `/build.json`, which `buildManifestPlugin()` in `vite.config.ts`
 *   writes on every production build with the entry file name it actually emitted.
 * - The two are compared over the network with `cache: 'no-store'` and a one-time query string on
 *   every check, so neither the installed worker nor the browser cache can answer with an older
 *   copy of `build.json` (UPDATE-CHECK-STALE-1). `build.json` is outside the Workbox precache glob,
 *   and `src/sw.ts` answers it from the network only.
 * - Both the commit and the entry chunk are compared. Many fixes change a lazy chunk without
 *   changing the entry file name; comparing only the entry let a newer deploy read as current.
 * - A manifest with no entry or commit, a failed or blocked request, or a running commit the reader
 *   cannot know all settle as `could-not-check` and show "Could not check". Claiming current without
 *   a comparison is how an old copy talks about itself.
 * - The Reload action clears the old worker and caches and opens a fresh address, so the deployed
 *   build id and build time load into the panel after the reload.
 *
 * Dev server, where there is no build to report: `/build.json` is 404 by design (the manifest
 * plugin only emits it on a production build), so there is no manifest to compare and no entry
 * file to name. The stamp shows the version and the reference `dev`, and adds a trailing
 * "dev server" marker instead of a bare "no build manifest" that would look like a server problem.
 * The reference beside it is the dev module path (`/src/main.tsx`), which `buildReference` renders
 * as `dev`, so the line never prints a path that looks like a build id.
 *
 * States: `current` (running commit and entry match the server's manifest), `outdated` (a different
 * commit or entry is deployed, so a reload applies a newer build), `could-not-check` (no fresh
 * answer from the deploy), `offline` (the device has no network, so no answer can be tried and the
 * app is using the copy already installed), `dev` (no manifest on a dev server, by design),
 * `checking` (request in flight).
 */

import { AlertTriangle, RefreshCw, ShieldCheck } from 'lucide-react';
import { useEffect, useState } from 'react';
import { isAppRouteEnabled, PEDIGREE_APP_CONFIG } from '../app/ModuleHider';
import { isDesktopTauriShell } from '../engine/bridge/desktopBridgeAdapter';
import {
  CLOCK_DRIFT_WARNING_THRESHOLD_MS,
  getEffectiveOnlineStatus,
  recordAcceptedResponseDateSkew,
} from '../app/ports/storageProtection';
import { withFreshReloadMarker } from '../utils/freshShellReload';

type BuildState = 'checking' | 'current' | 'outdated' | 'could-not-check' | 'offline' | 'dev' | 'shell';

export type BuildCheckResult = 'current' | 'outdated' | 'could-not-check' | 'dev';

export interface BuildManifest {
  readonly entry?: unknown;
  readonly builtAt?: unknown;
  /** The commit the served copy came from — the dev server answers with one too. */
  readonly commit?: unknown;
  /** True for the dev server's own manifest: it names a commit, not a deployment. */
  readonly dev?: unknown;
}

/** The commit compiled into this bundle, read at check time so tests can drive it. */
export function runningBuildCommit(): string {
  const stamped = import.meta.env.VITE_BUILD_COMMIT;
  return typeof stamped === 'string' && stamped.trim().length > 0 ? stamped.trim() : 'unknown';
}

function baseName(value: unknown): string {
  if (typeof value !== 'string') return '';
  return (value.trim().split('/').pop() ?? '').split('?')[0];
}

/**
 * Compares the deployed manifest with the running copy. Both the commit and the entry chunk must
 * match and be known before the copy may say `current`; a missing field, an unknown running commit
 * or a manifest that cannot be read is `could-not-check`, never a guess.
 */
export function compareBuildManifest(
  manifest: BuildManifest | null | undefined,
  running: { entry: string; commit: string }
): BuildCheckResult {
  if (!manifest || typeof manifest !== 'object') return 'could-not-check';
  if (manifest.dev === true) return 'dev';
  const deployedEntry = baseName(manifest.entry);
  const deployedCommit = typeof manifest.commit === 'string' ? manifest.commit.trim() : '';
  const runningEntry = baseName(running.entry);
  const runningCommit = running.commit.trim();
  const known = (value: string) => value.length > 0 && value !== 'unknown';
  if (!deployedEntry || !known(deployedCommit) || !known(runningCommit)) return 'could-not-check';
  if (deployedCommit !== runningCommit) return 'outdated';
  if (!runningEntry) return 'could-not-check';
  if (deployedEntry !== runningEntry) return 'outdated';
  return 'current';
}

let buildCheckSequence = 0;

/** A one-time address for the deployed manifest, so no cache can answer with its old copy. */
export function buildJsonCheckUrl(
  stampMs: number = Date.now(),
  baseUrl: string = import.meta.env.BASE_URL || '/'
): string {
  const base = baseUrl.endsWith('/') ? baseUrl : `${baseUrl}/`;
  buildCheckSequence += 1;
  return `${base}build.json?_=${stampMs}-${buildCheckSequence}`;
}

/**
 * The module file this component lives in — the last-resort reference when the document names no entry.
 *
 * It is NOT a build id: each screen is its own lazy chunk, so `import.meta.url` here points at the
 * Settings chunk and changes even when the entry has not. `runningBuildEntry()` reads the document
 * instead, and that is what the stamp compares. `buildReference()` renders a dev module path
 * (`src/main.tsx`) as `dev`, so a dev server that has no document entry still says something
 * instead of printing a path that looks like a build id.
 */
export const RUNNING_BUILD_ENTRY = (import.meta.url.split('/').pop() ?? '').split('?')[0];

/** The entry module the document booted from, e.g. `index-DYPudGxk.js`. */
export function runningBuildEntry(doc: Document | undefined = globalThis.document): string {
  const src = doc?.querySelector('script[type="module"][src]')?.getAttribute('src') ?? '';
  const file = (src.split('/').pop() ?? '').split('?')[0];
  return file || RUNNING_BUILD_ENTRY;
}

/** Short reference number for a build: the hash out of `index-<hash>.js`, else the file name. */
export function buildReference(entry: string): string {
  const base = entry.split('/').pop() ?? entry;
  const hashed = /-([A-Za-z0-9_-]{6,})\.js$/.exec(base);
  if (hashed) return hashed[1];
  // A dev server serves the source module, `/src/main.tsx`, which is a module path and not a
  // build: say so in one word instead of printing a path that looks like a build id. Test the
  // whole entry, not `base`, because splitting the path first leaves `main.tsx` and the
  // directory that proves it came from `src/` is gone.
  return /(?:^|\/)src\/.*\.(?:tsx?|jsx?)$/.test(entry) || /\.(?:tsx?|jsx?)$/.test(base)
    ? 'dev'
    : base.replace(/\.js$/, '');
}

function formatBuiltAt(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(
    date.getHours()
  )}:${pad(date.getMinutes())}`;
}

/**
 * Drops the copies a reload would otherwise keep serving, then opens a fresh address.
 *
 * A plain `location.reload()` is not enough for an out-of-date PWA: the installed service worker
 * answers the navigation from its precache, and the browser HTTP cache can hold `index.html` for
 * minutes. Unregistering the worker and deleting its caches removes the old copy; the `?fresh=`
 * marker gives the next load a new address that the old worker and HTTP cache cannot answer, so
 * the deployed `index.html`, entry chunk and `build.json` load. The new build's worker installs on
 * that load and takes control on install, so the About panel then shows the deployed build id and
 * time. When the device is offline the installed worker and caches are kept, so the cached app
 * shell still opens; the panel says so plainly instead of wiping the only copy.
 */
export const RELOAD_CLEANUP_TIMEOUT_MS = 1_500;
export const RELOAD_BLOCKED_MESSAGE =
  'Could not reload automatically. Use your browser reload button.';
export const RELOAD_OFFLINE_MESSAGE =
  'You are offline. The app stays on the copy already installed. Reconnect and reload to update.';

export async function reloadFromNetwork(): Promise<boolean> {
  // NETWORK-GAIN-LOSS-1-W: never clear the installed worker or caches while offline; they are the
  // only copy of the app the keeper can open until the network returns.
  if (isOfflineNow()) return false;
  const cleanup = (async () => {
    try {
      const registrations = (await navigator.serviceWorker?.getRegistrations?.()) ?? [];
      await Promise.all(registrations.map((registration) => registration.unregister()));
      const cacheNames = (await globalThis.caches?.keys?.()) ?? [];
      await Promise.all(cacheNames.map((name) => globalThis.caches.delete(name)));
    } catch {
      // Storage may be unavailable (private mode, denied permission): reload anyway.
    }
  })();
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    await Promise.race([
      cleanup,
      new Promise<void>((resolve) => {
        timer = setTimeout(resolve, RELOAD_CLEANUP_TIMEOUT_MS);
      }),
    ]);
  } finally {
    if (timer !== undefined) clearTimeout(timer);
  }
  try {
    const href = typeof window !== 'undefined' ? window.location?.href : '';
    const replace = typeof window !== 'undefined' ? window.location?.replace : undefined;
    if (href && typeof replace === 'function') {
      replace.call(window.location, withFreshReloadMarker(href, Date.now()));
      return true;
    }
  } catch {
    // A malformed address or a blocked navigation falls back to a plain reload.
  }
  try {
    if (typeof window !== 'undefined' && typeof window.location?.reload === 'function') {
      window.location.reload();
      return true;
    }
  } catch {
    // Navigation is blocked; the caller shows the fallback reason.
  }
  return false;
}

const SHELL_CLASS =
  'flex flex-wrap items-center gap-x-2 gap-y-1 rounded-xl border px-3 py-1.5 text-[11px] font-mono tabular-nums';
const CLOCK_OFF_SENTENCE =
  'This device\'s clock is off, so this check cannot confirm the app is current.';
const OFFLINE_SENTENCE =
  'Could not check while offline. The app is using the copy already installed. Connect to the internet and check again.';
// NETWORK-GAIN-LOSS-1: a slow or flaky signal must not leave the stamp on `checking…` forever.
const BUILD_CHECK_TIMEOUT_MS = 8_000;

function isOfflineNow(): boolean {
  // NETWORK-GAIN-LOSS-1-T: honour effective connectivity, including Manual Offline Mode.
  return !getEffectiveOnlineStatus();
}

export function AdminBuildStamp() {
  const [state, setState] = useState<BuildState>('checking');
  const [remoteEntry, setRemoteEntry] = useState<string | null>(null);
  const [builtAt, setBuiltAt] = useState<string | null>(null);
  const [remoteCommit, setRemoteCommit] = useState<string | null>(null);
  const [checkingNow, setCheckingNow] = useState(false);
  const [checkedJustNow, setCheckedJustNow] = useState(false);
  const [clockOff, setClockOff] = useState(false);
  const [reloading, setReloading] = useState(false);
  const [reloadError, setReloadError] = useState<string | null>(null);
  const desktopShell = isDesktopTauriShell();
  const [shellUpdateVersion, setShellUpdateVersion] = useState<string | null>(() =>
    typeof document !== 'undefined'
      ? document.documentElement?.dataset?.desktopUpdateVersion || null
      : null
  );

  useEffect(() => {
    if (!desktopShell || typeof window === 'undefined') return;
    const onUpdateState = (event: Event) => {
      const detail = (event as CustomEvent<{ waiting?: boolean; version?: string | null }>).detail;
      setShellUpdateVersion(detail?.waiting && detail.version ? detail.version : null);
    };
    window.addEventListener('pedigree:desktop-update-state', onUpdateState);
    return () => window.removeEventListener('pedigree:desktop-update-state', onUpdateState);
  }, [desktopShell]);

  const handleReload = async () => {
    if (reloading) return;
    setReloading(true);
    setReloadError(null);
    const started = await reloadFromNetwork();
    if (!started) {
      setReloading(false);
      setReloadError(isOfflineNow() ? RELOAD_OFFLINE_MESSAGE : RELOAD_BLOCKED_MESSAGE);
    }
  };

  /**
   * Asks `/build.json` what the server serves and settles the stamp on the answer.
   *
   * IMP-618 B: the same read runs on mount and on the keeper's own press of "Check for update".
   * The press exists because the update notice only lived inside this panel's outdated branch: a
   * keeper who left the screen and came back had no way to ask again. The answer is the existing
   * notice — this is a second way in, not a replacement for it.
   */
  const runCheck = async (options: { manual?: boolean; signal?: AbortSignal } = {}) => {
    const { manual = false, signal } = options;
    if (manual) {
      setCheckingNow(true);
      setCheckedJustNow(false);
    }
    let notFound = false;
    const timeoutController = typeof AbortController === 'function' ? new AbortController() : null;
    const timeoutTimer = timeoutController
      ? setTimeout(() => timeoutController.abort(), BUILD_CHECK_TIMEOUT_MS)
      : null;
    const abortOnParent = () => timeoutController?.abort();
    signal?.addEventListener('abort', abortOnParent);
    const settleOffline = () => {
      setClockOff(false);
      setRemoteEntry(null);
      setBuiltAt(null);
      setRemoteCommit(null);
      setState('offline');
    };
    try {
      // OFF-LINE_UPDATE_CHECK: with no network there is nothing to ask, and a cached manifest
      // cannot prove the copy is current. Say so instead of claiming up to date.
      if (isOfflineNow()) {
        settleOffline();
        return;
      }
      const response = await fetch(buildJsonCheckUrl(), {
        method: 'GET',
        cache: 'no-store',
        signal: timeoutController ? timeoutController.signal : signal,
      });
      if (isOfflineNow()) {
        settleOffline();
        return;
      }
      if (!response.ok) {
        notFound = response.status === 404;
        throw new Error(`build.json ${response.status}`);
      }
      const manifest = (await response.json()) as BuildManifest;
      if (signal?.aborted) return;
      const measuredSkew = recordAcceptedResponseDateSkew(response);
      const measuredClockOff =
        measuredSkew !== null && Math.abs(measuredSkew) >= CLOCK_DRIFT_WARNING_THRESHOLD_MS;
      const result = compareBuildManifest(manifest, {
        entry: runningBuildEntry(),
        commit: runningBuildCommit(),
      });
      if (result === 'dev') {
        // The dev server names the commit it serves; there is no deployment to compare against.
        setClockOff(false);
        setRemoteEntry(null);
        setBuiltAt(formatBuiltAt(manifest.builtAt));
        setRemoteCommit(typeof manifest.commit === 'string' ? manifest.commit.trim() : null);
        setState('dev');
        return;
      }
      if (result === 'could-not-check') {
        // No fresh comparable manifest: say so, and never let an old answer read as current.
        setClockOff(false);
        setRemoteEntry(null);
        setBuiltAt(null);
        setRemoteCommit(null);
        setState('could-not-check');
        return;
      }
      setRemoteEntry(baseName(manifest.entry) || null);
      setBuiltAt(formatBuiltAt(manifest.builtAt));
      setRemoteCommit(typeof manifest.commit === 'string' ? manifest.commit.trim() : null);
      setClockOff(result === 'current' && measuredClockOff);
      setState(result === 'current' && measuredClockOff ? 'could-not-check' : result);
      if (manual && !(result === 'current' && measuredClockOff)) setCheckedJustNow(true);
    } catch {
      // An aborted unmount is not an answer. Only a dev server's own 404 (no build by design) is
      // `dev`; every real failure is "Could not check", never "up to date".
      if (signal?.aborted) return;
      if (import.meta.env.DEV && notFound) {
        setClockOff(false);
        setState('dev');
        return;
      }
      if (isOfflineNow()) {
        settleOffline();
        return;
      }
      setClockOff(false);
      setRemoteEntry(null);
      setBuiltAt(null);
      setRemoteCommit(null);
      setState('could-not-check');
    } finally {
      if (timeoutTimer !== null) clearTimeout(timeoutTimer);
      signal?.removeEventListener('abort', abortOnParent);
      if (manual) setCheckingNow(false);
    }
  };

  useEffect(() => {
    if (!isAppRouteEnabled('admin')) return;
    if (desktopShell) {
      setState('shell');
      return;
    }
    const controller = new AbortController();
    let lastForegroundAt = 0;
    const onForeground = () => {
      if (document.visibilityState === 'hidden') return;
      const now = Date.now();
      if (lastForegroundAt !== 0 && now - lastForegroundAt < 10_000) return;
      lastForegroundAt = now;
      void runCheck({ signal: controller.signal });
    };
    void runCheck({ signal: controller.signal });
    window.addEventListener('focus', onForeground);
    document.addEventListener('visibilitychange', onForeground);
    return () => {
      controller.abort();
      window.removeEventListener('focus', onForeground);
      document.removeEventListener('visibilitychange', onForeground);
    };
  }, [desktopShell]);

  if (!isAppRouteEnabled('admin')) return null;

  const appVersion = PEDIGREE_APP_CONFIG.metadata.appVersion;
  // A dev server is not a deployment: it has a commit and a start time, not an entry hash. It is
  // labelled in the same bar as every other state, so the panel never swaps design under the
  // keeper — the earlier separate dev card used to flash over this one on the way in.
  const isDevServer = state === 'dev';
  const runningEntryFile = runningBuildEntry();
  const runningCommit = runningBuildCommit();
  const runningRef = isDevServer
    ? `${remoteCommit ?? runningCommit}-dev`
    : buildReference(runningEntryFile);

  if (desktopShell || state === 'shell') {
    return (
      <section
        role="status"
        aria-label="Build version"
        className={`${SHELL_CLASS} border-[var(--workspace-border)] bg-[var(--workspace-surface)] text-[var(--workspace-muted)]`}
      >
        <ShieldCheck className="w-3.5 h-3.5 shrink-0 text-[var(--workspace-sage)]" aria-hidden="true" />
        <span className="font-semibold text-[var(--workspace-ink)]">v{appVersion}</span>
        <span aria-hidden="true">·</span>
        <span>build {runningRef}</span>
        <span aria-hidden="true">·</span>
        <span>{runningCommit}</span>
        <span className="opacity-70">
          {shellUpdateVersion
            ? ` · Windows update v${shellUpdateVersion} is ready. Use the update line in the app to install it.`
            : ' · Windows app updates are checked on launch. A signed update shows an update line in the app.'}
        </span>
      </section>
    );
  }

  if (state === 'outdated') {
    const serverRef = remoteEntry ? buildReference(remoteEntry) : 'newer';
    return (
      <section
        role="status"
        aria-label="Build version"
        className={`${SHELL_CLASS} border-[var(--workspace-terracotta)] bg-[var(--workspace-terracotta-tint)] text-[var(--workspace-danger)] justify-between`}
      >
        <span className="inline-flex items-center gap-1.5">
          <AlertTriangle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>
            <strong>A new version is ready. Reload to update.</strong>{' '}
            <span className="opacity-80">
              Running build {runningRef} ({runningCommit}). Server build {serverRef}
              {remoteCommit ? ` (${remoteCommit})` : ''}
              {builtAt ? `, built ${builtAt}` : ''}.
            </span>
            {reloadError && (
              <span role="alert" className="block text-[var(--workspace-danger)]">
                {reloadError}
              </span>
            )}
          </span>
        </span>
        <span className="inline-flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => void runCheck({ manual: true })}
            disabled={checkingNow}
            aria-label="Check for update"
            className="min-h-[28px] px-2 py-0.5 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-surface)] text-[11px] font-semibold text-[var(--workspace-ink)] inline-flex items-center gap-1 disabled:opacity-60"
          >
            <RefreshCw
              className={`w-3 h-3 shrink-0${checkingNow ? ' animate-spin' : ''}`}
              aria-hidden="true"
            />
            <span>{checkingNow ? 'Checking…' : 'Check for update'}</span>
          </button>
          <button
            type="button"
            onClick={() => void handleReload()}
            disabled={reloading}
            className="min-h-[28px] px-2.5 py-0.5 rounded-lg border border-[var(--workspace-terracotta)] bg-[var(--workspace-surface)] text-[11px] font-semibold text-[var(--workspace-ink)] inline-flex items-center gap-1 disabled:opacity-60"
          >
            <RefreshCw className="w-3 h-3 shrink-0" aria-hidden="true" />
            <span>{reloading ? 'Reloading…' : 'Reload'}</span>
          </button>
        </span>
      </section>
    );
  }

  return (
    <section
      role="status"
      aria-label="Build version"
      className={`${SHELL_CLASS} border-[var(--workspace-border)] bg-[var(--workspace-surface)] text-[var(--workspace-muted)]`}
    >
      <ShieldCheck className="w-3.5 h-3.5 shrink-0 text-[var(--workspace-sage)]" aria-hidden="true" />
      <span className="font-semibold text-[var(--workspace-ink)]">v{appVersion}</span>
      <span aria-hidden="true">·</span>
      <span>build {runningRef}</span>
      <span aria-hidden="true">·</span>
      <span>{isDevServer ? 'dev server, not a deployed build' : runningCommit}</span>
      {builtAt ? (
        <>
          <span aria-hidden="true">·</span>
          <span>
            {isDevServer ? 'started' : 'built'} {builtAt}
          </span>
        </>
      ) : null}
      {state === 'current' && <span className="text-[var(--workspace-sage)]">· up to date</span>}
      {state === 'could-not-check' && (
        <span className="opacity-70">
          · {clockOff ? CLOCK_OFF_SENTENCE : 'Could not check'}
        </span>
      )}
      {state === 'offline' && (
        <span className="opacity-70">· {OFFLINE_SENTENCE}</span>
      )}
      {state === 'checking' && <span className="opacity-70">· checking…</span>}
      {checkedJustNow && state === 'current' && (
        <span className="opacity-70">· checked just now</span>
      )}
      {/* IMP-618 B: always here, in every state, so a keeper can always ask the server. */}
      <button
        type="button"
        onClick={() => void runCheck({ manual: true })}
        disabled={checkingNow}
        aria-label="Check for update"
        className="ml-auto min-h-[28px] px-2 py-0.5 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-surface)] text-[11px] font-semibold text-[var(--workspace-ink)] inline-flex items-center gap-1 disabled:opacity-60"
      >
        <RefreshCw
          className={`w-3 h-3 shrink-0${checkingNow ? ' animate-spin' : ''}`}
          aria-hidden="true"
        />
        <span>{checkingNow ? 'Checking…' : 'Check for update'}</span>
      </button>
    </section>
  );
}

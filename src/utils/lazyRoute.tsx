/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Loads each screen only when it is opened, so startup stays light.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Route-level code splitting helpers (`lazyNamedRoute`, `RouteLoadingFallback`,
 * and `RouteErrorBoundary`) to reduce startup JS parse/compile memory on mobile devices
 * while keeping chunk-fetch failures recoverable offline and online.
 */

import { AlertTriangle, Home, RefreshCw, RotateCcw } from 'lucide-react';
import React from 'react';
import {
  type ShellBuildStatus,
  clearFreshReloadPending,
  detectStaleShell,
  freshReloadPending,
  freshShellReloadUrl,
  getStaleShellStatus,
  markFreshReloadPending,
  markShellStale,
  stripFreshReloadMarker,
} from './staleShell';

type NamedModule = Record<string, unknown>;

const DEFAULT_CHUNK_RELOAD_SESSION_KEY = 'app_chunk_reload_ts';
const DEFAULT_PENDING_BOOT_SESSION_KEY = 'app_pending_boot_ts';
const DEFAULT_CHUNK_RELOAD_COOLDOWN_MS = 15_000;

interface LazyRouteDiagnosticEntry {
  level: 'info' | 'warn' | 'error';
  category: 'runtime';
  message: string;
  error?: unknown;
}

export interface ChunkReloadOptions {
  reloadSessionKey?: string;
  pendingBootSessionKey?: string;
  cooldownMs?: number;
  onDiagnosticEvent?: (entry: LazyRouteDiagnosticEntry) => void;
  onCleanSessionExit?: () => void;
  onReactCrash?: (error: Error, componentStack: string) => void;
  /**
   * Runs before the one-time chunk reload, capped at `BEFORE_RELOAD_CAP_MS`.
   *
   * A missing chunk usually means this page is running an older build than the origin — a service
   * worker still serving the previous precache after a deploy. Reloading alone re-reads that same
   * stale index, so the retry fails the same way; the host wires this to the PWA updater's
   * `registration.update()` so the reload lands on the build that actually still has the chunk.
   */
  onBeforeReload?: () => void | Promise<unknown>;
  /**
   * The one action that fixes a missing route chunk: reload onto the new shell through the app's own
   * updater (the same path the "Update ready" card takes). It purges the old build's precache and
   * asks the waiting worker to take over. Absent in a host with no updater, where reload is enough.
   */
  onApplyUpdate?: () => void | Promise<unknown>;
  /**
   * Asks the service worker to drop the precache this shell would answer from, and to install the
   * build the origin serves now (IMP-618 A). Runs before the one recovery reload, capped like the
   * other pre-reload asks.
   */
  onRefreshPrecache?: () => void | Promise<unknown>;
  /**
   * Host connectivity check for the stale-shell fetch (Manual Offline Mode, OFFLINE-NET-2).
   * Defaults to true, so a host with no check keeps the same `/build.json` probe as before.
   */
  isOnline?: () => boolean;
}

const noopDiagnostic = (_entry: LazyRouteDiagnosticEntry): void => {};
const noopCleanExit = (): void => {};
const noopReactCrash = (_error: Error, _componentStack: string): void => {};
const noopApplyUpdate = (): void => {};

/** How long the pre-reload update check may take before the reload goes ahead anyway. */
const BEFORE_RELOAD_CAP_MS = 1_500;

/** How long the worker may take to drop its precache before the one recovery reload goes ahead. */
const FRESH_RECOVERY_CAP_MS = 1_500;

/**
 * The one recovery a failed route chunk is allowed (IMP-618 A).
 *
 * Retrying the same file cannot help: this shell's manifest names a chunk the deploy removed. The
 * page marks itself stale, asks the service worker for a fresh precache, and reloads once to the
 * same address plus `?fresh=<ms>`, which the worker answers from the network and never from the old
 * precache. A copy that has already spent that reload keeps the calm notice instead of looping, and
 * a deep link into the failing screen recovers exactly like the landing page does.
 */
function recoverFreshShellOnce(routeLabel: string, options?: ChunkReloadOptions): boolean {
  if (typeof window === 'undefined' || !window.location) return false;
  if (freshReloadPending()) return false;
  markShellStale();
  // Offline, the precache is the only copy of the app this device holds. Reloading to `?fresh=`
  // would skip that copy, fail at the network, and replace the notice with "Page not found".
  // Keep the notice on screen instead and leave the precache untouched until the network is back.
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    activeChunkReloadDefaults.onDiagnosticEvent({
      level: 'warn',
      category: 'runtime',
      message: `Corrective action: app copy is stale (${routeLabel}); offline, keeping the refresh notice on screen until the network is back.`,
    });
    return false;
  }
  markFreshReloadPending();

  const refresh = options?.onRefreshPrecache ?? activeChunkReloadDefaults.onRefreshPrecache;
  activeChunkReloadDefaults.onDiagnosticEvent({
    level: 'warn',
    category: 'runtime',
    message: `Corrective action: app copy is stale (${routeLabel}); refreshing the service worker precache before one reload.`,
  });

  const go = (): void => {
    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      clearFreshReloadPending();
      return;
    }
    activeChunkReloadDefaults.onCleanSessionExit();
    const href = typeof window.location.href === 'string' ? window.location.href : '';
    const replace = window.location.replace;
    if (href && typeof replace === 'function') {
      replace.call(window.location, freshShellReloadUrl(href));
      return;
    }
    if (typeof window.location.reload === 'function') window.location.reload();
  };
  const cap = new Promise<void>((resolve) => {
    setTimeout(resolve, FRESH_RECOVERY_CAP_MS);
  });
  void Promise.race([Promise.resolve().then(refresh).catch(() => undefined), cap]).then(go);
  return true;
}

/** Clears the spent reload and its address marker once a route finally loads. */
function finishFreshRecovery(): void {
  clearFreshReloadPending();
  if (typeof window === 'undefined' || typeof window.location?.href !== 'string') return;
  const stripped = stripFreshReloadMarker(window.location.href);
  if (!stripped || typeof window.history?.replaceState !== 'function') return;
  try {
    window.history.replaceState(null, '', stripped);
  } catch {
    // Cross-origin stub or a blocked history API: the address keeps its query, which is harmless.
  }
}

type ActiveChunkReloadDefaults = Required<Omit<ChunkReloadOptions, 'isOnline'>> &
  Pick<ChunkReloadOptions, 'isOnline'>;

const INITIAL_CHUNK_RELOAD_DEFAULTS: ActiveChunkReloadDefaults = {
  reloadSessionKey: DEFAULT_CHUNK_RELOAD_SESSION_KEY,
  pendingBootSessionKey: DEFAULT_PENDING_BOOT_SESSION_KEY,
  cooldownMs: DEFAULT_CHUNK_RELOAD_COOLDOWN_MS,
  onDiagnosticEvent: noopDiagnostic,
  onCleanSessionExit: noopCleanExit,
  onReactCrash: noopReactCrash,
  onBeforeReload: undefined as unknown as () => void | Promise<unknown>,
  onApplyUpdate: noopApplyUpdate,
  onRefreshPrecache: noopApplyUpdate,
};

let activeChunkReloadDefaults: ActiveChunkReloadDefaults = { ...INITIAL_CHUNK_RELOAD_DEFAULTS };

export function configureLazyRouteDefaults(overrides: ChunkReloadOptions): void {
  activeChunkReloadDefaults = {
    ...activeChunkReloadDefaults,
    ...overrides,
    reloadSessionKey: overrides.reloadSessionKey || activeChunkReloadDefaults.reloadSessionKey,
    pendingBootSessionKey:
      overrides.pendingBootSessionKey || activeChunkReloadDefaults.pendingBootSessionKey,
    cooldownMs: Number.isFinite(overrides.cooldownMs)
      ? Math.max(0, overrides.cooldownMs as number)
      : activeChunkReloadDefaults.cooldownMs,
    onDiagnosticEvent: overrides.onDiagnosticEvent ?? activeChunkReloadDefaults.onDiagnosticEvent,
    onCleanSessionExit:
      overrides.onCleanSessionExit ?? activeChunkReloadDefaults.onCleanSessionExit,
    onReactCrash: overrides.onReactCrash ?? activeChunkReloadDefaults.onReactCrash,
    onBeforeReload: overrides.onBeforeReload ?? activeChunkReloadDefaults.onBeforeReload,
    onApplyUpdate: overrides.onApplyUpdate ?? activeChunkReloadDefaults.onApplyUpdate,
    onRefreshPrecache: overrides.onRefreshPrecache ?? activeChunkReloadDefaults.onRefreshPrecache,
  };
}

export function resetLazyRouteDefaults(): void {
  activeChunkReloadDefaults = { ...INITIAL_CHUNK_RELOAD_DEFAULTS };
}

export function isRecoverableChunkError(err: unknown): boolean {
  const message =
    err instanceof Error ? err.message : typeof err === 'string' ? err : String(err ?? '');
  return /outdated optimize dep|failed to fetch dynamically imported module|importing a module script failed|error loading dynamically imported module|loading chunk|loading css chunk|chunkloaderror|\b504\b/i.test(
    message
  );
}

/**
 * What a route chunk failure leaves the loader as (defect IMP-618).
 *
 * The browser's own `TypeError: Failed to fetch dynamically imported module: …` used to reach the
 * React crash boundary, which logged a render crash and showed its red panel. This type carries the
 * file name and the reason in words a keeper can act on, and the boundary renders it as a quiet
 * notice with one reload, never as a crash.
 */
export class RouteChunkError extends Error {
  readonly routeLabel: string;
  readonly fileName: string;
  readonly staleShell: boolean;

  constructor(routeLabel: string, fileName: string, staleShell: boolean) {
    super(routeChunkSentence({ routeLabel, fileName, staleShell }));
    this.name = 'RouteChunkError';
    this.routeLabel = routeLabel;
    this.fileName = fileName;
    this.staleShell = staleShell;
  }
}

/** The file name out of the browser's chunk error, with the route label as an honest fallback. */
export function extractChunkFileName(error: unknown, fallback: string): string {
  const message =
    error instanceof Error ? error.message : typeof error === 'string' ? error : String(error ?? '');
  const fromImport =
    /dynamically imported module:\s*(\S+)/i.exec(message) ??
    /module script failed:?\s*(\S+)/i.exec(message);
  if (fromImport) {
    // Safari ends with `Importing a module script failed.` with no file name. The trailing full
    // stop is sentence punctuation, not the file name, so strip it before choosing the fallback.
    const token = fromImport[1].split('?')[0].replace(/[.,;:!?]+$/, '');
    const file = (token.split('/').pop() ?? '').trim();
    if (file && /[A-Za-z0-9]/.test(file)) return file;
  }
  const fromChunk = /loading (?:css )?chunk[\s"']*([\w.-]+)["']?\s*failed/i.exec(message);
  if (fromChunk) return fromChunk[1];
  return `${fallback} screen`;
}

/** The keeper's plain sentence: what happened, which file, the one action, and their records are safe. */
export function routeChunkSentence(input: {
  routeLabel: string;
  fileName: string;
  staleShell: boolean;
}): string {
  const cause = input.staleShell
    ? 'This screen could not load because the app has been updated since this copy was opened.'
    : 'This screen could not load because a file it needs did not download.';
  const fileName = input.fileName.trim();
  const namesScreenFallback =
    fileName.length === 0 ||
    fileName === '.' ||
    fileName === `${input.routeLabel} screen` ||
    !/[A-Za-z0-9]/.test(fileName);
  const missing = namesScreenFallback ? `the ${input.routeLabel} screen file` : fileName;
  return `${cause} It could not fetch ${missing}, which the new version replaced. Connect to the internet, then reload to get the new version. Your records are safe.`;
}

/** Routes already proven unloadable in this page, so the same missing file is never fetched again. */
const failedRouteChunks = new Set<string>();

export function resetFailedRouteChunksForTests(): void {
  failedRouteChunks.clear();
}

export function attemptOneTimeChunkReload(
  routeLabel: string,
  options?: ChunkReloadOptions
): boolean {
  if (typeof window === 'undefined' || typeof window.location?.reload !== 'function') {
    return false;
  }
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return false;
  }
  const reloadKey = options?.reloadSessionKey || activeChunkReloadDefaults.reloadSessionKey;
  const pendingBootKey =
    options?.pendingBootSessionKey || activeChunkReloadDefaults.pendingBootSessionKey;
  const cooldownMs =
    typeof options?.cooldownMs === 'number' && Number.isFinite(options.cooldownMs)
      ? Math.max(0, options.cooldownMs)
      : activeChunkReloadDefaults.cooldownMs;
  const onCleanExit = options?.onCleanSessionExit ?? activeChunkReloadDefaults.onCleanSessionExit;
  const onDiagnostic = options?.onDiagnosticEvent ?? activeChunkReloadDefaults.onDiagnosticEvent;

  try {
    const now = Date.now();
    const rawPrev = window.sessionStorage?.getItem(reloadKey);
    const prevTs = rawPrev ? Number(rawPrev) : 0;
    if (Number.isFinite(prevTs) && prevTs > 0 && now - prevTs < cooldownMs) {
      return false;
    }
    window.sessionStorage?.setItem(reloadKey, String(now));
    window.sessionStorage?.removeItem(pendingBootKey);
  } catch {
    // Capability probe: blocked sessionStorage disables reload-loop guard.
    return false;
  }

  const onBeforeReload = options?.onBeforeReload ?? activeChunkReloadDefaults.onBeforeReload;
  const reload = (): void => {
    onCleanExit();
    onDiagnostic({
      level: 'warn',
      category: 'runtime',
      message: `Corrective action: Reloading app once to refresh outdated module chunk for "${routeLabel}".`,
    });
    window.location.reload();
  };

  if (onBeforeReload) {
    // Ask for a fresh worker first, but never hang the reload on it: the cap is what keeps a slow
    // or offline update check from turning a recoverable screen into a frozen one.
    const cap = new Promise<void>((resolve) => {
      setTimeout(resolve, BEFORE_RELOAD_CAP_MS);
    });
    void Promise.race([Promise.resolve().then(onBeforeReload).catch(() => undefined), cap]).then(
      reload
    );
    return true;
  }

  reload();
  return true;
}

export async function loadWithSingleRetry<T extends NamedModule, TProps = Record<string, never>>(
  loader: () => Promise<T>,
  exportName: string,
  routeLabel: string,
  retryDelayMs = 250
): Promise<{ default: React.ComponentType<TProps> }> {
  const routeKey = `${routeLabel}::${exportName}`;
  // IMP-618: a route whose file is already proven gone is not fetched again. One retry is allowed;
  // a loop is not, and neither is a second round trip for an answer the page already holds.
  if (failedRouteChunks.has(routeKey)) {
    throw new RouteChunkError(routeLabel, `${routeLabel} screen`, getStaleShellStatus() === 'stale');
  }

  // The stale-shell question is asked as the route opens, before the chunk can fail — not on boot,
  // which has no screen to be stale on and would make every launch wait on `/build.json`. The answer
  // is memoised for the life of the page, so a route opened later costs nothing. Manual Offline Mode
  // holds the check through the host's existing connectivity check (OFFLINE-NET-2).
  const shellDetection =
    activeChunkReloadDefaults.isOnline && !activeChunkReloadDefaults.isOnline()
      ? Promise.resolve('unknown' as ShellBuildStatus)
      : detectStaleShell();

  try {
    const mod = await loader();
    const resolved = mod[exportName];
    if (!resolved) {
      throw new Error(`Route module "${routeLabel}" did not export "${exportName}".`);
    }
    // The route loaded on this copy: the recovery reload (if this page was on one) is finished.
    finishFreshRecovery();
    return { default: resolved as React.ComponentType<TProps> };
  } catch (firstErr) {
    const fileName = extractChunkFileName(firstErr, routeLabel);
    const chunkFailure = isRecoverableChunkError(firstErr);
    if (chunkFailure) {
      // Settle the load-time check before deciding whether a retry can help; cap it so a slow or
      // offline origin never delays the keeper's screen behind a network round trip.
      await Promise.race([
        shellDetection.catch(() => 'unknown'),
        new Promise<void>((resolve) => {
          setTimeout(resolve, BEFORE_RELOAD_CAP_MS);
        }),
      ]);
    }
    activeChunkReloadDefaults.onDiagnosticEvent({
      level: 'warn',
      category: 'runtime',
      message: `Lazy route chunk load retry for "${routeLabel}"`,
      error: firstErr,
    });

    // The load-time check already said this shell is behind the origin: the same name cannot come
    // back, so the retry is skipped and the keeper is offered the reload instead.
    if (chunkFailure && getStaleShellStatus() === 'stale') {
      failedRouteChunks.add(routeKey);
      markShellStale();
      recoverFreshShellOnce(routeLabel);
      throw new RouteChunkError(routeLabel, fileName, true);
    }

    if (retryDelayMs > 0) {
      await new Promise<void>((resolve) => {
        setTimeout(resolve, retryDelayMs);
      });
    }
    try {
      const mod = await loader();
      const resolved = mod[exportName];
      if (!resolved) {
        throw new Error(`Route module "${routeLabel}" did not export "${exportName}".`);
      }
      activeChunkReloadDefaults.onDiagnosticEvent({
        level: 'info',
        category: 'runtime',
        message: `Corrective action: Recovered lazy route chunk "${routeLabel}" on automatic retry.`,
      });
      return { default: resolved as React.ComponentType<TProps> };
    } catch (retryErr) {
      activeChunkReloadDefaults.onDiagnosticEvent({
        level: 'error',
        category: 'runtime',
        message: `Lazy route chunk "${routeLabel}" failed after retry`,
        error: retryErr,
      });
      if (isRecoverableChunkError(retryErr)) {
        const missingFile = extractChunkFileName(retryErr, routeLabel);
        failedRouteChunks.add(routeKey);
        markShellStale();
        // IMP-618 A: the retry proved the file is gone, so retrying again is pointless. Mark the
        // shell stale, ask the worker for a fresh precache and reload once with a marker; the
        // typed error below is what the keeper sees if that reload is already spent.
        recoverFreshShellOnce(routeLabel);
        throw new RouteChunkError(routeLabel, missingFile, true);
      }
      throw retryErr;
    }
  }
}

export function lazyNamedRoute<TProps>(
  loader: () => Promise<NamedModule>,
  exportName: string,
  routeLabel: string
): React.LazyExoticComponent<React.ComponentType<TProps>> {
  return React.lazy(() => loadWithSingleRetry<NamedModule, TProps>(loader, exportName, routeLabel));
}

export function RouteLoadingFallback({ label }: { label: string }) {
  return (
    <section
      role="status"
      aria-live="polite"
      aria-label={`Loading ${label}`}
      className="bg-[var(--ui-surface)] border border-[var(--ui-border)] rounded-2xl p-6 space-y-4"
    >
      <div className="flex items-center justify-between gap-3">
        <div className="h-5 w-48 rounded-lg bg-[var(--ui-subtle)] animate-pulse" />
        <div className="h-4 w-24 rounded-lg bg-[var(--ui-subtle)] animate-pulse" />
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="h-20 rounded-xl bg-[var(--ui-subtle)] animate-pulse" />
        <div className="h-20 rounded-xl bg-[var(--ui-subtle)] animate-pulse" />
        <div className="h-20 rounded-xl bg-[var(--ui-subtle)] animate-pulse" />
      </div>
      <p className="text-xs text-[var(--ui-muted)]">Loading {label}…</p>
    </section>
  );
}

/**
 * The one action a stale chunk offers: hand the reload to the app's updater, then reload, capped so a
 * slow update check can never leave the keeper on a notice with a dead button.
 */
function applyUpdateThenReload(): void {
  if (typeof window === 'undefined' || typeof window.location?.reload !== 'function') return;
  activeChunkReloadDefaults.onCleanSessionExit();
  // Offline, the updater must not swap workers or clear the precache this device still needs.
  // A plain reload reopens the cached shell; the notice returns if the screen still cannot load.
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    window.location.reload();
    return;
  }
  const apply = activeChunkReloadDefaults.onApplyUpdate;
  const reload = (): void => {
    window.location.reload();
  };
  const cap = new Promise<void>((resolve) => {
    setTimeout(resolve, BEFORE_RELOAD_CAP_MS);
  });
  void Promise.race([Promise.resolve().then(apply).catch(() => undefined), cap]).then(reload);
}

interface RouteErrorBoundaryProps {
  routeKey: string;
  routeLabel: string;
  onNavigateHome?: () => void;
  homeButtonLabel?: string;
  children: React.ReactNode;
}

interface RouteErrorBoundaryState {
  hasError: boolean;
  error: Error | null;
  retryNonce: number;
  /** The route this boundary last rendered; a change clears a caught error on the next render. */
  routeKey: string;
}

export class RouteErrorBoundary extends React.Component<
  RouteErrorBoundaryProps,
  RouteErrorBoundaryState
> {
  constructor(props: RouteErrorBoundaryProps) {
    super(props);
    this.state = {
      hasError: false,
      error: null,
      retryNonce: 0,
      routeKey: props.routeKey,
    };
  }

  static getDerivedStateFromError(error: Error): Partial<RouteErrorBoundaryState> {
    return {
      hasError: true,
      error,
    };
  }

  static getDerivedStateFromProps(
    props: RouteErrorBoundaryProps,
    state: RouteErrorBoundaryState,
  ): Partial<RouteErrorBoundaryState> | null {
    if (state.routeKey === props.routeKey) return null;
    return { routeKey: props.routeKey, hasError: false, error: null };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo): void {
    // A missing route chunk is a deploy fact, not a React render crash: recording it as a crash put
    // `FATAL [react]` in front of the keeper for a screen that only needed a reload (IMP-618).
    if (error instanceof RouteChunkError) {
      activeChunkReloadDefaults.onDiagnosticEvent({
        level: 'warn',
        category: 'runtime',
        message: `Route "${this.props.routeLabel}" needs a reload: ${error.fileName} is not in this shell's build`,
        error,
      });
      return;
    }
    activeChunkReloadDefaults.onReactCrash(error, info.componentStack || '');
  }

  render(): React.ReactNode {
    if (!this.state.hasError) {
      return <React.Fragment key={this.state.retryNonce}>{this.props.children}</React.Fragment>;
    }

    if (this.state.error instanceof RouteChunkError) {
      const chunkError = this.state.error;
      return (
        <section
          role="status"
          aria-live="polite"
          className="bg-[var(--ui-surface)] border border-[var(--ui-border)] rounded-2xl p-6 space-y-4"
        >
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-[var(--ui-subtle)] border border-[var(--ui-border)] flex items-center justify-center shrink-0">
              <RefreshCw className="w-5 h-5 text-[var(--ui-muted)]" aria-hidden="true" />
            </div>
            <div className="space-y-1 min-w-0">
              <h2 className="font-display text-lg font-semibold">
                {this.props.routeLabel} could not open
              </h2>
              <p className="text-xs text-[var(--ui-muted)]">{chunkError.message}</p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={applyUpdateThenReload}
              className="min-h-[40px] px-4 py-2 rounded-xl bg-[var(--ui-primary)] text-[var(--ui-on-primary)] text-xs font-semibold inline-flex items-center gap-1.5"
            >
              <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
              Reload to update
            </button>
            {this.props.onNavigateHome && (
              <button
                type="button"
                onClick={() => {
                  this.setState({ hasError: false, error: null });
                  this.props.onNavigateHome?.();
                }}
                className="min-h-[40px] px-4 py-2 rounded-xl border border-[var(--ui-border)] text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-[var(--ui-subtle)]"
              >
                <Home className="w-3.5 h-3.5" aria-hidden="true" />
                {this.props.homeButtonLabel ?? 'Back to Home'}
              </button>
            )}
          </div>
        </section>
      );
    }

    const message = this.state.error?.message || 'Unable to load this screen.';
    const looksLikeChunkFailure = isRecoverableChunkError(this.state.error);

    return (
      <section
        role="alert"
        className="bg-[var(--ui-surface)] border border-[var(--ui-accent)] rounded-2xl p-6 space-y-4"
      >
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-[var(--ui-accent-tint)] border border-[var(--ui-accent)] flex items-center justify-center shrink-0">
            <AlertTriangle className="w-5 h-5 text-[var(--ui-accent)]" aria-hidden="true" />
          </div>
          <div className="space-y-1 min-w-0">
            <h2 className="font-display text-lg font-semibold">
              Could not open {this.props.routeLabel}
            </h2>
            <p className="text-xs text-[var(--ui-muted)]">
              {looksLikeChunkFailure
                ? 'This screen module did not finish loading (often due to an offline connection before caching or a fresh app update). Your saved offline database is intact.'
                : 'An unexpected error interrupted this screen. Your saved offline database remains safe.'}
            </p>
            <p className="text-[11px] font-mono text-[var(--ui-danger)] break-words pt-1">
              {message}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => {
              if (looksLikeChunkFailure && typeof window !== 'undefined') {
                activeChunkReloadDefaults.onCleanSessionExit();
                window.location.reload();
                return;
              }
              this.setState((prev) => ({
                hasError: false,
                error: null,
                retryNonce: prev.retryNonce + 1,
              }));
            }}
            className="min-h-[40px] px-4 py-2 rounded-xl bg-[var(--ui-primary)] text-[var(--ui-on-primary)] text-xs font-semibold inline-flex items-center gap-1.5"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            Retry Screen
          </button>
          {this.props.onNavigateHome && (
            <button
              type="button"
              onClick={() => {
                this.setState({ hasError: false, error: null });
                this.props.onNavigateHome?.();
              }}
              className="min-h-[40px] px-4 py-2 rounded-xl border border-[var(--ui-border)] text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-[var(--ui-subtle)]"
            >
              <Home className="w-3.5 h-3.5" aria-hidden="true" />
              {this.props.homeButtonLabel ?? 'Back to Home'}
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              activeChunkReloadDefaults.onCleanSessionExit();
              window.location.reload();
            }}
            className="min-h-[40px] px-4 py-2 rounded-xl border border-[var(--ui-border)] text-xs font-medium inline-flex items-center gap-1.5 hover:bg-[var(--ui-subtle)]"
          >
            <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
            Reload App
          </button>
        </div>
      </section>
    );
  }
}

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
import { KeeperActionField } from './keeperActionField';
import {
  DEFAULT_FRESH_RELOAD_STORAGE_KEY,
  freshReloadNowMs,
  withFreshReloadMarker,
} from './freshShellReload';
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

const CN0 = 'text-(--ui-muted)';
const CN1 = 'animate-pulse';
const CN2 = 'font-semibold';
const CN3 = 'items-center';
const CN4 = 'min-h-[40px]';

const CL0 = 'border-(--ui-border)';
const CL1 = 'bg-(--ui-subtle)';
const CB0 = `bg-(--ui-surface) border ${CL0} rounded-2xl p-6 space-y-4`;
const CB1 = `${CN4} px-4 py-2 rounded-xl bg-(--ui-primary) text-(--ui-on-primary) text-xs ${CN2} inline-flex ${CN3} gap-1.5`;
const CB2 = `${CN4} px-4 py-2 rounded-xl border ${CL0} text-xs ${CN2} inline-flex ${CN3} gap-1.5 hover:bg-(--ui-subtle)`;

type NamedModule = Record<string, unknown>;

const DEFAULT_CHUNK_RELOAD_SESSION_KEY = 'app_chunk_reload_ts';
const DEFAULT_PENDING_BOOT_SESSION_KEY = 'app_pending_boot_ts';
const DEFAULT_CHUNK_RELOAD_COOLDOWN_MS = 15_000;

/** Refusal when a route module loads but lacks the export the route asks for. */
function missingRouteExportMessage(routeLabel: string, exportName: string): string {
  return `Route module "${routeLabel}" did not export "${exportName}".`;
}

interface LazyRouteDiagnosticEntry {
  level: 'info' | 'warn' | 'error';
  category: 'runtime';
  message: string;
  error?: unknown;
}

interface ChunkReloadOptions {
  reloadSessionKey?: string;
  pendingBootSessionKey?: string;
  /** Session key for the one recovery reload marker; the app supplies its branded key. */
  freshReloadStorageKey?: string;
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
  if (freshReloadPending(freshReloadNowMs(), activeChunkReloadDefaults.freshReloadStorageKey)) {
    return false;
  }
  markShellStale();
  markFreshReloadPending(freshReloadNowMs(), activeChunkReloadDefaults.freshReloadStorageKey);

  const refresh = options?.onRefreshPrecache ?? activeChunkReloadDefaults.onRefreshPrecache;
  activeChunkReloadDefaults.onDiagnosticEvent({
    level: 'warn',
    category: 'runtime',
    message: `Refreshing stale precache (${routeLabel}).`,
  });

  const go = (): void => {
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
  clearFreshReloadPending(activeChunkReloadDefaults.freshReloadStorageKey);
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
  freshReloadStorageKey: DEFAULT_FRESH_RELOAD_STORAGE_KEY,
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
    freshReloadStorageKey:
      overrides.freshReloadStorageKey || activeChunkReloadDefaults.freshReloadStorageKey,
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
    /module script failed:?\s*([^\s.]\S*)/i.exec(message);
  if (fromImport) {
    const file = (fromImport[1].split('?')[0].split('/').pop() ?? '').trim();
    if (file) return file;
  }
  const fromChunk = /loading (?:css )?chunk[\s"']*([\w.-]+)["']?\s*failed/i.exec(message);
  if (fromChunk) return fromChunk[1];
  return `the ${fallback} screen file`;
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
  return `${cause} It could not fetch ${input.fileName}, which the new version replaced. Connect to the internet, then reload to get the new version. Your records are safe.`;
}

/** Routes already proven unloadable in this page, so the same missing file is never fetched again. */
const failedRouteChunks = new Set<string>();

export function resetFailedRouteChunksForTests(): void {
  failedRouteChunks.clear();
}

/** Lets an explicit Try again press request a failed panel chunk once more. */
export function allowRouteChunkRetry(routeLabel: string, exportName: string): void {
  failedRouteChunks.delete(`${routeLabel}::${exportName}`);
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
      message: `Reloading for outdated chunk "${routeLabel}".`,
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
    throw new RouteChunkError(routeLabel, `the ${routeLabel} screen file`, getStaleShellStatus() === 'stale');
  }

  // The stale-shell question is asked as the route opens, before the chunk can fail — not on boot,
  // which has no screen to be stale on and would make every launch wait on `/build.json`. The answer
  // is memoised for the life of the page, so a route opened later costs nothing. Manual Offline Mode
  // holds the check through the host's existing connectivity check (OFFLINE-NET-2).
  const online = !activeChunkReloadDefaults.isOnline || activeChunkReloadDefaults.isOnline();
  const shellDetection = online
    ? detectStaleShell()
    : Promise.resolve('unknown' as ShellBuildStatus);

  try {
    const mod = await loader();
    const resolved = mod[exportName];
    if (!resolved) {
      throw new Error(missingRouteExportMessage(routeLabel, exportName));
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
      message: `Chunk retry: "${routeLabel}"`,
      error: firstErr,
    });

    // The load-time check already said this shell is behind the origin: the same name cannot come
    // back, so the retry is skipped and the keeper is offered the reload instead.
    if (chunkFailure && getStaleShellStatus() === 'stale') {
      failedRouteChunks.add(routeKey);
      markShellStale();
      // Offline, keep the refresh notice and the precache: `?fresh=` would hit the network and 404.
      if (online) recoverFreshShellOnce(routeLabel);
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
        throw new Error(missingRouteExportMessage(routeLabel, exportName));
      }
      activeChunkReloadDefaults.onDiagnosticEvent({
        level: 'info',
        category: 'runtime',
        message: `Recovered route chunk "${routeLabel}".`,
      });
      return { default: resolved as React.ComponentType<TProps> };
    } catch (retryErr) {
      activeChunkReloadDefaults.onDiagnosticEvent({
        level: 'error',
        category: 'runtime',
        message: `Chunk "${routeLabel}" failed`,
        error: retryErr,
      });
      if (isRecoverableChunkError(retryErr)) {
        const missingFile = extractChunkFileName(retryErr, routeLabel);
        failedRouteChunks.add(routeKey);
        markShellStale();
        // IMP-618 A: the retry proved the file is gone, so retrying again is pointless. Mark the
        // shell stale, ask the worker for a fresh precache and reload once with a marker; the
        // typed error below is what the keeper sees if that reload is already spent.
        if (online) recoverFreshShellOnce(routeLabel);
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

const InlineChunkRetryContext = React.createContext(0);
const retryableLazyCache = new WeakMap<object, Map<number, unknown>>();

function cachedLazy<TProps>(
  token: object,
  retryNonce: number,
  create: () => React.LazyExoticComponent<React.ComponentType<TProps>>
): React.LazyExoticComponent<React.ComponentType<TProps>> {
  let byNonce = retryableLazyCache.get(token);
  if (!byNonce) {
    byNonce = new Map();
    retryableLazyCache.set(token, byNonce);
  }
  const existing = byNonce.get(retryNonce) as
    | React.LazyExoticComponent<React.ComponentType<TProps>>
    | undefined;
  if (existing) return existing;
  const created = create();
  byNonce.set(retryNonce, created);
  return created;
}

interface InlineChunkBoundaryProps {
  label: string;
  children: React.ReactNode;
  className?: string;
  fallback?: (retry: () => void) => React.ReactNode;
}

interface InlineChunkBoundaryState {
  hasError: boolean;
  retryNonce: number;
}

/**
 * A small boundary for a lazy shell panel or dialog. A failed chunk stays inside this slot, keeps
 * the rest of the screen usable, and offers one Try again button that remounts the panel.
 */
export class InlineChunkBoundary extends React.Component<
  InlineChunkBoundaryProps,
  InlineChunkBoundaryState
> {
  constructor(props: InlineChunkBoundaryProps) {
    super(props);
    this.state = { hasError: false, retryNonce: 0 };
  }

  static getDerivedStateFromError(): Partial<InlineChunkBoundaryState> {
    return { hasError: true };
  }

  private retry = (): void => {
    this.setState((prev) => ({ hasError: false, retryNonce: prev.retryNonce + 1 }));
  };

  render(): React.ReactNode {
    if (!this.state.hasError) {
      return (
        <InlineChunkRetryContext.Provider value={this.state.retryNonce}>
          <React.Fragment key={this.state.retryNonce}>{this.props.children}</React.Fragment>
        </InlineChunkRetryContext.Provider>
      );
    }
    if (this.props.fallback) return <>{this.props.fallback(this.retry)}</>;
    return (
      <div
        role="alert"
        className={`flex flex-wrap items-center gap-2 rounded-xl border ${CL0} bg-(--ui-subtle) px-3 py-2 text-xs ${this.props.className ?? ''}`}
      >
        <span>Could not load {this.props.label}. The rest of the screen is still usable.</span>
        <button
          type="button"
          onClick={this.retry}
          className={`${CN4} px-2.5 py-1 rounded-lg border ${CL0} bg-(--ui-surface) text-xs ${CN2} inline-flex ${CN3} gap-1.5`}
        >
          <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
          Try again
        </button>
      </div>
    );
  }
}

/** A plain lazy component that gets a fresh import on each remount, so Try again can refetch it. */
export function retryableLazy<TProps>(
  loader: () => Promise<{ default: React.ComponentType<TProps> }>
): React.ComponentType<TProps> {
  const token = {};
  return function RetryableLazyComponent(props: TProps) {
    const retryNonce = React.useContext(InlineChunkRetryContext);
    const LazyComponent = cachedLazy(token, retryNonce, () => React.lazy(loader));
    return <LazyComponent {...(props as React.Attributes & TProps)} />;
  };
}

/** Named lazy component with the route retry/stale-shell loader and a fresh import on Try again. */
export function retryableLazyNamedRoute<TProps>(
  loader: () => Promise<NamedModule>,
  exportName: string,
  routeLabel: string
): React.ComponentType<TProps> {
  const token = {};
  return function RetryableLazyRoute(props: TProps) {
    const retryNonce = React.useContext(InlineChunkRetryContext);
    const LazyComponent = cachedLazy(token, retryNonce, () => {
      allowRouteChunkRetry(routeLabel, exportName);
      return React.lazy(() => loadWithSingleRetry<NamedModule, TProps>(loader, exportName, routeLabel));
    });
    return <LazyComponent {...(props as React.Attributes & TProps)} />;
  };
}

export function RouteLoadingFallback({ label }: { label: string }) {
  return (
    <section
      role="status"
      aria-live="polite"
      aria-label={`Loading ${label}`}
      className={CB0}
    >
      <div className={`flex ${CN3} justify-between gap-3`}>
        <div className={`h-5 w-48 rounded-lg ${CL1} ${CN1}`} />
        <div className={`h-4 w-24 rounded-lg ${CL1} ${CN1}`} />
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className={`h-20 rounded-xl ${CL1} ${CN1}`} />
        <div className={`h-20 rounded-xl ${CL1} ${CN1}`} />
        <div className={`h-20 rounded-xl ${CL1} ${CN1}`} />
      </div>
      <p className={`text-xs ${CN0}`}>Loading {label}…</p>
    </section>
  );
}

/** Fresh online reload when possible, plain reload offline or when replace is unavailable. */
function reloadWindowFresh(): void {
  if (typeof window === 'undefined' || !window.location) return;
  const loc = window.location;
  const online = !activeChunkReloadDefaults.isOnline || activeChunkReloadDefaults.isOnline();
  try {
    const href = typeof loc.href === 'string' ? loc.href : '';
    const replace = loc.replace;
    if (online && href && typeof replace === 'function') {
      replace.call(loc, withFreshReloadMarker(href, freshReloadNowMs()));
      return;
    }
  } catch {
    // Fall through to a plain reload when replace is unavailable or blocked.
  }
  if (typeof loc.reload === 'function') loc.reload();
}

/**
 * The one action a stale chunk offers: hand the reload to the app's updater, then reload, capped so a
 * slow update check can never leave the keeper on a notice with a dead button.
 */
function applyUpdateThenReload(): void {
  if (
    typeof window === 'undefined' ||
    !window.location ||
    (typeof window.location.reload !== 'function' &&
      typeof window.location.replace !== 'function')
  )
    return;
  activeChunkReloadDefaults.onCleanSessionExit();
  const apply = activeChunkReloadDefaults.onApplyUpdate;
  const reload = (): void => reloadWindowFresh();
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
  updateReloading: boolean;
  reportError: string | null;
}

declare global {
  interface Window {
    __RECOVERY_REPORT__?: (filenamePrefix?: string, keeperAction?: string | null) => Promise<unknown>;
  }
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
      updateReloading: false,
      reportError: null,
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
    return {
      routeKey: props.routeKey,
      hasError: false,
      error: null,
      reportError: null,
    };
  }

  private handleDownloadReportClick = async () => {
    if (this.state.updateReloading) return;
    this.setState({ updateReloading: true, reportError: null });
    try {
      if (!window.__RECOVERY_REPORT__) throw 0;
      await window.__RECOVERY_REPORT__();
    } catch {
      // The alert below reports the failed download.
      this.setState({ reportError: 'Could not download error logs. Try again.' });
    } finally {
      this.setState({ updateReloading: false });
    }
  };

  private renderReportActions(): React.ReactNode {
    const { updateReloading, reportError } = this.state;
    return (
      <div className={`border-t ${CL0} pt-3 space-y-2`}>
        <KeeperActionField />
        <button
          type="button"
          disabled={updateReloading}
          aria-busy={updateReloading}
          onClick={() => void this.handleDownloadReportClick()}
          className={`${CN4} text-xs underline`}
        >
          {updateReloading ? 'Preparing…' : 'Download Error Logs (.TXT)'}
        </button>
        {reportError && (
          <p role="alert" className="text-xs font-medium text-(--workspace-danger)">
            {reportError}
          </p>
        )}
      </div>
    );
  }

  componentDidCatch(error: Error, info: React.ErrorInfo): void {
    // A missing route chunk is a deploy fact, not a React render crash: recording it as a crash put
    // `FATAL [react]` in front of the keeper for a screen that only needed a reload (IMP-618).
    if (error instanceof RouteChunkError) {
      activeChunkReloadDefaults.onDiagnosticEvent({
        level: 'warn',
        category: 'runtime',
        message: `Route "${this.props.routeLabel}" needs reload: ${error.fileName} missing`,
        error,
      });
      return;
    }
    activeChunkReloadDefaults.onReactCrash(error, info.componentStack || '');
  }

  private handleApplyUpdateClick = () => {
    if (this.state.updateReloading) return;
    this.setState({ updateReloading: true });
    applyUpdateThenReload();
  };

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
          className={CB0}
        >
          <div className="flex items-start gap-3">
            <div className={`w-10 h-10 rounded-xl ${CL1} border ${CL0} flex ${CN3} justify-center shrink-0`}>
              <RefreshCw className={`w-5 h-5 ${CN0}`} aria-hidden="true" />
            </div>
            <div className="space-y-1 min-w-0">
              <h2 className={`font-display text-lg ${CN2}`}>
                {this.props.routeLabel} could not open
              </h2>
              <p className={`text-xs ${CN0}`}>{chunkError.message}</p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={this.state.updateReloading}
              aria-busy={this.state.updateReloading}
              onClick={this.handleApplyUpdateClick}
              className={CB1}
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
                className={CB2}
              >
                <Home className="w-3.5 h-3.5" aria-hidden="true" />
                {this.props.homeButtonLabel ?? 'Back to Home'}
              </button>
            )}
          </div>
          {this.renderReportActions()}
        </section>
      );
    }

    const message = this.state.error?.message || 'Unable to load this screen.';
    const looksLikeChunkFailure = isRecoverableChunkError(this.state.error);

    return (
      <section
        role="alert"
        className="bg-(--ui-surface) border border-(--ui-accent) rounded-2xl p-6 space-y-4"
      >
        <div className="flex items-start gap-3">
          <div className={`w-10 h-10 rounded-xl bg-(--ui-accent-tint) border border-(--ui-accent) flex ${CN3} justify-center shrink-0`}>
            <AlertTriangle className="w-5 h-5 text-(--ui-accent)" aria-hidden="true" />
          </div>
          <div className="space-y-1 min-w-0">
            <h2 className={`font-display text-lg ${CN2}`}>
              Could not open {this.props.routeLabel}
            </h2>
            <p className={`text-xs ${CN0}`}>
              {looksLikeChunkFailure
                ? 'This screen could not load because a file did not download, often after an update or while offline. Your saved records on this device stay safe.'
                : 'An unexpected error interrupted this screen. Your saved records on this device stay safe.'}
            </p>
            <p className="text-[11px] font-mono text-(--ui-danger) break-words pt-1">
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
                reloadWindowFresh();
                return;
              }
              this.setState((prev) => ({
                hasError: false,
                error: null,
                retryNonce: prev.retryNonce + 1,
              }));
            }}
            className={CB1}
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
              className={CB2}
            >
              <Home className="w-3.5 h-3.5" aria-hidden="true" />
              {this.props.homeButtonLabel ?? 'Back to Home'}
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              activeChunkReloadDefaults.onCleanSessionExit();
              reloadWindowFresh();
            }}
            className={`${CN4} px-4 py-2 rounded-xl border ${CL0} text-xs font-medium inline-flex ${CN3} gap-1.5 hover:bg-(--ui-subtle)`}
          >
            <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
            Reload App
          </button>
        </div>
        {this.renderReportActions()}
      </section>
    );
  }
}

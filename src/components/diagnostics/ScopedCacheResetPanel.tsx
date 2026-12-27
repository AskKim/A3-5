/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Scoped cache and service-worker reset on the Developer page. It previews
 * exactly which browser caches belong to this deployment path, and which are left alone, before
 * clearing the matching app-shell caches and unregistering only this deployment's worker.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Owned by the `scoped-cache-reset` module, hidden by default through the Module Hider. The
 * keeper build stubs this panel out and the parent gates it with `isModulePanelOn`. Pure matching
 * lives in `src/domain/scopedCacheFilter.ts`; this component only reads Cache Storage and service
 * worker registrations, then deletes matching caches and unregisters matching workers. It never
 * clears IndexedDB, OPFS or localStorage.
 */

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { KeyboardEvent } from 'react';
import { RotateCcw, ShieldCheck } from 'lucide-react';
import {
  isServiceWorkerInScope,
  partitionCachesForDeployment,
} from '../../domain/scopedCacheFilter';

interface ScopedCacheResetPanelProps {
  readonly onRefreshStorageStatus?: () => void | Promise<unknown>;
  readonly refreshDiagnostics?: () => Promise<void>;
}

interface ScopePreview {
  readonly cacheStorageAvailable: boolean;
  readonly readError: string | null;
  readonly workerSupported: boolean;
  readonly matching: readonly string[];
  readonly skipped: readonly string[];
  readonly inScopeWorkers: readonly string[];
  readonly outOfWorkers: readonly string[];
}

interface PendingReset {
  readonly cacheStorageAvailable: boolean;
  readonly matching: readonly string[];
  readonly skipped: readonly string[];
  readonly inScopeWorkers: readonly string[];
  readonly outOfWorkers: readonly string[];
}

function resolveAppScopeUrl(): string {
  const origin = typeof location !== 'undefined' ? location.origin : '';
  const base = import.meta.env.BASE_URL || '/';
  try {
    return new URL(base, origin || 'http://localhost').toString();
  } catch {
    // A malformed base path cannot prove ownership, so the panel clears nothing.
    return '';
  }
}

async function readScopePreview(scopeUrl: string): Promise<ScopePreview> {
  const cacheStorageAvailable =
    typeof caches !== 'undefined' &&
    typeof caches.keys === 'function' &&
    typeof caches.delete === 'function';
  let cacheNames: string[] = [];
  let readError: string | null = null;
  if (cacheStorageAvailable) {
    try {
      cacheNames = await caches.keys();
    } catch {
      // Cache Storage refused its list: show the failure and leave every cache alone.
      readError = 'Browser caches could not be read, so nothing will be cleared.';
    }
  }

  const workerSupported =
    typeof navigator !== 'undefined' &&
    Boolean(navigator.serviceWorker) &&
    typeof navigator.serviceWorker.getRegistrations === 'function';
  let workerScopes: string[] = [];
  if (workerSupported) {
    try {
      const registrations = await navigator.serviceWorker.getRegistrations();
      workerScopes = registrations.map((registration) => registration.scope);
    } catch {
      // An unreadable worker list is shown as none; the reset will not unregister a worker it cannot see.
    }
  }

  const partition = partitionCachesForDeployment(cacheNames, scopeUrl);
  return {
    cacheStorageAvailable,
    readError,
    workerSupported,
    matching: partition.matching,
    skipped: partition.skipped,
    inScopeWorkers: workerScopes.filter((workerScope) =>
      isServiceWorkerInScope(workerScope, scopeUrl)
    ),
    outOfWorkers: workerScopes.filter(
      (workerScope) => !isServiceWorkerInScope(workerScope, scopeUrl)
    ),
  };
}

const SIGNAL_BADGE =
  'inline-flex items-center gap-1 text-[10px] font-semibold text-[var(--workspace-muted)]';

export function ScopedCacheResetPanel({
  onRefreshStorageStatus,
  refreshDiagnostics,
}: ScopedCacheResetPanelProps) {
  const scopeUrl = useMemo(() => resolveAppScopeUrl(), []);
  const [preview, setPreview] = useState<ScopePreview | null>(null);
  const [confirming, setConfirming] = useState(false);
  const [pending, setPending] = useState<PendingReset | null>(null);
  const [busy, setBusy] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const mountedRef = useRef(true);
  const cancelRef = useRef<HTMLButtonElement | null>(null);
  const actionRef = useRef<HTMLButtonElement | null>(null);

  const refreshPreview = useCallback(async (): Promise<ScopePreview> => {
    const next = await readScopePreview(scopeUrl);
    if (mountedRef.current) setPreview(next);
    return next;
  }, [scopeUrl]);

  useEffect(() => {
    mountedRef.current = true;
    void refreshPreview();
    return () => {
      mountedRef.current = false;
    };
  }, [refreshPreview]);

  useEffect(() => {
    if (confirming) cancelRef.current?.focus();
  }, [confirming]);

  const hasTargets = Boolean(
    preview &&
      scopeUrl &&
      (preview.matching.length > 0 || preview.inScopeWorkers.length > 0)
  );
  const canOpenConfirm = Boolean(
    preview &&
      scopeUrl &&
      !busy &&
      (preview.cacheStorageAvailable || preview.workerSupported) &&
      hasTargets
  );

  const handleOpenConfirm = async () => {
    if (!canOpenConfirm) return;
    setStatusMessage(null);
    const next = await refreshPreview();
    if (!mountedRef.current) return;
    if (
      !scopeUrl ||
      (!next.cacheStorageAvailable && !next.workerSupported) ||
      (next.matching.length === 0 && next.inScopeWorkers.length === 0)
    ) {
      return;
    }
    setPending({
      cacheStorageAvailable: next.cacheStorageAvailable,
      matching: next.matching,
      skipped: next.skipped,
      inScopeWorkers: next.inScopeWorkers,
      outOfWorkers: next.outOfWorkers,
    });
    setConfirming(true);
  };

  const cancelConfirmation = () => {
    setConfirming(false);
    setPending(null);
    actionRef.current?.focus();
  };

  const handleConfirm = async () => {
    if (busy || !pending) return;
    setBusy(true);
    const current = pending;
    let workersUnregistered = 0;

    if (typeof navigator !== 'undefined' && navigator.serviceWorker) {
      try {
        const registrations = await navigator.serviceWorker.getRegistrations();
        for (const registration of registrations) {
          if (!isServiceWorkerInScope(registration.scope, scopeUrl)) continue;
          try {
            if (await registration.unregister()) workersUnregistered += 1;
          } catch {
            // A worker that refused to unregister stays counted as left untouched.
          }
        }
      } catch {
        // The worker list failed at reset time: every worker stays counted as left untouched.
      }
    }

    let cachesCleared = 0;
    if (
      current.cacheStorageAvailable &&
      typeof caches !== 'undefined' &&
      typeof caches.delete === 'function'
    ) {
      for (const cacheName of current.matching) {
        try {
          if (await caches.delete(cacheName)) cachesCleared += 1;
        } catch {
          // A cache that refused deletion stays counted as left untouched.
        }
      }
    }

    const cachesLeft = current.skipped.length + (current.matching.length - cachesCleared);
    const workersLeft =
      current.outOfWorkers.length + (current.inScopeWorkers.length - workersUnregistered);
    const message = `Cleared ${cachesCleared} app cache(s) and unregistered ${workersUnregistered} service worker(s). Left ${cachesLeft} cache(s) and ${workersLeft} service worker(s) untouched. Herd records, photos and browser database data were not changed.`;

    if (mountedRef.current) {
      setStatusMessage(message);
      setConfirming(false);
      setPending(null);
    }
    await refreshPreview();
    if (onRefreshStorageStatus) {
      try {
        await onRefreshStorageStatus();
      } catch {
        // Storage status refresh is best-effort; the reset result stays reported above.
      }
    }
    if (refreshDiagnostics) {
      try {
        await refreshDiagnostics();
      } catch {
        // Diagnostics refresh is best-effort; the reset result stays reported above.
      }
    }
    if (mountedRef.current) setBusy(false);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    if (event.key === 'Escape' && confirming) {
      event.preventDefault();
      event.stopPropagation();
      cancelConfirmation();
    }
  };

  return (
    <section
      aria-labelledby="scoped-cache-reset-title"
      className="p-4 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] space-y-3"
      onKeyDown={handleKeyDown}
    >
      <div className="space-y-1">
        <div className="flex flex-wrap items-center gap-2">
          <h3 id="scoped-cache-reset-title" className="text-xs font-semibold text-[var(--workspace-ink)]">
            Scoped Cache Reset
          </h3>
          <span className={SIGNAL_BADGE}>
            <ShieldCheck className="w-3.5 h-3.5 text-[var(--workspace-sage)]" aria-hidden="true" />
            Path-scoped only
          </span>
        </div>
        <p className="text-[11px] text-[var(--workspace-muted)] leading-relaxed">
          Shows which browser app-shell caches and service workers belong to this deployment path.
          Only matching items clear; sibling deployments, herd records and photos stay untouched.
        </p>
      </div>

      {!preview ? (
        <p className="text-[11px] text-[var(--workspace-muted)]">
          Reading browser caches and service workers...
        </p>
      ) : (
        <>
          {preview.readError && (
            <p role="alert" className="text-[11px] text-[var(--workspace-danger)]">
              {preview.readError}
            </p>
          )}
          {!scopeUrl && (
            <p role="alert" className="text-[11px] text-[var(--workspace-danger)]">
              The deployment path could not be read, so nothing will be cleared.
            </p>
          )}
          {!preview.cacheStorageAvailable && (
            <p className="text-[11px] text-[var(--workspace-muted)]">
              Cache Storage is not available in this browser; no caches will be cleared.
            </p>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
            <div className="rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-surface)] p-2.5 space-y-1 min-w-0">
              <p className="font-semibold text-[var(--workspace-ink)]">
                Will clear ({preview.matching.length})
              </p>
              {preview.matching.length === 0 ? (
                <p className="text-[11px] text-[var(--workspace-muted)]">
                  No matching app caches.
                </p>
              ) : (
                <ul className="space-y-1">
                  {preview.matching.map((cacheName) => (
                    <li
                      key={cacheName}
                      className="font-mono text-[10px] text-[var(--workspace-muted)] break-all"
                    >
                      {cacheName}
                    </li>
                  ))}
                </ul>
              )}
            </div>
            <div className="rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-surface)] p-2.5 space-y-1 min-w-0">
              <p className="font-semibold text-[var(--workspace-ink)]">
                Will leave alone ({preview.skipped.length})
              </p>
              {preview.skipped.length === 0 ? (
                <p className="text-[11px] text-[var(--workspace-muted)]">
                  No other caches found.
                </p>
              ) : (
                <ul className="space-y-1">
                  {preview.skipped.map((cacheName) => (
                    <li
                      key={cacheName}
                      className="font-mono text-[10px] text-[var(--workspace-muted)] break-all"
                    >
                      {cacheName}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>

          <p className="text-[11px] text-[var(--workspace-muted)] leading-relaxed">
            Service workers for this path: {preview.inScopeWorkers.length} to unregister;{' '}
            {preview.outOfWorkers.length} other-scope worker(s) stay. Caches without this
            deployment&apos;s path in their name stay under Will leave alone.
          </p>

          <div className="flex flex-wrap items-center gap-2">
            <button
              ref={actionRef}
              type="button"
              disabled={!canOpenConfirm}
              onClick={() => void handleOpenConfirm()}
              className="min-h-[44px] px-3 py-2 rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-surface)] text-xs font-semibold hover:bg-[var(--workspace-subtle)] inline-flex items-center justify-center gap-1.5 disabled:opacity-50"
            >
              <RotateCcw
                className="w-3.5 h-3.5 text-[var(--workspace-sage)] shrink-0"
                aria-hidden="true"
              />
              Clear App Shell Cache
            </button>
          </div>

          {confirming && pending && (
            <div className="p-2.5 rounded-lg bg-[var(--workspace-terracotta-tint)] border border-[var(--workspace-terracotta)] space-y-2 text-xs">
              <p className="text-[11px] font-medium text-[var(--workspace-ink)]">
                Clear {pending.matching.length} matching app cache(s) and unregister{' '}
                {pending.inScopeWorkers.length} service worker(s) for {scopeUrl || 'this deployment'}?{' '}
                {pending.skipped.length} other cache(s) and {pending.outOfWorkers.length}{' '}
                other-scope service worker(s) stay. Herd records, photos and browser database data are
                not touched.
              </p>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void handleConfirm()}
                  className="min-h-[44px] px-3 py-2 rounded-lg bg-[var(--workspace-danger)] text-[var(--workspace-on-danger)] text-[11px] font-semibold disabled:opacity-45"
                >
                  Confirm Clear App Cache
                </button>
                <button
                  ref={cancelRef}
                  type="button"
                  disabled={busy}
                  onClick={cancelConfirmation}
                  className="min-h-[44px] px-3 py-2 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-surface)] text-[11px]"
                >
                  Cancel
                </button>
              </div>
            </div>
          )}

          {statusMessage && (
            <div
              role="status"
              aria-live="polite"
              className="p-2.5 rounded-lg bg-[var(--workspace-sage-tint)] border border-[var(--workspace-sage)] text-xs"
            >
              {statusMessage}
            </div>
          )}
        </>
      )}
    </section>
  );
}

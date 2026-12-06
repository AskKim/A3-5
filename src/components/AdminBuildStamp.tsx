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
 * - The two are compared over the network with `cache: 'no-store'`. `build.json` is deliberately
 *   outside the Workbox precache glob, so unlike `index.html` it cannot be answered from the
 *   installed service worker's cache — a cached answer would make a stale copy claim to be current.
 *
 * States: `current` (same entry file), `outdated` (a different entry file is deployed, so a reload
 * will pick up a newer copy), `unknown` (dev server or no `build.json`, where no claim is made),
 * `checking` (the request is in flight).
 */

import { AlertTriangle, RefreshCw, ShieldCheck } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { isAppRouteEnabled, PEDIGREE_APP_CONFIG } from '../app/ModuleHider';

type BuildState = 'checking' | 'current' | 'outdated' | 'unknown';

interface BuildManifest {
  readonly entry?: unknown;
  readonly builtAt?: unknown;
}

/**
 * The module file this component lives in — the fallback when the document names no entry.
 *
 * It is NOT the build id: each screen is its own lazy chunk, so `import.meta.url` here points at
 * the Settings chunk and changes even when the entry has not. `runningBuildEntry()` reads the
 * document instead, and that is what the stamp compares.
 */
export const RUNNING_BUILD_ENTRY = (import.meta.url.split('/').pop() ?? '').split('?')[0];

/** The entry module the document booted from, e.g. `index-DYPudGxk.js`. */
export function runningBuildEntry(doc: Document | undefined = globalThis.document): string {
  const src = doc?.querySelector('script[type="module"][src]')?.getAttribute('src') ?? '';
  const file = src.split('/').pop() ?? '';
  return file || RUNNING_BUILD_ENTRY;
}

/** Short reference number for a build: the hash out of `index-<hash>.js`, else the file name. */
export function buildReference(entry: string): string {
  const base = entry.split('/').pop() ?? entry;
  const hashed = /-([A-Za-z0-9_-]{6,})\.js$/.exec(base);
  if (hashed) return hashed[1];
  return import.meta.env.DEV ? 'dev' : base.replace(/\.js$/, '');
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
 * Drops the copies a reload would otherwise keep serving, then reloads the page.
 *
 * A plain `location.reload()` is not enough for an out-of-date PWA: the installed service worker
 * answers the navigation from its precache, so the browser reloads straight back into the build it
 * was told to leave. Unregistering the worker and deleting its caches makes the next load fetch the
 * deployed `index.html` and its entry chunk from the network.
 */
export async function reloadFromNetwork(): Promise<void> {
  try {
    const registrations = (await navigator.serviceWorker?.getRegistrations?.()) ?? [];
    await Promise.all(registrations.map((registration) => registration.unregister()));
    const cacheNames = (await globalThis.caches?.keys?.()) ?? [];
    await Promise.all(cacheNames.map((name) => globalThis.caches.delete(name)));
  } catch {
    // Storage may be unavailable (private mode, denied permission): reload anyway.
  }
  window.location.reload();
}

const SHELL_CLASS =
  'flex flex-wrap items-center gap-x-2 gap-y-1 rounded-xl border px-3 py-1.5 text-[11px] font-mono tabular-nums';

export function AdminBuildStamp() {
  const [state, setState] = useState<BuildState>('checking');
  const [remoteEntry, setRemoteEntry] = useState<string | null>(null);
  const [builtAt, setBuiltAt] = useState<string | null>(null);

  useEffect(() => {
    if (!isAppRouteEnabled('admin')) return;
    let cancelled = false;
    const controller = new AbortController();

    const check = async () => {
      try {
        const response = await fetch(`${import.meta.env.BASE_URL}build.json`, {
          cache: 'no-store',
          signal: controller.signal,
        });
        if (!response.ok) throw new Error(`build.json ${response.status}`);
        const manifest = (await response.json()) as BuildManifest;
        if (cancelled) return;
        const entry = typeof manifest.entry === 'string' ? manifest.entry : '';
        const entryFile = entry.split('/').pop() ?? '';
        setRemoteEntry(entryFile || null);
        setBuiltAt(formatBuiltAt(manifest.builtAt));
        const running = runningBuildEntry();
        setState(entryFile ? (entryFile !== running ? 'outdated' : 'current') : 'unknown');
      } catch {
        if (cancelled) return;
        // A dev server has no build.json and an offline copy cannot ask: no claim either way.
        setState('unknown');
      }
    };

    void check();
    return () => {
      cancelled = true;
      controller.abort();
    };
  }, []);

  if (!isAppRouteEnabled('admin')) return null;

  const appVersion = PEDIGREE_APP_CONFIG.metadata.appVersion;
  const running = buildReference(runningBuildEntry());

  if (state === 'outdated') {
    return (
      <section
        role="status"
        aria-label="Build version"
        className={`${SHELL_CLASS} border-[var(--workspace-terracotta)] bg-[var(--workspace-terracotta-tint)] text-[var(--workspace-danger)] justify-between`}
      >
        <span className="inline-flex items-center gap-1.5">
          <AlertTriangle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>
            Outdated copy — running build {running}, the server now serves{' '}
            {remoteEntry ? buildReference(remoteEntry) : 'a newer build'}. Reload to update.
          </span>
        </span>
        <button
          type="button"
          onClick={() => void reloadFromNetwork()}
          className="min-h-[28px] px-2.5 py-0.5 rounded-lg border border-[var(--workspace-terracotta)] bg-[var(--workspace-surface)] text-[11px] font-semibold text-[var(--workspace-ink)] inline-flex items-center gap-1"
        >
          <RefreshCw className="w-3 h-3 shrink-0" aria-hidden="true" />
          <span>Reload</span>
        </button>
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
      <span>build {running}</span>
      {builtAt ? (
        <>
          <span aria-hidden="true">·</span>
          <span>built {builtAt}</span>
        </>
      ) : (
        <>
          <span aria-hidden="true">·</span>
          <span>{import.meta.env.DEV ? 'no build number on a dev server' : 'no build manifest'}</span>
        </>
      )}
      {state === 'current' && <span className="text-[var(--workspace-sage)]">· up to date</span>}
      {state === 'checking' && <span className="opacity-70">· checking…</span>}
    </section>
  );
}

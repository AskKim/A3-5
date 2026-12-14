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
 * - A manifest with no entry is never called "current": the copy is not compared, and the stamp says
 *   so. Claiming current without a comparison is how an old copy talks about itself.
 *
 * Dev server, where there is no build to report: `/build.json` is 404 by design (the manifest
 * plugin only emits it on a production build), so there is no manifest to compare and no entry
 * file to name. The stamp shows the version and the reference `dev`, and adds a trailing
 * "dev server" marker instead of a bare "no build manifest" that would look like a server problem.
 * The reference beside it is the dev module path (`/src/main.tsx`), which `buildReference` renders
 * as `dev`, so the line never prints a path that looks like a build id.
 *
 * States: `current` (same entry file as the server's manifest), `outdated` (a different entry file
 * is deployed, so a reload will pick up a newer copy), `uncomparable` (a manifest without an entry),
 * `dev` (no manifest on a dev server, by design), `unknown` (no manifest and not a dev server),
 * `checking` (the request is in flight).
 */

import { AlertTriangle, RefreshCw, ShieldCheck } from 'lucide-react';
import { useEffect, useState } from 'react';
import { isAppRouteEnabled, PEDIGREE_APP_CONFIG } from '../app/ModuleHider';

type BuildState = 'checking' | 'current' | 'outdated' | 'uncomparable' | 'unknown' | 'dev';

interface BuildManifest {
  readonly entry?: unknown;
  readonly builtAt?: unknown;
  /** The commit the served copy came from — the dev server answers with one too. */
  readonly commit?: unknown;
  /** True for the dev server's own manifest: it names a commit, not a deployment. */
  readonly dev?: unknown;
}

/** The commit compiled into this bundle, used whenever `/build.json` cannot be read. */
const COMPILED_COMMIT = import.meta.env.VITE_BUILD_COMMIT || 'unknown';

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
  const file = src.split('/').pop() ?? '';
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
  const [remoteCommit, setRemoteCommit] = useState<string | null>(null);
  const [checkingNow, setCheckingNow] = useState(false);
  const [checkedJustNow, setCheckedJustNow] = useState(false);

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
    try {
      const response = await fetch(`${import.meta.env.BASE_URL}build.json`, {
        cache: 'no-store',
        signal,
      });
      if (!response.ok) throw new Error(`build.json ${response.status}`);
      const manifest = (await response.json()) as BuildManifest;
      if (signal?.aborted) return;
      const entry = typeof manifest.entry === 'string' ? manifest.entry : '';
      const entryFile = entry.split('/').pop() ?? '';
      setRemoteEntry(entryFile || null);
      setBuiltAt(formatBuiltAt(manifest.builtAt));
      setRemoteCommit(typeof manifest.commit === 'string' ? manifest.commit : null);
      if (manifest.dev === true) {
        // The dev server names the commit it serves; there is no deployment to compare against.
        setState('dev');
        return;
      }
      const running = runningBuildEntry();
      // A manifest with no entry cannot be compared; "current" without a comparison would be a guess.
      setState(entryFile ? (entryFile === running ? 'current' : 'outdated') : 'uncomparable');
      if (manual) setCheckedJustNow(true);
    } catch {
      // An aborted unmount is not an answer. A dev server has no `/build.json` by design, so it says
      // "dev"; a real server that lost its manifest is "unknown" rather than a guessed build.
      if (!signal?.aborted) setState(import.meta.env.DEV ? 'dev' : 'unknown');
    } finally {
      if (manual) setCheckingNow(false);
    }
  };

  useEffect(() => {
    if (!isAppRouteEnabled('admin')) return;
    const controller = new AbortController();
    void runCheck({ signal: controller.signal });
    return () => controller.abort();
  }, []);

  if (!isAppRouteEnabled('admin')) return null;

  const appVersion = PEDIGREE_APP_CONFIG.metadata.appVersion;
  const commit = remoteCommit ?? COMPILED_COMMIT;
  // A dev server is not a deployment: it has a commit and a start time, not an entry hash. It is
  // labelled in the same bar as every other state, so the panel never swaps design under the
  // keeper — the earlier separate dev card used to flash over this one on the way in.
  const isDevServer = state === 'dev' || (state === 'unknown' && import.meta.env.DEV);
  const running = isDevServer ? `${commit}-dev` : buildReference(runningBuildEntry());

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
            onClick={() => void reloadFromNetwork()}
            className="min-h-[28px] px-2.5 py-0.5 rounded-lg border border-[var(--workspace-terracotta)] bg-[var(--workspace-surface)] text-[11px] font-semibold text-[var(--workspace-ink)] inline-flex items-center gap-1"
          >
            <RefreshCw className="w-3 h-3 shrink-0" aria-hidden="true" />
            <span>Reload</span>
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
      <span>build {running}</span>
      <span aria-hidden="true">·</span>
      <span>{isDevServer ? 'dev server, not a deployed build' : commit}</span>
      {builtAt ? (
        <>
          <span aria-hidden="true">·</span>
          <span>
            {isDevServer ? 'started' : 'built'} {builtAt}
          </span>
        </>
      ) : null}
      {state === 'current' && <span className="text-[var(--workspace-sage)]">· up to date</span>}
      {state === 'uncomparable' && <span className="opacity-70">· no build manifest to check against</span>}
      {state === 'unknown' && <span className="opacity-70">· no build manifest to check against</span>}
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

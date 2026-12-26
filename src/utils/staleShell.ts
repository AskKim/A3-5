/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: As a screen opens, this checks whether the app is running the build the
 * server now serves. If it is an older copy, the app says so quietly on the screen that cannot open
 * instead of crashing there.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Defect IMP-618 — stale-shell detection on load (`src/utils/staleShell.ts`).
 *
 * `loadWithSingleRetry` starts it when a route opens, before that route's chunk can fail: boot itself
 * asks no question, because a launch has no screen to be stale on and must not wait on a network call.
 *
 * An installed app or an open tab can keep running the shell it booted while a newer build is
 * deployed. That shell's route manifest names chunk files the deploy removed, so opening one of those
 * routes fails at `import()` — the crash Kim saw on Settings today. This module answers that question
 * before a route fails:
 *
 * - the build stamp compiled into this shell is `import.meta.env.VITE_BUILD_COMMIT`, set by
 *   `vite.config.ts` from `scripts/buildIdentity.ts` — the SAME stamp `/build.json` carries, so no
 *   second version string is introduced (IMP-310 owns that stamp);
 * - `/build.json` is the deployed manifest, read with `cache: 'no-store'` at the build root;
 * - a different commit, or a different entry chunk, means this copy is stale.
 *
 * It is a comparison, never a guess: a missing manifest, a captive HTML answer, a dev server or two
 * `unknown` stamps all answer `unknown`, and the route loader then behaves exactly as before.
 */

import {
  DEFAULT_FRESH_RELOAD_STORAGE_KEY,
  freshReloadNowMs,
  isFreshReloadMarkerRecent,
  withFreshReloadMarker,
  withoutFreshReloadMarker,
} from './freshShellReload';

export type ShellBuildStatus = 'unknown' | 'current' | 'stale';

interface ShellBuildManifest {
  /** The commit the served copy came from. */
  readonly commit?: unknown;
  /** The entry chunk the served copy boots from, e.g. `assets/index-DYPudGxk.js`. */
  readonly entry?: unknown;
  /** True for a dev server: it names a commit, not a deployment. */
  readonly dev?: unknown;
}

interface RunningShell {
  readonly commit: string;
  readonly entry: string;
}

let status: ShellBuildStatus = 'unknown';
let detection: Promise<ShellBuildStatus> | null = null;

/** The commit compiled into this bundle — the existing build stamp, not a new one. */
export function runningShellCommit(): string {
  const stamped = import.meta.env?.VITE_BUILD_COMMIT;
  const trimmed = typeof stamped === 'string' ? stamped.trim() : '';
  return trimmed.length > 0 ? trimmed : 'unknown';
}

/** The entry module the document booted from, e.g. `index-DYPudGxk.js`; empty when unreadable. */
export function runningShellEntry(doc: Document | undefined = globalThis.document): string {
  const src = doc?.querySelector('script[type="module"][src]')?.getAttribute('src') ?? '';
  return (src.split('/').pop() ?? '').split('?')[0];
}

/** Running build stamp for reports: compiled commit plus the booted entry module. */
export function runningShellBuildInfo(): { commit: string; entry: string } {
  const entry = runningShellEntry();
  return { commit: runningShellCommit(), entry: entry || 'unknown' };
}

/** Where the deployed manifest lives: beside `index.html` at the build root, never beside the page. */
export function shellManifestUrl(baseUrl?: string): string {
  const base = baseUrl ?? import.meta.env?.BASE_URL ?? '/';
  const rooted = base.endsWith('/') ? base : `${base}/`;
  return `${rooted}build.json`;
}

export function baseName(value: unknown): string {
  if (typeof value !== 'string') return '';
  return (value.trim().split('/').pop() ?? '').split('?')[0];
}

/**
 * Compares the deployed manifest with the running shell. `stale` means the two builds disagree;
 * `current` means they agree on the commit; `unknown` means there was nothing honest to compare.
 */
export function compareShellBuild(
  manifest: ShellBuildManifest | null | undefined,
  running: RunningShell
): ShellBuildStatus {
  if (!manifest || typeof manifest !== 'object') return 'unknown';
  // A dev server reports the commit it started on, not a deployed build: it cannot prove staleness.
  if (manifest.dev === true) return 'unknown';

  const deployedCommit = typeof manifest.commit === 'string' ? manifest.commit.trim() : '';
  const deployedEntry = baseName(manifest.entry);
  const runningCommit = running.commit.trim();
  const runningEntry = baseName(running.entry);

  const commitComparable = deployedCommit.length > 0 && runningCommit.length > 0 && runningCommit !== 'unknown';
  const entryComparable = deployedEntry.length > 0 && runningEntry.length > 0;

  if (commitComparable && deployedCommit !== runningCommit) return 'stale';
  if (entryComparable && deployedEntry !== runningEntry) return 'stale';
  if (commitComparable) return 'current';
  return 'unknown';
}

export function getStaleShellStatus(): ShellBuildStatus {
  return status;
}

/**
 * Records what a failed route chunk already proved: the deploy no longer has the file this shell
 * asks for. Sticky for the life of the page, so nothing re-checks it and nothing retries the file.
 */
export function markShellStale(): void {
  status = 'stale';
  detection = null;
}

export function resetStaleShellForTests(): void {
  status = 'unknown';
  detection = null;
}

/**
 * Whether this page already spent its one recovery reload (IMP-618 A).
 *
 * The marker is written just before the reload and survives it, so a copy that lands on a fresh
 * shell never reloads twice; a copy that fails again shows the calm notice instead of a loop.
 */
export function freshReloadPending(
  nowMs: number = freshReloadNowMs(),
  storageKey: string = DEFAULT_FRESH_RELOAD_STORAGE_KEY
): boolean {
  try {
    const storage = globalThis.sessionStorage;
    if (!storage) throw new Error('sessionStorage unavailable');
    return isFreshReloadMarkerRecent(storage.getItem(storageKey), nowMs);
  } catch {
    // Storage blocked: the ?fresh= marker on the address is the loop brake that survives
    // the reload (Helium 7-4).
    try {
      const fresh = new URLSearchParams(globalThis.location?.search ?? '').get('fresh');
      return isFreshReloadMarkerRecent(fresh, nowMs);
    } catch {
      return false;
    }
  }
}

/** Records the one recovery reload this page is allowed, before the reload happens. */
export function markFreshReloadPending(
  nowMs: number = freshReloadNowMs(),
  storageKey: string = DEFAULT_FRESH_RELOAD_STORAGE_KEY
): void {
  try {
    globalThis.sessionStorage?.setItem(storageKey, String(nowMs));
  } catch {
    // Storage blocked: the reload still goes ahead.
  }
}

/** Forgets the spent reload once a route loads again, so a later deploy can recover too. */
export function clearFreshReloadPending(
  storageKey: string = DEFAULT_FRESH_RELOAD_STORAGE_KEY
): void {
  try {
    globalThis.sessionStorage?.removeItem(storageKey);
  } catch {
    // Storage blocked: nothing to clear.
  }
}

/** The address a recovery reload goes to: the current page plus the fresh marker. */
export function freshShellReloadUrl(href: string, nowMs: number = freshReloadNowMs()): string {
  return withFreshReloadMarker(href, nowMs);
}

/** The current address with the marker removed; `null` when the address does not carry one. */
export function stripFreshReloadMarker(href: string): string | null {
  return withoutFreshReloadMarker(href);
}

interface DetectStaleShellOptions {
  fetchImpl?: typeof fetch;
  runningCommit?: string;
  runningEntry?: string;
  baseUrl?: string;
}

/**
 * Asks the origin once per load what build it serves and answers whether this copy is stale.
 * Every later call reuses that answer; a manifest that cannot be read is `unknown`, never `current`.
 */
export function detectStaleShell(options: DetectStaleShellOptions = {}): Promise<ShellBuildStatus> {
  if (status === 'stale') return Promise.resolve('stale');
  if (detection) return detection;

  detection = (async (): Promise<ShellBuildStatus> => {
    const fetchFn = options.fetchImpl ?? (typeof fetch === 'function' ? fetch.bind(globalThis) : null);
    if (!fetchFn) return 'unknown';
    try {
      const response = await fetchFn(shellManifestUrl(options.baseUrl), {
        method: 'GET',
        cache: 'no-store',
      });
      if (!response?.ok) return 'unknown';
      const contentType = response.headers?.get?.('content-type') ?? '';
      if (contentType && !/json|text\/plain/i.test(contentType)) return 'unknown';
      const manifest = (await response.json()) as ShellBuildManifest;
      return compareShellBuild(manifest, {
        commit: options.runningCommit ?? runningShellCommit(),
        entry: options.runningEntry ?? runningShellEntry(),
      });
    } catch {
      // Offline, a captive portal or a stale manifest: absence is the answer.
      return 'unknown';
    }
  })().then((answer) => {
    // Staleness found by a failed chunk while this ran outranks a "current" answer about a shell
    // that is already gone; `markShellStale` wins.
    if (status !== 'stale') status = answer;
    return status;
  });

  return detection;
}

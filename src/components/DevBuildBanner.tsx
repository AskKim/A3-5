/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Only on a development build, a thin strip that says when the code on disk is
 * ahead of the page you are looking at. A built app shows nothing at all.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * The dev server answers `/build.json` with the commit it started on and the repo's state now
 * (`vite.config.ts`, `devBuildManifestPlugin`). This strip compares that with the commit compiled
 * into the page (`import.meta.env.VITE_BUILD_COMMIT`). It renders only under `import.meta.env.DEV`,
 * and the shell mounts it inside the same guard, so a production bundle carries neither the code
 * nor the text.
 */

import { useEffect, useState } from 'react';

interface DevBuildState {
  readonly dev: boolean;
  readonly commit: string;
  readonly repoHead: string;
  readonly repoDirty: boolean;
}

const BUILT_COMMIT = String(import.meta.env.VITE_BUILD_COMMIT ?? 'unknown');

export function DevBuildBanner() {
  const [state, setState] = useState<DevBuildState | null>(null);

  useEffect(() => {
    let live = true;
    fetch('/build.json', { cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : null))
      .then((body: Partial<DevBuildState> | null) => {
        if (!live || !body || body.dev !== true) return;
        setState({
          dev: true,
          commit: String(body.commit ?? ''),
          repoHead: String(body.repoHead ?? ''),
          repoDirty: body.repoDirty === true,
        });
      })
      .catch(() => {
        // No dev server to ask: the strip stays away rather than guess.
      });
    return () => {
      live = false;
    };
  }, []);

  if (!state) return null;

  // The label is the bare commit (IMP-618 C dropped the old suffix); older dev manifests still
  // carry it, so strip it before comparing.
  const pageSha = state.commit.replace(/\+dirty$/, '');
  const behind = state.repoHead !== '' && pageSha !== '' && state.repoHead !== pageSha;
  if (!behind && !state.repoDirty) return null;

  const sha = state.repoHead || pageSha || 'unknown';
  const why =
    behind && state.repoDirty
      ? 'the repo moved on and has uncommitted changes'
      : behind
        ? 'the repo moved on since this page was built'
        : 'uncommitted changes since this page was built';

  return (
    <div
      role="status"
      className="w-full bg-[var(--workspace-terracotta-tint)] text-[var(--workspace-ink)] border-b border-[var(--workspace-terracotta)] px-3 py-1.5 text-[11px] font-medium flex flex-wrap items-center gap-x-2 gap-y-1"
    >
      <span className="font-mono font-semibold">dev build</span>
      <span className="font-mono">uncommitted changes</span>
      <span className="text-[var(--workspace-muted)]">{why}</span>
      <span className="font-mono text-[var(--workspace-muted)]">
        repo {sha}
        {behind ? ` · page ${state.commit}` : ''}
      </span>
    </div>
  );
}

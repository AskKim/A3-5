/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: PART 1 — FOR HUMANS: The development-only button that runs the fake second-device merge.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * renders only when the URL carries `?devHarness=1`; linked from no screen.
 *
 * Development-only panel for the sync conflict harness. It renders only when the URL carries
 * `?devHarness=1`; no screen links to it, so a normal Production visit never mounts it. See
 * `src/components/dev/syncConflictHarness.ts` for what the harness does and does not exercise.
 */
import { useState } from 'react';
import type { WorkspaceSnapshot } from '../domain/models';
import { runSyncConflictMergeHarness } from './dev/syncConflictHarness';

export function isSyncConflictHarnessRequested(): boolean {
  if (typeof window === 'undefined') return false;
  return new URLSearchParams(window.location.search).get('devHarness') === '1';
}

export function SyncConflictHarnessPanel({ snapshot }: { snapshot: WorkspaceSnapshot }) {
  const [status, setStatus] = useState('');
  const [running, setRunning] = useState(false);

  if (!isSyncConflictHarnessRequested()) return null;

  return (
    <section className="rounded-xl border border-dashed border-amber-400/60 bg-amber-50/40 p-4">
      <h3 className="text-sm font-semibold">Development · sync conflict merge harness</h3>
      <p className="mt-1 text-xs opacity-80">
        Calls the real merge entry point with a fabricated second device. The merged copy stays in
        memory; nothing is written to SQLite.
      </p>
      <button
        type="button"
        className="mt-3 rounded-lg bg-amber-600 px-3 py-2 text-sm font-semibold text-white disabled:opacity-60"
        disabled={running}
        onClick={() => {
          setRunning(true);
          setStatus('Starting conflict merge…');
          void runSyncConflictMergeHarness(snapshot, setStatus).finally(() => setRunning(false));
        }}
      >
        Run conflict merge harness
      </button>
      <p role="status" aria-live="polite" className="mt-2 min-h-5 text-xs">
        {status}
      </p>
    </section>
  );
}

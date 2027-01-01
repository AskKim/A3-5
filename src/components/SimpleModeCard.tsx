/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The keeper's Simple 3-Screen Mode toggle and the one-tap way back to Full Mode.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Simple 3-Screen Mode keeps Home, Herd and Settings (plus the backup/restore hub) and hides every
 * other content screen through the `ModuleHider` visibility seam. The preset is browser-local and
 * writes only `pedigree.simpleMode.v1`, so no workspace record is removed or changed.
 */
import { useId, useSyncExternalStore } from 'react';
import {
  isSimpleModeEnabled,
  setSimpleModeEnabled,
  subscribeSimpleMode,
} from '../app/moduleHiderIds';

type SimpleModeVariant = 'home' | 'settings';

/** Reactive Simple Mode state for keeper-facing controls. */
function useSimpleModeEnabled(): boolean {
  return useSyncExternalStore(subscribeSimpleMode, isSimpleModeEnabled, () => false);
}

export function SimpleModeCard({ variant }: { variant: SimpleModeVariant }) {
  const simpleModeOn = useSimpleModeEnabled();
  const headingId = useId();

  if (variant === 'home') {
    if (!simpleModeOn) return null;
    return (
      <section
        role="region"
        aria-label="Simple 3-Screen Mode"
        className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border border-[var(--workspace-sage)] bg-[var(--workspace-sage-tint)] p-3.5 sm:p-4"
      >
        <div className="min-w-0 space-y-0.5">
          <p className="text-sm font-semibold text-[var(--workspace-ink)]">
            Simple 3-Screen Mode is on
          </p>
          <p className="text-xs text-[var(--workspace-muted)]">
            Home, Herd and Settings stay open. Every record is safe.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setSimpleModeEnabled(false)}
          className="min-h-11 min-w-11 px-4 py-2 rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-surface)] text-xs font-semibold text-[var(--workspace-ink)] hover:bg-[var(--workspace-subtle)] shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--workspace-sage)]"
        >
          Switch to Full Mode
        </button>
      </section>
    );
  }

  return (
    <section
      aria-labelledby={headingId}
      className="rounded-2xl border border-[var(--workspace-border)] bg-[var(--workspace-surface)] p-4 space-y-3"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 space-y-1">
          <h2 id={headingId} className="text-sm font-bold text-[var(--workspace-ink)]">
            Simple 3-Screen Mode
          </h2>
          <p className="text-xs text-[var(--workspace-muted)]">
            Keeps Home, Herd and Settings, plus backup and restore in Settings. Other screens are
            hidden, and nothing is deleted.
          </p>
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={simpleModeOn}
          aria-labelledby={headingId}
          onClick={() => setSimpleModeEnabled(!simpleModeOn)}
          className={`min-h-11 min-w-11 px-4 py-2 rounded-xl border text-xs font-semibold shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--workspace-sage)] ${
            simpleModeOn
              ? 'border-[var(--workspace-sage)] bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)]'
              : 'border-[var(--workspace-border)] bg-[var(--workspace-canvas)] text-[var(--workspace-ink)]'
          }`}
        >
          {simpleModeOn ? 'On' : 'Off'}
        </button>
      </div>
      {simpleModeOn && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[var(--workspace-sage-tint)] px-3 py-2">
          <p role="status" className="text-xs text-[var(--workspace-ink)]">
            Simple 3-Screen Mode is on. No records were removed.
          </p>
          <button
            type="button"
            onClick={() => setSimpleModeEnabled(false)}
            className="min-h-11 min-w-11 px-4 py-2 rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-surface)] text-xs font-semibold text-[var(--workspace-ink)] hover:bg-[var(--workspace-subtle)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--workspace-sage)]"
          >
            Switch to Full Mode
          </button>
        </div>
      )}
    </section>
  );
}

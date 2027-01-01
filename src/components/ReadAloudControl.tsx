/** @license SPDX-License-Identifier: AGPL-3.0-or-later */
/**
 *
 * PART 1 — FOR HUMANS: Big Play, Pause and Stop buttons that read the visible text aloud with the device's own voice.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Reusable Read Aloud control. It hides itself when the host has no speech engine, reads only after
 * the keeper presses Play, and stops when the text changes or the control unmounts.
 */
import { useEffect, useState } from 'react';
import {
  isReadAloudSupported,
  pauseReadAloud,
  playReadAloud,
  stopReadAloud,
} from '../app/ports/readAloud';

type Phase = 'idle' | 'speaking' | 'paused';

const BUTTON =
  'min-h-11 px-3.5 rounded-xl border text-sm font-semibold inline-flex items-center justify-center disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--workspace-sage)]';

export default function ReadAloudControl({ text }: { text: string }) {
  const [phase, setPhase] = useState<Phase>('idle');
  const supported = isReadAloudSupported();
  const hasText = text.trim().length > 0;

  useEffect(() => {
    stopReadAloud();
    setPhase('idle');
    return () => {
      stopReadAloud();
    };
  }, [text]);

  if (!supported || !hasText) return null;

  return (
    <div
      role="group"
      aria-label="Read aloud"
      className="flex flex-wrap items-center gap-2 px-4 sm:px-6 py-3 border-b border-[var(--workspace-border)]"
    >
      <span className="text-xs font-semibold text-[var(--workspace-muted)]">Read aloud</span>
      <button
        type="button"
        disabled={phase === 'speaking'}
        onClick={() => {
          const started = playReadAloud(text, {
            onStart: () => setPhase('speaking'),
            onEnd: () => setPhase('idle'),
            onError: () => setPhase('idle'),
          });
          if (started) setPhase('speaking');
        }}
        className={`${BUTTON} border-[var(--workspace-sage)] bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)]`}
      >
        Play
      </button>
      <button
        type="button"
        disabled={phase !== 'speaking'}
        onClick={() => {
          if (pauseReadAloud()) setPhase('paused');
        }}
        className={`${BUTTON} border-[var(--workspace-border)] bg-[var(--workspace-surface)] text-[var(--workspace-ink)]`}
      >
        Pause
      </button>
      <button
        type="button"
        disabled={phase === 'idle'}
        onClick={() => {
          stopReadAloud();
          setPhase('idle');
        }}
        className={`${BUTTON} border-[var(--workspace-border)] bg-[var(--workspace-surface)] text-[var(--workspace-ink)]`}
      >
        Stop
      </button>
    </div>
  );
}

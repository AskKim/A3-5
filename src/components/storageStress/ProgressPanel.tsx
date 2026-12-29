/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The progress panel: phase word, live row count, elapsed time and the progress bar.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Moved verbatim out of `src/components/StorageStressPage.tsx` (R10(a)).
 */

import { CARD_CLASS, CLS_1, CLS_6 } from './classNames';
import { formatDuration } from './format';
import type { RunPhase } from './types';

interface ProgressPanelProps {
  readonly phase: RunPhase;
  readonly clearPlanned: number;
  readonly clearDone: number;
  readonly elapsedMs: number;
  readonly rowsWritten: number;
  readonly rowsPlanned: number;
  readonly rowsBeforeRun: number;
}

export function ProgressPanel({
  phase,
  clearPlanned,
  clearDone,
  elapsedMs,
  rowsWritten,
  rowsPlanned,
  rowsBeforeRun,
}: ProgressPanelProps) {
  return (
    <section className={`${CARD_CLASS} space-y-2`} aria-labelledby="storage-stress-progress-title">
      <h2
        id="storage-stress-progress-title"
        className={CLS_1}
      >
        {phase === 'removing'
          ? `Removing ${clearPlanned.toLocaleString('en-US')} rows`
          : phase === 'backup'
            ? 'Taking a local backup'
            : phase === 'building'
              ? 'Building the rows'
              : phase === 'writing'
                ? 'Writing the rows'
                : phase === 'estimate'
                  ? 'Reading the space used'
                  : 'Working'}
      </h2>
      {phase === 'removing' ? (
        <p className={CLS_6}>
          {Math.max(0, clearPlanned - clearDone).toLocaleString('en-US')} left ·{' '}
          {formatDuration(elapsedMs)}
        </p>
      ) : (
        <p className={CLS_6}>
          {rowsWritten.toLocaleString('en-US')} of {rowsPlanned.toLocaleString('en-US')} rows
          this run · {rowsBeforeRun.toLocaleString('en-US')} already on disk ·{' '}
          {formatDuration(elapsedMs)}
        </p>
      )}
      <div
        className="h-2 w-full overflow-hidden rounded-full bg-[var(--workspace-subtle)]"
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={Math.max(1, phase === 'removing' ? clearPlanned : rowsPlanned)}
        aria-valuenow={phase === 'removing' ? clearDone : rowsWritten}
      >
        <div
          className="h-full bg-[var(--workspace-sage)] transition-[width] duration-150"
          style={{
            width: `${Math.min(
              100,
              Math.round(
                (phase === 'removing'
                  ? clearDone / Math.max(1, clearPlanned)
                  : rowsWritten / Math.max(1, rowsPlanned)) * 100
              )
            )}%`,
          }}
        />
      </div>
    </section>
  );
}

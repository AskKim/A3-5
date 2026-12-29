/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The Last numbers panel: the live counter and its time, kept until the keeper presses Dismiss.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Moved verbatim out of `src/components/StorageStressPage.tsx` (R10(a)).
 */

import type { StorageStressPresetId } from '@domain/storageStress';
import { CARD_CLASS, CLASSES, CLS_1, CLS_4, CLS_6, CLS_9 } from './classNames';
import { formatDuration } from './format';
import { PRESET_LABELS } from './types';

interface LastNumbersPanelProps {
  readonly activePreset: StorageStressPresetId | null;
  readonly setNumbersDismissed: (next: boolean) => void;
  readonly rowsWritten: number;
  readonly rowsPlanned: number;
  readonly rowsBeforeRun: number;
  readonly elapsedMs: number;
}

export function LastNumbersPanel({
  activePreset,
  setNumbersDismissed,
  rowsWritten,
  rowsPlanned,
  rowsBeforeRun,
  elapsedMs,
}: LastNumbersPanelProps) {
  return (
    <section
      className={`${CARD_CLASS} space-y-2`}
      aria-labelledby="storage-stress-numbers-title"
    >
      <div className={CLS_9}>
        <h2
          id="storage-stress-numbers-title"
          className={CLS_1}
        >
          Last numbers{activePreset ? `: ${PRESET_LABELS[activePreset]}` : ''}
        </h2>
        <button
          type="button"
          onClick={() => setNumbersDismissed(true)}
          className={`${CLASSES.BUTTON} min-h-[40px]`}
        >
          <span>Dismiss</span>
        </button>
      </div>
      <p className={CLS_6}>
        {rowsWritten.toLocaleString('en-US')} of {rowsPlanned.toLocaleString('en-US')} rows
        this run · {rowsBeforeRun.toLocaleString('en-US')} already on disk ·{' '}
        {formatDuration(elapsedMs)}
      </p>
      <p className={CLS_4}>
        The count and the time describe this run only. Rows that were already in the set are
        named apart from the rows it wrote. These stay on screen until you press Dismiss.
      </p>
    </section>
  );
}

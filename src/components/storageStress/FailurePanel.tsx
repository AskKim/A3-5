/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The Failed panel: the named failure, its numbers and the way forward.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Moved verbatim out of `src/components/StorageStressPage.tsx` (R10(a)).
 */

import { AlertTriangle } from 'lucide-react';
import { CARD_CLASS, CLS_3, CLS_4, CLS_5 } from './classNames';
import { failureTitle, formatDuration } from './format';
import { RUN_LABELS, type FailureReport } from './types';

export function FailurePanel({ failure }: { readonly failure: FailureReport }) {
  return (
    <section
      className={`${CARD_CLASS} space-y-1 border-[var(--workspace-danger)]`}
      aria-labelledby="storage-stress-failure-title"
    >
      <h2
        id="storage-stress-failure-title"
        className={CLS_5}
      >
        <AlertTriangle className="h-4 w-4 text-[var(--workspace-danger)]" aria-hidden="true" />
        Failed: {failureTitle(failure.kind)}
      </h2>
      <p className={CLS_3}>
        {failure.presetId === 'clear'
          ? `Clear stopped after ${formatDuration(failure.elapsedMs)} with ${failure.rows.toLocaleString('en-US')} row${failure.rows === 1 ? '' : 's'} removed. Message: ${failure.message}`
          : `${failure.rows.toLocaleString('en-US')} row${failure.rows === 1 ? '' : 's'} written before the failure, ${RUN_LABELS[failure.presetId]} run, after ${formatDuration(failure.elapsedMs)}. Message: ${failure.message}`}
      </p>
      <p className={CLS_4}>
        {failure.presetId === 'clear'
          ? 'The remaining marked rows stay on the page. Press Clear again to remove them.'
          : 'Clear the marked rows to remove the partial set, then try a smaller size.'}
      </p>
    </section>
  );
}

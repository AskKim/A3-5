/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The Last run panel: the record a hard crash could not take with it.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Moved verbatim out of `src/components/StorageStressPage.tsx` (R10(a)).
 */

import { formatLocalDateTime } from '../../domain/localeFormatter';
import { CARD_CLASS, CLS_1, CLS_2, CLS_3 } from './classNames';
import { formatDuration } from './format';
import { RUN_LABELS, type LastRunRecord } from './types';

export function LastRunPanel({ lastRun }: { readonly lastRun: LastRunRecord }) {
  return (
    <section
      className={`${CARD_CLASS} space-y-1 ${
        lastRun.endedAtIso === null ? 'border-[var(--workspace-danger)]' : ''
      }`}
      aria-labelledby="storage-stress-last-run-title"
    >
      <h2
        id="storage-stress-last-run-title"
        className={CLS_1}
      >
        Last run
      </h2>
      <p className={CLS_3}>
        Device: {lastRun.deviceLine}. Size: {RUN_LABELS[lastRun.presetId]}. Last heartbeat:{' '}
        {formatLocalDateTime(lastRun.heartbeatAtIso)} with{' '}
        {lastRun.rowsWritten.toLocaleString('en-US')} rows written in{' '}
        {formatDuration(lastRun.elapsedMs)}.
      </p>
      <p className={CLS_2}>
        {lastRun.endedAtIso === null
          ? 'This run was cut off. The tab died or the device restarted before it finished. Clear the marked rows to recover the space.'
          : lastRun.endedAs === 'failed'
            ? `This run ended with a failure at ${formatLocalDateTime(lastRun.endedAtIso)}.`
            : `This run ended normally at ${formatLocalDateTime(lastRun.endedAtIso)}.`}
      </p>
    </section>
  );
}

/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The Finished panel: rows, seconds, rows per second, bytes written and the space the site uses.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Moved verbatim out of `src/components/StorageStressPage.tsx` (R10(a)).
 */

import { formatStorageStressBytes } from '@domain/storageStress';
import { CARD_CLASS, CLS_1, CLS_3, CLS_4, CLS_7 } from './classNames';
import { formatSeconds, formatStressBytes, rowsPerSecond } from './format';
import { PRESET_LABELS, type RunReport } from './types';

interface FinishedReportPanelProps {
  readonly report: RunReport;
  readonly deviceLine: string;
  readonly promisedPhotoBytes: number | null;
  readonly promisedPhotoTextBytes: number | null;
}

export function FinishedReportPanel({
  report,
  deviceLine,
  promisedPhotoBytes,
  promisedPhotoTextBytes,
}: FinishedReportPanelProps) {
  return (
    <section
      className={`${CARD_CLASS} space-y-1`}
      aria-labelledby="storage-stress-report-title"
    >
      <h2
        id="storage-stress-report-title"
        className={CLS_1}
      >
        Finished: {PRESET_LABELS[report.presetId]}
      </h2>
      <p className={CLS_7}>
        {report.rows.toLocaleString('en-US')} rows in {formatSeconds(report.elapsedMs)}
      </p>
      <p className={CLS_3}>
        {rowsPerSecond(report.rows, report.elapsedMs).toLocaleString('en-US')} rows per second.
        Device: {deviceLine}.
      </p>
      <ul className="list-disc space-y-1 pl-4 text-[10px] leading-relaxed text-[var(--workspace-muted)]">
        <li>
          <strong>Rows:</strong> the animals, litters, photos and the one species row this run
          wrote. A litter counts once; its weigh-ins travel inside it, so this is not the number
          of database records.
        </li>
        <li>
          <strong>Seconds:</strong> from the local backup before the first write to the last
          write, on this device. They say how long the run took, not how fast the storage is.
        </li>
        <li>
          <strong>Rows per second:</strong> the rows above divided by those seconds, rounded.
          This is the figure to compare across phones.
        </li>
        <li>
          <strong>Space this site uses in this browser:</strong>{' '}
          {report.estimateUnsupported
            ? 'not reported by this browser.'
            : `${formatStressBytes(report.bytesOnDisk)} from navigator.storage.estimate(). It is the whole site's footprint, not this set's, and it can stay flat or go down between sizes.`}
        </li>
        <li>
          <strong>Bytes written by this run (includes rewrites):</strong>{' '}
          {formatStorageStressBytes(report.bytesWritten)} of database writes.{' '}
          {promisedPhotoBytes !== null
            ? `That covers the ${formatStressBytes(promisedPhotoBytes)} of decoded photo bytes this set writes (about ${formatStressBytes(
                promisedPhotoTextBytes ?? 0
              )} as base64 text in the database).`
            : ''}{' '}
          This is the cost of the rows above on this device, and the figure to compare between
          sizes: it grows with the set, not with the square of it.
        </li>
      </ul>
      <p className={CLS_4}>
        Reload the app to open the bloated workspace. On Apple devices the memory part of the
        device line is expected to be blank.
      </p>
    </section>
  );
}

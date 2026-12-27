/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The Find the edge report panel: where the phone refused or where the tool stopped at its cap.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Moved verbatim out of `src/components/StorageStressPage.tsx` (R10(a)).
 */

import { Activity } from 'lucide-react';
import {
  describeStorageStressGrowthCap,
  formatStorageStressBytes,
  type StorageStressGrowthBatch,
} from '@domain/storageStress';
import { CARD_CLASS, CLS_2, CLS_3, CLS_4, CLS_5, CLS_7 } from './classNames';
import { formatSeconds, formatStressBytes } from './format';
import type { EdgeReport } from './types';

interface EdgeReportPanelProps {
  readonly edgeReport: EdgeReport;
  readonly edgeBatches: readonly StorageStressGrowthBatch[];
  readonly markedCount: number;
}

export function EdgeReportPanel({ edgeReport, edgeBatches, markedCount }: EdgeReportPanelProps) {
  return (
    <section
      className={`${CARD_CLASS} space-y-1 ${
        edgeReport.refusalKind ? 'border-[var(--workspace-danger)]' : ''
      }`}
      aria-labelledby="storage-stress-edge-title"
    >
      <h2
        id="storage-stress-edge-title"
        className={CLS_5}
      >
        <Activity className="h-4 w-4 text-[var(--workspace-terracotta)]" aria-hidden="true" />
        {edgeReport.refusalKind
          ? 'Where this phone stopped'
          : edgeReport.capReason
            ? 'The tool stopped at its cap'
            : 'This phone held every batch'}
      </h2>
      <p className={CLS_7}>
        {edgeReport.refusalKind
          ? `Refused at ${edgeReport.rows.toLocaleString('en-US')} rows, in the ${(
              edgeReport.refusedBatch?.animals ?? 0
            ).toLocaleString('en-US')}-animal batch.`
          : edgeReport.capReason
            ? "Stopped at the tool's cap; this phone did not refuse."
            : `No refusal: every batch fitted, ${edgeReport.rows.toLocaleString(
                'en-US'
              )} rows in all.`}
      </p>
      {edgeReport.capReason ? (
        <p className={CLS_2}>
          The cap is {describeStorageStressGrowthCap()}.
        </p>
      ) : null}
      <p className={CLS_3}>
        {edgeReport.batchesDone.toLocaleString('en-US')} of{' '}
        {edgeBatches.length.toLocaleString('en-US')} batches written in{' '}
        {formatSeconds(edgeReport.elapsedMs)}. Bytes written by this run (includes rewrites):{' '}
        {formatStorageStressBytes(edgeReport.bytesWritten)}. Space this site uses in this
        browser:{' '}
        {edgeReport.bytesOnDisk === null
          ? 'not reported by this browser.'
          : `${formatStressBytes(edgeReport.bytesOnDisk)} from navigator.storage.estimate().`}
      </p>
      <p className={CLS_4}>
        Bytes written counts every batch&apos;s write, and each batch rewrites the whole
        database image, so it is much larger than the space the rows finally take. The space
        figure is the browser&apos;s estimate for this whole site.
      </p>
      {edgeReport.refusalMessage ? (
        <p className={CLS_2}>
          The refusal: {edgeReport.refusalMessage}
        </p>
      ) : null}
      <p className={CLS_4}>
        Rows marked for Clear: {markedCount.toLocaleString('en-US')}. Clear removes the stress
        rows, the photos they hold and this app&apos;s duplicate copy, then reports the space it
        freed.
      </p>
    </section>
  );
}

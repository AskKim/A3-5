/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The small withdrawal strip on the species dashboard. It says how many active
 * medication holds the species has, or that there are none today, and offers Print Hold Board to
 * open the large-print black-and-white barn poster.
 * PART 2 — FOR AI / DEVELOPERS: Mounted only while the hidden `withdrawal-poster` module is on.
 * Owns the poster preview's open state so the dashboard carries none of it. The poster builder and
 * the lazy print modal leave the keeper build with this module's stub.
 */

import { Printer } from 'lucide-react';
import { ComponentProps, Suspense, useMemo, useState } from 'react';
import { formatReadableDate } from '../domain/models';
import {
  buildWithdrawalHoldPosterHtml,
  buildWithdrawalHoldPosterRows,
} from '@askkim/care-log/withdrawalHoldPoster';
import { InlineChunkBoundary, retryableLazyNamedRoute } from '@utils/lazyRoute';
import type { WithdrawalPosterPluginProps } from './WithdrawalPosterPluginProps';

const PrintPreviewModal = retryableLazyNamedRoute<
  ComponentProps<typeof import('./PrintPreviewModal')['PrintPreviewModal']>
>(() => import('./PrintPreviewModal'), 'PrintPreviewModal', 'Withdrawal hold board preview');

export function WithdrawalPoster({ state }: WithdrawalPosterPluginProps) {
  const { activeData, settings, today } = state;
  const [previewOpen, setPreviewOpen] = useState(false);
  const speciesName = activeData.speciesProfile.name;
  const animals = activeData.activeAnimals;
  const careLogs = activeData.careLogs;

  const rows = useMemo(
    () =>
      buildWithdrawalHoldPosterRows({
        animals,
        careLogs,
        speciesName,
        todayIso: today,
      }),
    [animals, careLogs, speciesName, today]
  );
  const missingDateCount = rows.filter((row) => row.missingClearDate).length;
  const document = useMemo(
    () =>
      previewOpen
        ? buildWithdrawalHoldPosterHtml({
            animals,
            careLogs,
            speciesName,
            workspaceName: settings.workspaceName,
            todayIso: today,
          })
        : null,
    [previewOpen, animals, careLogs, speciesName, settings.workspaceName, today]
  );

  return (
    <>
      <section
        aria-label={`${speciesName} withdrawal holds`}
        className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-surface)] px-3 py-2"
      >
        <p role="status" aria-live="polite" className="min-w-0 text-xs text-[var(--workspace-ink)]">
          {rows.length > 0 ? (
            <>
              <strong>
                {rows.length} active withdrawal hold{rows.length === 1 ? '' : 's'}
              </strong>
              {missingDateCount > 0
                ? ` · ${missingDateCount} missing clear date${missingDateCount === 1 ? '' : 's'} — HOLD`
                : ''}
            </>
          ) : (
            <>
              No active withdrawal holds as of{' '}
              <time dateTime={today}>{formatReadableDate(today)}</time>
            </>
          )}
        </p>
        <button
          type="button"
          onClick={() => setPreviewOpen(true)}
          aria-haspopup="dialog"
          title="Print the large-print withdrawal hold poster for the barn"
          className="min-h-11 min-w-11 px-3 py-1.5 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] text-xs font-semibold text-[var(--workspace-ink)] inline-flex items-center gap-1.5 whitespace-nowrap hover:bg-[var(--workspace-subtle)]"
        >
          <Printer className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Print Hold Board</span>
        </button>
      </section>
      {document && (
        <InlineChunkBoundary label="the withdrawal hold board preview">
          <Suspense fallback={null}>
            <PrintPreviewModal
              title={document.title}
              filename={document.filename}
              htmlContent={document.html}
              moduleBadgeId="withdrawal-poster"
              onClose={() => setPreviewOpen(false)}
            />
          </Suspense>
        </InlineChunkBoundary>
      )}
    </>
  );
}

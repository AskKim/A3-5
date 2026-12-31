/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Thin host wrapper for the withdrawal hold strip on the species dashboard.
 * PART 2 — FOR AI / DEVELOPERS: Delegates UI and hold-board generation to
 * `@askkim/care-log/WithdrawalPoster` while supplying the host's lazy `PrintPreviewModal` boundary
 * so the plugin never imports app modals or lazy-route helpers.
 */

import { ComponentProps, Suspense } from 'react';
import { WithdrawalPoster as PluginWithdrawalPoster } from '@askkim/care-log/WithdrawalPoster';
import { InlineChunkBoundary, retryableLazyNamedRoute } from '@utils/lazyRoute';
import type { WithdrawalPosterPluginProps } from './WithdrawalPosterPluginProps';

const PrintPreviewModal = retryableLazyNamedRoute<
  ComponentProps<typeof import('./PrintPreviewModal')['PrintPreviewModal']>
>(() => import('./PrintPreviewModal'), 'PrintPreviewModal', 'Withdrawal hold board preview');

export function WithdrawalPoster({ state }: WithdrawalPosterPluginProps) {
  return (
    <PluginWithdrawalPoster
      state={state}
      renderPrintPreview={(document, onClose) => (
        <InlineChunkBoundary label="the withdrawal hold board preview">
          <Suspense fallback={null}>
            <PrintPreviewModal
              title={document.title}
              filename={document.filename}
              htmlContent={document.html}
              moduleBadgeId="withdrawal-poster"
              onClose={onClose}
            />
          </Suspense>
        </InlineChunkBoundary>
      )}
    />
  );
}

/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Loads the print preview sheet only when someone clicks Print or Preview,
 * so everyday pages open much faster.
 * PART 2 — FOR AI / DEVELOPERS: Single shared lazy import site for `PrintPreviewModal` wrapped in
 * `InlineChunkBoundary` + `Suspense` so routes drop ~297 transitive modules from initial load
 * without fragmenting Rollup into multiple duplicate lazy-import sites.
 */

import { type ComponentProps, Suspense } from 'react';
import { InlineChunkBoundary, retryableLazyNamedRoute } from '@utils/lazyRoute';

type PrintPreviewModalProps = ComponentProps<
  typeof import('./PrintPreviewModal')['PrintPreviewModal']
>;

const PrintPreviewModalImpl = retryableLazyNamedRoute<PrintPreviewModalProps>(
  () => import('./PrintPreviewModal'),
  'PrintPreviewModal',
  'Print preview'
);

export function LazyPrintPreviewModal(props: PrintPreviewModalProps) {
  return (
    <InlineChunkBoundary label="the print preview">
      <Suspense fallback={null}>
        <PrintPreviewModalImpl {...props} />
      </Suspense>
    </InlineChunkBoundary>
  );
}

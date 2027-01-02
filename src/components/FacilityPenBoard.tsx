/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: A board of your physical cages, hutches and pastures, grouped by workspace row, showing what is in each one and how full it is.
 * PART 2 — FOR AI / DEVELOPERS: Thin host wrapper delegating to `@askkim/cages/FacilityPenBoard`
 * with the app's `PrintPreviewModal` and `DialogShell` injected.
 */

import { ComponentProps, Suspense } from 'react';
import { FacilityPenBoard as PluginFacilityPenBoard } from '@askkim/cages/FacilityPenBoard';
import { InlineChunkBoundary, retryableLazyNamedRoute } from '@utils/lazyRoute';
import { DialogShell } from './DialogShell';
import type { FacilityPenBoardProps } from './FacilityPenBoardPluginProps';

const PrintPreviewModal = retryableLazyNamedRoute<
  ComponentProps<typeof import('./PrintPreviewModal')['PrintPreviewModal']>
>(() => import('./PrintPreviewModal'), 'PrintPreviewModal', 'Cage card print preview');

export type { FacilityPenBoardProps } from './FacilityPenBoardPluginProps';

export function FacilityPenBoard(props: FacilityPenBoardProps) {
  return (
    <PluginFacilityPenBoard
      {...props}
      renderPrintPreview={(preview) => (
        <InlineChunkBoundary label="the print preview">
          <Suspense fallback={null}>
            <PrintPreviewModal
              title={preview.title}
              filename={preview.filename}
              htmlContent={preview.htmlContent}
              onClose={preview.onClose}
            />
          </Suspense>
        </InlineChunkBoundary>
      )}
      renderDialogShell={(shell) => (
        <DialogShell
          dialogRef={shell.dialogRef}
          ariaLabel={shell.ariaLabel}
          onBackdropDismiss={shell.onBackdropDismiss}
          className={shell.className}
        >
          {shell.children}
        </DialogShell>
      )}
    />
  );
}

/**
 * @license
 * SPDX-FileCopyrightText: 2024-2026 AskKim
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Print-preview modal stub for the herd overlays suite: renders the props the overlay forwards
 * and calls its toolbar callbacks so the suite can assert the overlay's own decision.
 */
import type { ReactNode } from 'react';

export function createPrintPreviewModalMock(probe: { throwPrint: boolean }) {
  return {
    PrintPreviewModal: (props: {
      title?: string;
      filename?: string;
      htmlContent?: string;
      includePrimaryPhoto?: boolean;
      includeCageCardQr?: boolean;
      onToggleIncludePrimaryPhoto?: (include: boolean) => void;
      onToggleIncludeCageCardQr?: (include: boolean) => void;
      onDownloadPdf?: () => Promise<void>;
      onClose?: () => void;
      onUpdateBreederLogo?: (dataUrl: string) => void;
      extraToolbarContent?: ReactNode;
      headerNotice?: ReactNode;
    }) => {
      if (probe.throwPrint) throw new Error('print preview crashed');
      return (
        <div role="dialog" aria-label="Print Preview Stub">
          <span data-testid="preview-title">{props.title}</span>
          <span data-testid="preview-filename">{props.filename}</span>
          <span data-testid="preview-html">{props.htmlContent}</span>
          <span data-testid="preview-photo">{String(props.includePrimaryPhoto)}</span>
          <span data-testid="preview-qr">{String(props.includeCageCardQr)}</span>
          {props.onToggleIncludePrimaryPhoto ? (
            <button type="button" onClick={() => props.onToggleIncludePrimaryPhoto?.(true)}>
              toggle-photo
            </button>
          ) : null}
          {props.onToggleIncludeCageCardQr ? (
            <button type="button" onClick={() => props.onToggleIncludeCageCardQr?.(false)}>
              toggle-qr
            </button>
          ) : null}
          {props.onDownloadPdf ? (
            <button type="button" onClick={() => void props.onDownloadPdf?.()}>
              download-pdf
            </button>
          ) : null}
          {props.onUpdateBreederLogo ? (
            <button
              type="button"
              onClick={() => props.onUpdateBreederLogo?.('data:image/png;base64,LOGO')}
            >
              update-breeder-logo
            </button>
          ) : null}
          <button type="button" onClick={() => props.onClose?.()}>
            close-preview
          </button>
          {props.extraToolbarContent}
          {props.headerNotice}
        </div>
      );
    },
  };
}

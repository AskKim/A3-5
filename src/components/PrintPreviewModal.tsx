/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The sandboxed print preview dialog for pedigrees, cards and documents: options, preview stage, zoom and file actions.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Composes the `print-preview/` panels and `printPreview/` hooks around one preview document.
 */

import { useEffect, useId, useRef } from 'react';
import { MIN_READABLE_BLANK_PRINT_SCALE } from '../domain/printPageBox';
import { isAppRouteEnabled } from '@app/ModuleHider';
import { useAccessibleDialog } from '@utils/useAccessibleDialog';
import { DialogShell } from './DialogShell';
import { ModuleBadge } from './ModuleBadgeInspectorHost';
import { BinderOptionsPanel, Ink } from './print-preview/BinderOptionsPanel';
import { BatchPrintPanel } from './print-preview/BatchPrintPanel';
import { PedigreeStylePanel } from './print-preview/PedigreeStylePanel';
import { Watermark } from './Watermark';
import { PreviewNotices } from './print-preview/PreviewNotices';
import { FooterActionRow } from './printPreview/FooterActionRow';
import { PreviewStageBlock } from './printPreview/PreviewStageBlock';
import { PdfPrintWarningHost } from './printPreview/PdfPrintWarningBanner';
import { HeaderBlock } from './printPreview/HeaderBlock';
import { usePrintPreviewZoom } from './printPreview/usePrintPreviewZoom';
import { usePrintPreviewPrintStage } from './printPreview/usePrintPreviewPrintStage';
import { usePrintPreviewFileActions } from './printPreview/usePrintPreviewFileActions';
import { usePrintPreviewLogoSummary } from './printPreview/usePrintPreviewLogoSummary';
import type { PrintPreviewController, PrintPreviewModalProps } from './printPreview/shared';

export { formatPrintPreviewFileError } from './printPreview/shared';
export { guardShareAttempt, runPrintPreviewFileAction, SHARE_ANSWER_TIMEOUT_MS } from './printPreview/attempts';

export function PrintPreviewModal(props: PrintPreviewModalProps) {
  const {
    title,
    moduleBadgeId,
    filename,
    htmlContent,
    headerNotice,
    includePrimaryPhoto,
    onToggleIncludePrimaryPhoto,
    includeCageCardQr,
    onToggleIncludeCageCardQr,
    pedigreePrintOptions,
    onChangePedigreePrintOptions,
    pedigreeDocMode = 'formal_certificate',
    onChangePedigreeDocMode,
    breederLogoDataUrl,
    onUpdateBreederLogo,
    onDownloadPdf,
    binderPrintOptions,
    onChangeBinderPrintOptions,
    binderArchivedCount = 0,
    batchPrintOptions,
    onChangeBatchPrintOptions,
    batchAnimalCount = 0,
    batchPageCount = 0,
    batchPhotoHydrating = false,
    extraToolbarContent,
    mailtoUrl,
    plainTextSummary,
    onClose,
} = props;
  const shareReasonId = useId();
  const isMountedRef = useRef(true);
  const dialogRef = useAccessibleDialog({ isOpen: true, onClose });
  const z = usePrintPreviewZoom(htmlContent);
  const p = usePrintPreviewPrintStage(htmlContent, title, z.iframeRef, z.printFitScale, z.printFitSheetWidth);
  const f = usePrintPreviewFileActions(filename, htmlContent, title, onDownloadPdf, isMountedRef);
  const l = usePrintPreviewLogoSummary(props, isMountedRef, f.dismissFileActionError, f.setFileActionError);

  useEffect(() => {
    isMountedRef.current = true;
    document.body.classList.add('print-preview-open');
    return () => {
      isMountedRef.current = false;
      document.body.classList.remove('print-preview-open');
      if (z.wheelSyncTimerRef.current !== null) {
        window.clearTimeout(z.wheelSyncTimerRef.current);
      }
      if (p.printFallbackTimerRef.current !== null) {
        window.clearTimeout(p.printFallbackTimerRef.current);
      }
      if (p.printSafetyTimerRef.current !== null) {
        window.clearTimeout(p.printSafetyTimerRef.current);
      }
      if (l.copiedSummaryTimerRef.current !== null) {
        window.clearTimeout(l.copiedSummaryTimerRef.current);
      }
      p.cleanupPrintStageRef.current?.();
      p.cleanupPrintStageRef.current = null;
      z.cleanupDocListenersRef.current?.();
      z.cleanupDocListenersRef.current = null;
    };
  }, []);

  const controller: PrintPreviewController = {
    applyZoomCentered: z.applyZoomCentered,
    batchAnimalCount,
    batchPageCount,
    batchPhotoHydrating,
    binderArchivedCount,
    canShareHtml: f.canShareHtml,
    copiedSummary: l.copiedSummary,
    copiedSummaryTimerRef: l.copiedSummaryTimerRef,
    dismissFileActionError: f.dismissFileActionError,
    docSize: z.docSize,
    effectiveBreederLogoUrl: l.effectiveBreederLogoUrl,
    fileActionBusy: f.fileActionBusy,
    fileActionError: f.fileActionError,
    fitZoom: z.fitZoom,
    handleDownloadHtm: f.handleDownloadHtm,
    handleDownloadPdf: f.handleDownloadPdf,
    handleIframeLoad: z.handleIframeLoad,
    handlePrint: p.handlePrint,
    handleShareHtm: f.handleShareHtm,
    handleUploadPreviewLogo: l.handleUploadPreviewLogo,
    pedigreeDocMode,
    iframeRef: z.iframeRef,
    isMountedRef,
    logoInputRef: l.logoInputRef,
    logoUploading: l.logoUploading,
    printBlockedMessage: p.printBlockedMessage,
    shareFallbackNotice: f.shareFallbackNotice,
    printFitNotice: z.printFitNote
      ? z.printFitNote
      : z.printFitScale !== null && z.printFitScale < MIN_READABLE_BLANK_PRINT_SCALE
        ? `${
            z.printFitDepth ? `At ${z.printFitDepth} generations this` : 'This'
          } sheet prints at ${Math.round(z.printFitScale * 100)}% to fit on one page. The writing lines are ${
            z.printFitScale < 0.6 ? 'very small' : 'small'
          }; choose 3 generations for more room.`
        : null,
    setCopiedSummary: l.setCopiedSummary,
    setFileActionError: f.setFileActionError,
    setPrintBlockedMessage: p.setPrintBlockedMessage,
    shareReasonId,
    sizerRef: z.sizerRef,
    viewportRef: z.viewportRef,
    zoom: z.zoom,
    zoomLabelRef: z.zoomLabelRef,
  };

  return (
    <DialogShell
      dialogRef={dialogRef}
      ariaLabel={title}
      onBackdropDismiss={onClose}
      className="print-preview-dialog fixed inset-0 kb-overlay z-(--z-modal) bg-black/55 backdrop-blur-xs flex items-center justify-center"
    >
      <div className="print-preview-panel relative bg-[var(--workspace-surface)] border border-[var(--workspace-border)] rounded-2xl w-full max-w-5xl h-full max-h-full flex flex-col overflow-auto shadow-2xl">
        <HeaderBlock moduleBadgeId={moduleBadgeId} badge={ModuleBadge} />
        <FooterActionRow {...props} {...controller} />
        <Ink frame={z.iframeRef} />
        <PedigreeStylePanel {...props} {...controller} />
        <BinderOptionsPanel {...props} {...controller} cagesEnabled={isAppRouteEnabled('cages')} />
        <Watermark {...props} />
        <BatchPrintPanel
          {...props}
          {...controller}
          cageCardsEnabled={isAppRouteEnabled('cage-cards')}
          qrCodesEnabled={isAppRouteEnabled('qr-codes')}
        />
        <PreviewNotices {...props} {...controller} />
        <PreviewStageBlock {...props} {...controller} />
      </div>
      {/* The printability question rides with the preview, because every PDF download starts here. */}
      <PdfPrintWarningHost />
    </DialogShell>
  );
}

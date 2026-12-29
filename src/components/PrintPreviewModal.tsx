/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import React, { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import { isImageFileLike, sanitizeSafeRasterImageDataUrl } from '../domain/inputSanitization';
import { MIN_READABLE_BLANK_PRINT_SCALE } from '../domain/printPageBox';
import { usePlatformBridge } from '@app/PlatformBridgeContext';
import { isAppRouteEnabled } from '@app/ModuleHider';
import { getDiagnosticsPort } from '../app/ports/diagnostics';
import { getImageOptimizerPort } from '../app/ports/imageOptimizer';
import { useAccessibleDialog } from '@utils/useAccessibleDialog';
import { DialogShell } from './DialogShell';
import { ModuleBadge } from './ModuleBadgeInspectorHost';
import {
  canShareHtmlDocument,
  downloadTextFile,
  SHARE_SHEET_MAX_FILE_BYTES,
  shareTextFileOrDownload,
} from '@utils/webFileActions';
import { BinderOptionsPanel, Ink } from './print-preview/BinderOptionsPanel';
import { BatchPrintPanel } from './print-preview/BatchPrintPanel';
import { PedigreeStylePanel } from './print-preview/PedigreeStylePanel';
import { Watermark } from './Watermark';
import { PreviewNotices } from './print-preview/PreviewNotices';
import { FooterActionRow } from './printPreview/FooterActionRow';
import { PreviewStageBlock } from './printPreview/PreviewStageBlock';
import { PdfPrintWarningHost } from './printPreview/PdfPrintWarningBanner';
import {
  SHARE_ANSWER_TIMEOUT_MS,
  guardShareAttempt,
  runPrintPreviewFileAction,
} from './printPreview/attempts';
import type {
  PrintPreviewController,
  PrintPreviewFileActionKind,
  PrintPreviewFileError,
  PrintPreviewModalProps,
} from './printPreview/shared';

export { formatPrintPreviewFileError } from './printPreview/shared';
export { guardShareAttempt, runPrintPreviewFileAction, SHARE_ANSWER_TIMEOUT_MS } from './printPreview/attempts';
import { usePrintPreviewZoom } from './printPreview/usePrintPreviewZoom';
import { usePrintPreviewPrintStage } from './printPreview/usePrintPreviewPrintStage';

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
  const [fileActionBusy, setFileActionBusy] = useState<PrintPreviewFileActionKind | null>(null);
  const [fileActionError, setFileActionError] = useState<PrintPreviewFileError | null>(null);
  const [shareFallbackNotice, setShareFallbackNotice] = useState<string | null>(null);
  const [logoUploading, setLogoUploading] = useState(false);
  const [copiedSummary, setCopiedSummary] = useState(false);
  const logoInputRef = useRef<HTMLInputElement | null>(null);
  const isMountedRef = useRef(true);
  const fileActionInFlightRef = useRef(false);
  const lastFileToastIdRef = useRef<string | null>(null);
  const copiedSummaryTimerRef = useRef<number | null>(null);
  const dialogRef = useAccessibleDialog({ isOpen: true, onClose });
  const z = usePrintPreviewZoom(htmlContent);
  const p = usePrintPreviewPrintStage(
    htmlContent,
    title,
    z.iframeRef,
    z.printFitScale,
    z.printFitSheetWidth
  );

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
      if (copiedSummaryTimerRef.current !== null) {
        window.clearTimeout(copiedSummaryTimerRef.current);
      }
      p.cleanupPrintStageRef.current?.();
      p.cleanupPrintStageRef.current = null;
      z.cleanupDocListenersRef.current?.();
      z.cleanupDocListenersRef.current = null;
    };
  }, []);

  const dismissFileActionError = useCallback(() => {
    setFileActionError(null);
    if (lastFileToastIdRef.current) {
      getDiagnosticsPort().dismissAsyncErrorToast(lastFileToastIdRef.current);
      lastFileToastIdRef.current = null;
    }
  }, []);

  const executeFileAction = async (
    action: PrintPreviewFileActionKind,
    task: () => Promise<unknown>,
    overrideFilename?: string
  ) => {
    if (fileActionInFlightRef.current) return;
    fileActionInFlightRef.current = true;
    await runPrintPreviewFileAction({
      action,
      filename: overrideFilename || filename,
      task,
      isMounted: () => isMountedRef.current,
      onBeforeStart: () => {
        dismissFileActionError();
        setShareFallbackNotice(null);
        setFileActionBusy(action);
      },
      onError: (formatted, toastId) => {
        lastFileToastIdRef.current = toastId;
        setFileActionError(formatted);
      },
      onFinish: () => {
        fileActionInFlightRef.current = false;
        if (isMountedRef.current) {
          setFileActionBusy(null);
        }
      },
    });
  };

  const handleDownloadHtm = () =>
    executeFileAction('download', () => downloadTextFile(filename, htmlContent, 'text/html'));

  const pdfFilename = useMemo(
    () =>
      filename.toLowerCase().endsWith('.pdf')
        ? filename
        : `${filename.replace(/\.html?$/i, '')}.pdf`,
    [filename]
  );

  const handleDownloadPdf = () => {
    if (!onDownloadPdf) return;
    return executeFileAction('pdf', onDownloadPdf, pdfFilename);
  };

  const effectiveBreederLogoUrl = useMemo(
    () =>
      sanitizeSafeRasterImageDataUrl(
        pedigreePrintOptions?.breederLogoDataUrl !== undefined
          ? pedigreePrintOptions.breederLogoDataUrl
          : breederLogoDataUrl
      ),
    [pedigreePrintOptions?.breederLogoDataUrl, breederLogoDataUrl]
  );

  const handleUploadPreviewLogo = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !onChangePedigreePrintOptions || !pedigreePrintOptions) return;
    dismissFileActionError();
    const showLogoError = () => {
      if (isMountedRef.current) {
        setFileActionError({
          action: 'download',
          title: 'Could Not Load Farm Logo',
          detail:
            'Choose a JPG or PNG logo image.',
        });
      }
    };
    if (!isImageFileLike(file)) {
      showLogoError();
      return;
    }
    setLogoUploading(true);
    try {
      const optimized = await getImageOptimizerPort().optimizeImageFile(file, 'compact');
      const nextUrl = sanitizeSafeRasterImageDataUrl(
        optimized.thumbnailDataUrl || optimized.dataUrl
      );
      if (!nextUrl) {
        throw new Error('Could not process the selected logo image.');
      }
      onUpdateBreederLogo?.(nextUrl);
      onChangePedigreePrintOptions({
        ...pedigreePrintOptions,
        showBreederLogo: true,
        breederLogoDataUrl: nextUrl,
      });
    } catch {
      // Surfaced to user via setFileActionError when still mounted.
      showLogoError();
    } finally {
      if (isMountedRef.current) {
        setLogoUploading(false);
      }
    }
  };

  const platformBridge = usePlatformBridge();
  const canShareHtml = useMemo(
    () => canShareHtmlDocument(filename, platformBridge.getCapabilities().hasNativeBridge),
    [filename, platformBridge]
  );

  const handleShareHtm = () => {
    if (!canShareHtml) {
      return executeFileAction('download', async () => {
        await downloadTextFile(filename, htmlContent, 'text/html');
        if (isMountedRef.current) {
          setShareFallbackNotice(
            'The share sheet is not available here, so the page was saved instead.'
          );
        }
      });
    }
    return executeFileAction('share', () =>
      guardShareAttempt(
        shareTextFileOrDownload({
          filename,
          content: htmlContent,
          mimeType: 'text/html',
          title,
          onFallbackDownload: (reason) => {
            if (!isMountedRef.current) return;
            const limitMb = Math.round(SHARE_SHEET_MAX_FILE_BYTES / (1024 * 1024));
            const safeName = filename.trim();
            const label = safeName ? `"${safeName}"` : 'This page';
            if (reason === 'too_large') {
              setShareFallbackNotice(
                `${label} is larger than ${limitMb} MB, so it downloaded instead of sharing.`
              );
              return;
            }
            setShareFallbackNotice(`${label} was not shared, so it was saved instead.`);
          },
        }),
        SHARE_ANSWER_TIMEOUT_MS
      )
    );
  };
  const controller: PrintPreviewController = {
    applyZoomCentered: z.applyZoomCentered,
    batchAnimalCount,
    batchPageCount,
    batchPhotoHydrating,
    binderArchivedCount,
    canShareHtml,
    copiedSummary,
    copiedSummaryTimerRef,
    dismissFileActionError,
    docSize: z.docSize,
    effectiveBreederLogoUrl,
    fileActionBusy,
    fileActionError,
    fitZoom: z.fitZoom,
    handleDownloadHtm,
    handleDownloadPdf,
    handleIframeLoad: z.handleIframeLoad,
    handlePrint: p.handlePrint,
    handleShareHtm,
    handleUploadPreviewLogo,
    pedigreeDocMode,
    iframeRef: z.iframeRef,
    isMountedRef,
    logoInputRef,
    logoUploading,
    printBlockedMessage: p.printBlockedMessage,
    shareFallbackNotice,
    printFitNotice: z.printFitNote
      ? z.printFitNote
      : z.printFitScale !== null && z.printFitScale < MIN_READABLE_BLANK_PRINT_SCALE
        ? `${
            z.printFitDepth ? `At ${z.printFitDepth} generations this` : 'This'
          } sheet prints at ${Math.round(z.printFitScale * 100)}% to fit on one page. The writing lines are ${
            z.printFitScale < 0.6 ? 'very small' : 'small'
          }; choose 3 generations for more room.`
        : null,
    setCopiedSummary,
    setFileActionError,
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
        {moduleBadgeId ? <ModuleBadge moduleId={moduleBadgeId} /> : null}
        <FooterActionRow {...props} {...controller} />
        <Ink frame={z.iframeRef} />
        <PedigreeStylePanel {...props} {...controller} />
        <BinderOptionsPanel {...props} {...controller} />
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

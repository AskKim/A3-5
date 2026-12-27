/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Previews a pedigree or cage card exactly as it will print, inside a sandboxed frame.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * In-App Document & Thermal Label Print Preview Modal.
 *
 * Renders generated `.HTM` pedigrees and 4"x2" cage cards inside an isolated `<iframe srcDoc>`
 * with 60/120fps DOM-composited pinch-to-zoom, Ctrl+wheel zoom, and toolbar zoom controls so
 * multi-generation pedigrees can be inspected smoothly before PDF printing (`contentWindow.print()`)
 * or download.
 */

import React, { useCallback, useEffect, useId, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { ZOOM_WHEEL_SYNC_MS } from '@utils/timingConstants';
import { PdfPrintWarningDialog } from './PdfPrintWarningDialog';
import {
  getPendingPdfPrintWarning,
  subscribePdfPrintWarning,
} from '../app/pdfPrintWarningStore';
import { isImageFileLike, sanitizeSafeRasterImageDataUrl } from '../domain/inputSanitization';
import {
  computePrintFitScale,
  MIN_READABLE_BLANK_PRINT_SCALE,
} from '../domain/printPageBox';
import { usePlatformBridge } from '@app/PlatformBridgeContext';
import { isAppRouteEnabled } from '@app/ModuleHider';
import {
  clampPreviewZoom,
  detectDocumentPrintOrientation,
  extractScopedPrintCssFromRawCss,
  extractScopedPrintCssFromRules,
  isPrintPreviewAbortError,
  isUnsafePrintStageUrlAttribute,
  sanitizePrintStageHtml,
} from '@features/document-export';
import { computeZoomAnchor, computeZoomScrollTargets } from '@features/viewport/zoomFocalPoint';
import { attachPreviewPinchAndWheelListeners } from './printPreviewGestures';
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
import { BinderOptionsPanel, Ink, ink } from './print-preview/BinderOptionsPanel';
import { BatchPrintPanel } from './print-preview/BatchPrintPanel';
import { PedigreeStylePanel } from './print-preview/PedigreeStylePanel';
import { Watermark } from './Watermark';
import { PreviewNotices } from './print-preview/PreviewNotices';
import { PreviewStage } from './print-preview/PreviewStage';
import { PreviewToolbar } from './print-preview/PreviewToolbar';
import type {
  PrintPreviewController,
  PrintPreviewFileActionKind,
  PrintPreviewFileError,
  PrintPreviewModalProps,
} from './print-preview/printPreviewTypes';

export function formatPrintPreviewFileError(
  action: PrintPreviewFileActionKind,
  filename: string,
  _err: unknown
): PrintPreviewFileError {
  const safeName = filename.trim() || (action === 'pdf' ? 'document.pdf' : 'document.htm');
  const title =
    action === 'share'
      ? 'Could Not Share This Page'
      : action === 'pdf'
      ? 'Could Not Save the PDF'
      : 'Could Not Download This Page';
  const detail =
    action === 'share'
      ? `"${safeName}" was not shared. Try Save HTML File or Print.`
      : action === 'pdf'
      ? `Could not save "${safeName}" as a PDF. Try Print or Save HTML File.`
      : `Could not download "${safeName}". Free device storage or try Save PDF.`;

  return { action, title, detail };
}

/** The domain-branded stage element the scoped CSS is rewritten to target. */
const PRINT_STAGE_SELECTOR = '#workspace-print-stage';

function formatShareWait(timeoutMs: number): string {
  const seconds = Math.round(timeoutMs / 1000);
  if (seconds < 60) return `${seconds} seconds`;
  const minutes = Math.round(seconds / 60);
  return `${minutes} ${minutes === 1 ? 'minute' : 'minutes'}`;
}

/**
 * How long the dialog waits on a share that has not answered. A browser can offer a share sheet and
 * leave `navigator.share()` pending for ever — no sheet, no error, no event — and the dialog then sat
 * on `Sharing...` with both downloads shut for the rest of the session (F10-2). On iOS the sheet can
 * stay open while the keeper chooses an app, so the wait is two minutes: long enough for a person to
 * pick a target, and still short enough that a share that never answers gives the dialog back
 * (SHARE-TIMEOUT-1).
 */
export const SHARE_ANSWER_TIMEOUT_MS = 2 * 60_000;

/**
 * Ends an attempt that never settles. The returned promise settles with the attempt, or fails with a
 * plain sentence once `timeoutMs` passes with no answer; a late answer to an attempt already given up
 * on is ignored, so the dialog cannot be told twice.
 */
export function guardShareAttempt<T>(attempt: Promise<T>, timeoutMs: number): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    let settled = false;
    const timer = setTimeout(() => {
      if (settled) return;
      settled = true;
      reject(
        new Error(
          `the share sheet did not answer within ${formatShareWait(timeoutMs)}`
        )
      );
    }, timeoutMs);
    attempt.then(
      (value) => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        resolve(value);
      },
      (error: unknown) => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        reject(error);
      }
    );
  });
}

export async function runPrintPreviewFileAction(params: {
  action: PrintPreviewFileActionKind;
  filename: string;
  task: () => Promise<unknown>;
  isMounted: () => boolean;
  onBeforeStart: () => void;
  onError: (err: PrintPreviewFileError, toastId: string | null) => void;
  onFinish: () => void;
}): Promise<boolean> {
  params.onBeforeStart();
  try {
    await params.task();
    return true;
  } catch (err: unknown) {
    // User-canceled print/share returns false; other errors surface in UI.
    if (isPrintPreviewAbortError(err)) {
      return false;
    }
    const formatted = formatPrintPreviewFileError(params.action, params.filename, err);
    const memoryLike = getDiagnosticsPort().isMemoryLikeError(err);
    getDiagnosticsPort().logDiagnosticEvent({
      level: 'error',
      category: memoryLike ? 'memory' : 'storage',
      message: `${formatted.title}: ${formatted.detail}`,
      error: err,
      details: { action: params.action, filename: params.filename },
    });
    const toast = getDiagnosticsPort().emitAsyncErrorToast({
      title: formatted.title,
      detail: formatted.detail,
      severity: 'error',
      sticky: true,
      category: memoryLike ? 'memory' : 'storage',
      canOpenDiagnostics: true,
    });
    if (params.isMounted()) {
      params.onError(formatted, toast?.id ?? null);
    }
    return false;
  } finally {
    params.onFinish();
  }
}

function PdfPrintWarningHost() {
  const pending = useSyncExternalStore(subscribePdfPrintWarning, getPendingPdfPrintWarning);
  if (!pending) return null;
  return <PdfPrintWarningDialog />;
}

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
  const iframeRef = useRef<HTMLIFrameElement | null>(null);
  const sizerRef = useRef<HTMLDivElement | null>(null);
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const zoomLabelRef = useRef<HTMLButtonElement | null>(null);
  const [zoom, setZoom] = useState<number>(1);
  const [fitZoom, setFitZoom] = useState<number>(1);
  const [printBlockedMessage, setPrintBlockedMessage] = useState<string | null>(null);
  const [printFitScale, setPrintFitScale] = useState<number | null>(null);
  // A document that is not a pedigree brings its own sentence for a small fit (the task list does),
  // so the blank-template wording naming generations never reaches a keeper printing another sheet.
  const [printFitNote, setPrintFitNote] = useState('');
  const [printFitSheetWidth, setPrintFitSheetWidth] = useState<number | null>(null);
  const [printFitDepth, setPrintFitDepth] = useState<number | null>(null);
  const [fileActionBusy, setFileActionBusy] = useState<PrintPreviewFileActionKind | null>(null);
  const [fileActionError, setFileActionError] = useState<PrintPreviewFileError | null>(null);
  const [shareFallbackNotice, setShareFallbackNotice] = useState<string | null>(null);
  const [logoUploading, setLogoUploading] = useState(false);
  const [copiedSummary, setCopiedSummary] = useState(false);
  const logoInputRef = useRef<HTMLInputElement | null>(null);
  const [docSize, setDocSize] = useState<{ width: number; height: number }>({
    width: 980,
    height: 760,
  });

  const zoomRef = useRef<number>(zoom);
  const docSizeRef = useRef(docSize);
  docSizeRef.current = docSize;
  const userAdjustedZoomRef = useRef(false);

  const isMountedRef = useRef(true);
  const fileActionInFlightRef = useRef(false);
  const lastFileToastIdRef = useRef<string | null>(null);
  const initializedContentRef = useRef<string | null>(null);
  const wheelSyncTimerRef = useRef<number | null>(null);
  const printFallbackTimerRef = useRef<number | null>(null);
  const printSafetyTimerRef = useRef<number | null>(null);
  const copiedSummaryTimerRef = useRef<number | null>(null);
  const cleanupPrintStageRef = useRef<(() => void) | null>(null);
  const cleanupDocListenersRef = useRef<(() => void) | null>(null);
  const dialogRef = useAccessibleDialog({ isOpen: true, onClose });

  useEffect(() => {
    isMountedRef.current = true;
    document.body.classList.add('print-preview-open');
    return () => {
      isMountedRef.current = false;
      document.body.classList.remove('print-preview-open');
      if (wheelSyncTimerRef.current !== null) {
        window.clearTimeout(wheelSyncTimerRef.current);
      }
      if (printFallbackTimerRef.current !== null) {
        window.clearTimeout(printFallbackTimerRef.current);
      }
      if (printSafetyTimerRef.current !== null) {
        window.clearTimeout(printSafetyTimerRef.current);
      }
      if (copiedSummaryTimerRef.current !== null) {
        window.clearTimeout(copiedSummaryTimerRef.current);
      }
      cleanupPrintStageRef.current?.();
      cleanupPrintStageRef.current = null;
      cleanupDocListenersRef.current?.();
      cleanupDocListenersRef.current = null;
    };
  }, []);

  useEffect(() => {
    zoomRef.current = zoom;
    if (sizerRef.current) {
      sizerRef.current.style.width = `${docSize.width * zoom}px`;
      sizerRef.current.style.height = `${docSize.height * zoom}px`;
    }
    if (iframeRef.current) {
      iframeRef.current.style.transform = `scale(${zoom})`;
    }
    if (zoomLabelRef.current) {
      zoomLabelRef.current.textContent = `${Math.round(zoom * 100)}%`;
    }
  }, [zoom, docSize]);

  const applyVisualZoomFrame = useCallback(
    (nextZoomRaw: number, scrollLeft: number, scrollTop: number) => {
      const nextZoom = clampPreviewZoom(nextZoomRaw);
      zoomRef.current = nextZoom;

      const dims = docSizeRef.current;
      if (sizerRef.current) {
        sizerRef.current.style.width = `${dims.width * nextZoom}px`;
        sizerRef.current.style.height = `${dims.height * nextZoom}px`;
      }
      if (iframeRef.current) {
        iframeRef.current.style.transform = `scale(${nextZoom})`;
      }
      if (viewportRef.current) {
        viewportRef.current.scrollLeft = Math.max(0, scrollLeft);
        viewportRef.current.scrollTop = Math.max(0, scrollTop);
      }
      if (zoomLabelRef.current) {
        zoomLabelRef.current.textContent = `${Math.round(nextZoom * 100)}%`;
      }
      return nextZoom;
    },
    []
  );

  const commitZoomToReact = useCallback(() => {
    userAdjustedZoomRef.current = true;
    setZoom(Math.round(zoomRef.current * 1000) / 1000);
  }, []);

  const applyZoomCentered = useCallback(
    (nextZoomRaw: number, clientX?: number, clientY?: number, deferReactSync = false) => {
      const viewport = viewportRef.current;
      const prevZoom = zoomRef.current;
      const nextZoom = clampPreviewZoom(nextZoomRaw);
      userAdjustedZoomRef.current = true;
      if (Math.abs(nextZoom - prevZoom) < 0.0005) return;

      if (!viewport) {
        zoomRef.current = nextZoom;
        setZoom(nextZoom);
        return;
      }

      const vpRect = viewport.getBoundingClientRect();
      const sizerRect = sizerRef.current?.getBoundingClientRect();

      const focalVpX = clientX !== undefined ? clientX - vpRect.left : viewport.clientWidth / 2;
      const focalVpY = clientY !== undefined ? clientY - vpRect.top : viewport.clientHeight / 2;

      const anchor = computeZoomAnchor({
        viewportRect: vpRect,
        sizerRect: sizerRect ?? null,
        scrollLeft: viewport.scrollLeft,
        scrollTop: viewport.scrollTop,
        focalVpX,
        focalVpY,
        prevZoom,
      });
      const { scrollLeft, scrollTop } = computeZoomScrollTargets(
        anchor,
        nextZoom,
        focalVpX,
        focalVpY
      );

      applyVisualZoomFrame(nextZoom, scrollLeft, scrollTop);

      if (deferReactSync) {
        if (wheelSyncTimerRef.current !== null) {
          window.clearTimeout(wheelSyncTimerRef.current);
        }
        wheelSyncTimerRef.current = window.setTimeout(() => {
          wheelSyncTimerRef.current = null;
          commitZoomToReact();
        }, ZOOM_WHEEL_SYNC_MS);
      } else {
        commitZoomToReact();
      }
    },
    [applyVisualZoomFrame, commitZoomToReact]
  );

  const attachPinchAndWheelListeners = useCallback(
    (target: HTMLElement | Document, isInsideIframe: boolean) =>
      attachPreviewPinchAndWheelListeners(
        {
          iframeRef,
          viewportRef,
          sizerRef,
          zoomRef,
          applyVisualZoomFrame,
          applyZoomCentered,
          commitZoomToReact,
        },
        target,
        isInsideIframe
      ),
    [applyVisualZoomFrame, applyZoomCentered, commitZoomToReact]
  );

  useEffect(() => {
    const viewport = viewportRef.current;
    if (!viewport) return;
    return attachPinchAndWheelListeners(viewport, false);
  }, [attachPinchAndWheelListeners]);

  const measurePreviewWidth = useCallback(() => {
    const viewport = viewportRef.current;
    if (!viewport) return 960;
    const styles =
      typeof window !== 'undefined' && typeof window.getComputedStyle === 'function'
        ? window.getComputedStyle(viewport)
        : null;
    const horizontalPadding = styles
      ? (parseFloat(styles.paddingLeft) || 0) + (parseFloat(styles.paddingRight) || 0)
      : 0;
    return Math.max(240, Math.floor(viewport.clientWidth - horizontalPadding));
  }, []);

  // The preview opens at fit-to-width and keeps fitting when the panel or window changes width,
  // until the keeper chooses a zoom of their own.
  useEffect(() => {
    const viewport = viewportRef.current;
    if (!viewport || typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(() => {
      if (initializedContentRef.current === null) return;
      const availableWidth = measurePreviewWidth();
      const nextFitZoom = clampPreviewZoom(
        Math.min(1, availableWidth / Math.max(240, docSizeRef.current.width))
      );
      setFitZoom((previous) =>
        Math.abs(previous - nextFitZoom) < 0.0005 ? previous : nextFitZoom
      );
      if (userAdjustedZoomRef.current) return;
      zoomRef.current = nextFitZoom;
      setZoom((previous) =>
        Math.abs(previous - nextFitZoom) < 0.0005 ? previous : nextFitZoom
      );
    });
    observer.observe(viewport);
    return () => observer.disconnect();
  }, [measurePreviewWidth]);

  const handleIframeLoad = () => {
    cleanupDocListenersRef.current?.();
    cleanupDocListenersRef.current = null;

    const iframe = iframeRef.current;
    const doc = iframe?.contentDocument;
    if (!doc) return;

    const availableWidth = measurePreviewWidth();
    const measuredWidth = Math.max(
      availableWidth,
      doc.documentElement?.scrollWidth || 0,
      doc.body?.scrollWidth || 0
    );
    const measuredHeight = Math.max(
      640,
      (doc.documentElement?.scrollHeight || doc.body?.scrollHeight || 720) + 24
    );
    setDocSize({ width: measuredWidth, height: measuredHeight });

    // A blank template marks itself as one page. Measure its sheet at the width the print
    // stylesheet locks, then compare it with the printable box in the same px units.
    let nextPrintFit: number | null = null;
    let nextPrintSheetWidth: number | null = null;
    let nextPrintDepth: number | null = null;
    const fitMeta = doc.querySelector('meta[name="workspace-print-fit"]');
    const boxMeta = doc.querySelector('meta[name="workspace-print-box"]');
    const sheetMeta = doc.querySelector('meta[name="workspace-print-sheet"]');
    const sheetEl = doc.querySelector<HTMLElement>('.pedigree-frame');
    if (
      fitMeta?.getAttribute('content')?.startsWith('one-page') &&
      boxMeta &&
      sheetMeta &&
      sheetEl
    ) {
      const fitDepth = Number(fitMeta.getAttribute('content')?.split(':')[1]);
      const [boxWidth, boxHeight] = (boxMeta.getAttribute('content') || '')
        .split('x')
        .map(Number);
      const sheetWidth = Number(sheetMeta.getAttribute('content')) || sheetEl.scrollWidth;
      const previousWidth = sheetEl.style.width;
      const previousMaxWidth = sheetEl.style.maxWidth;
      sheetEl.style.width = `${sheetWidth}px`;
      sheetEl.style.maxWidth = 'none';
      const sheetHeight = Math.ceil(sheetEl.getBoundingClientRect().height);
      sheetEl.style.width = previousWidth;
      sheetEl.style.maxWidth = previousMaxWidth;
      if (boxWidth > 0 && boxHeight > 0 && sheetWidth > 0 && sheetHeight > 0) {
        nextPrintFit = computePrintFitScale(sheetWidth, sheetHeight, {
          widthPx: boxWidth,
          heightPx: boxHeight,
        });
        nextPrintSheetWidth = sheetWidth;
        nextPrintDepth = Number.isFinite(fitDepth) && fitDepth > 0 ? fitDepth : null;
      }
    }
    setPrintFitScale(nextPrintFit);
    setPrintFitNote(
      doc.querySelector('meta[name="workspace-print-fit-note"]')?.getAttribute('content') ?? ''
    );
    setPrintFitSheetWidth(nextPrintSheetWidth);
    setPrintFitDepth(nextPrintDepth);

    const computedFitZoom = clampPreviewZoom(Math.min(1, availableWidth / measuredWidth));
    setFitZoom(computedFitZoom);

    if (initializedContentRef.current !== htmlContent) {
      initializedContentRef.current = htmlContent;
      userAdjustedZoomRef.current = false;
      zoomRef.current = computedFitZoom;
      setZoom(computedFitZoom);
      if (viewportRef.current) {
        viewportRef.current.scrollLeft = 0;
        viewportRef.current.scrollTop = 0;
      }
    } else if (!userAdjustedZoomRef.current) {
      zoomRef.current = computedFitZoom;
      setZoom(computedFitZoom);
    }

    if (doc.documentElement) {
      doc.documentElement.style.touchAction = 'pan-x pan-y';
    }
    cleanupDocListenersRef.current = attachPinchAndWheelListeners(doc, true);
  };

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

  const handlePrint = () => {
    setPrintBlockedMessage(null);
    cleanupPrintStageRef.current?.();
    cleanupPrintStageRef.current = null;
    if (printFallbackTimerRef.current !== null) {
      window.clearTimeout(printFallbackTimerRef.current);
      printFallbackTimerRef.current = null;
    }
    if (printSafetyTimerRef.current !== null) {
      window.clearTimeout(printSafetyTimerRef.current);
      printSafetyTimerRef.current = null;
    }

    const parsedFallback = new DOMParser().parseFromString(htmlContent, 'text/html');
    const sourceDoc = iframeRef.current?.contentDocument ?? parsedFallback;
    const nativeHtml = ink(htmlContent, sourceDoc) || htmlContent;
    const bodyHtml = sourceDoc.body?.innerHTML || parsedFallback.body?.innerHTML || '';
    const docTitle = sourceDoc.title || parsedFallback.title || title;

    const pageRules: string[] = [];
    const scopedRules: string[] = [];

    try {
      const sheets = Array.from(sourceDoc.styleSheets || []);
      for (const sheet of sheets) {
        const rules = sheet.cssRules;
        if (rules) {
          extractScopedPrintCssFromRules(rules, pageRules, scopedRules, PRINT_STAGE_SELECTOR);
        }
      }
    } catch {
      // Fallback to raw <style> text below
    }

    if (scopedRules.length === 0) {
      const rawCss = Array.from(parsedFallback.querySelectorAll('style'))
        .map((el) => el.textContent || '')
        .join('\n');
      const extracted = extractScopedPrintCssFromRawCss(rawCss, PRINT_STAGE_SELECTOR);
      pageRules.push(...extracted.pageRules);
      scopedRules.push(...extracted.scopedRules);
    }

    const orientation = detectDocumentPrintOrientation(pageRules, htmlContent);

    if (platformBridge.shellType === 'android-webview') {
      void platformBridge
        .printDocument({
          title: docTitle,
          orientation,
          htmlContent: nativeHtml,
        })
        .then((dispatched) => {
          if (!dispatched) {
            setPrintBlockedMessage(
              'Native print could not be started on this device. Use Save HTML File (or Share HTML File) below to save the page, or Save PDF to save a PDF file.'
            );
          }
        });
      return;
    }

    const stageEl = document.createElement('div');
    stageEl.id = 'workspace-print-stage';
    stageEl.setAttribute('aria-hidden', 'true');
    stageEl.innerHTML = sanitizePrintStageHtml(bodyHtml);
    stageEl
      .querySelectorAll('script, iframe, object, embed, applet, base, meta')
      .forEach((node) => node.remove());
    // The string stripper cannot see entity-encoded schemes, so the parsed DOM is scrubbed too and
    // both halves use one predicate: `data:` is refused wherever it navigates, kept for raster images.
    stageEl.querySelectorAll('*').forEach((el) => {
      for (const attr of Array.from(el.attributes)) {
        if (
          attr.name.toLowerCase().startsWith('on') ||
          isUnsafePrintStageUrlAttribute(attr.name, attr.value)
        ) {
          el.removeAttribute(attr.name);
        }
      }
    });

    const preserveAccentInk = Boolean(
      sourceDoc.querySelector('meta[name="workspace-preserve-accent-ink"][content="true"]') ??
        parsedFallback.querySelector('meta[name="workspace-preserve-accent-ink"][content="true"]')
    );
    if (preserveAccentInk) {
      stageEl.setAttribute('data-preserve-accent-ink', 'true');
    }

    const styleEl = document.createElement('style');
    styleEl.id = 'workspace-print-stage-style';
    styleEl.textContent = `
      ${pageRules.join('\n')}
      @media screen {
        #workspace-print-stage { display: none !important; }
      }
      @media print {
        :root, .dark, html, body, #root, #workspace-print-stage {
          color-scheme: light only !important;
          margin: 0 !important;
          padding: 0 !important;
          background: #ffffff !important;
          background-color: #ffffff !important;
          ${preserveAccentInk ? '' : 'color: #000000 !important;'}
          -webkit-print-color-adjust: ${preserveAccentInk ? 'exact' : 'economy'} !important;
          print-color-adjust: ${preserveAccentInk ? 'exact' : 'economy'} !important;
        }
        body > *:not(#workspace-print-stage) {
          display: none !important;
        }
        #workspace-print-stage {
          display: block !important;
          width: auto !important;
          box-sizing: border-box !important;
        }
        ${scopedRules.join('\n')}
        ${
          preserveAccentInk
            ? `#workspace-print-stage * { box-shadow: none !important; }`
            : `#workspace-print-stage,
        #workspace-print-stage div,
        #workspace-print-stage section,
        #workspace-print-stage article,
        #workspace-print-stage figure,
        #workspace-print-stage table,
        #workspace-print-stage thead,
        #workspace-print-stage tbody,
        #workspace-print-stage tr,
        #workspace-print-stage th,
        #workspace-print-stage td {
          background: #ffffff !important;
          background-color: #ffffff !important;
          color: #000000 !important;
          box-shadow: none !important;
        }`
        }
      }
    `;

    const prevTitle = document.title;
    let cleaned = false;
    const cleanup = () => {
      if (cleaned) return;
      cleaned = true;
      if (printSafetyTimerRef.current !== null) {
        window.clearTimeout(printSafetyTimerRef.current);
        printSafetyTimerRef.current = null;
      }
      window.removeEventListener('beforeprint', onBeforePrint);
      window.removeEventListener('afterprint', cleanup);
      styleEl.remove();
      stageEl.remove();
      if (docTitle && document.title === docTitle) {
        document.title = prevTitle;
      }
      if (cleanupPrintStageRef.current === cleanup) {
        cleanupPrintStageRef.current = null;
      }
    };

    let printEventFired = false;
    const onBeforePrint = () => {
      printEventFired = true;
      if (printFallbackTimerRef.current !== null) {
        window.clearTimeout(printFallbackTimerRef.current);
        printFallbackTimerRef.current = null;
      }
    };

    cleanupPrintStageRef.current = cleanup;
    window.addEventListener('beforeprint', onBeforePrint, { once: true });
    window.addEventListener('afterprint', cleanup, { once: true });

    document.head.appendChild(styleEl);
    document.body.appendChild(stageEl);
    if (printFitScale !== null && printFitScale < 1) {
      // `zoom` changes layout, not just paint, so the sheet's page box becomes the scaled box:
      // the browser paginates one page instead of spilling the tree onto a second. The width is
      // inline because only this measured path may lock the sheet to its design width.
      const sheetEl = stageEl.querySelector<HTMLElement>('.pedigree-frame');
      if (sheetEl) {
        if (printFitSheetWidth !== null) {
          sheetEl.style.width = `${printFitSheetWidth}px`;
          sheetEl.style.maxWidth = 'none';
        }
        sheetEl.style.zoom = String(printFitScale);
      }
    }
    if (docTitle) {
      document.title = docTitle;
    }

    if (platformBridge.getCapabilities().hasNativeBridge) {
      const printRequest = platformBridge.printDocument({
        title: docTitle,
        orientation,
        htmlContent: nativeHtml,
      });
      if (platformBridge.shellType === 'desktop-tauri') {
        // The Tauri bridge prints from its own hidden window and its own copy of the HTML, so the
        // main-window stage and style are done as soon as the print window call returns. Leaving
        // them mounted hides the app's content and stacks a second page style in the main window.
        const finishTauriPrint = (dispatched: boolean) => {
          cleanup();
          if (!dispatched) {
            setPrintBlockedMessage(
              'Native print could not be started on this device. Use Save HTML File (or Share HTML File) below to save the page, or Save PDF to save a PDF file.'
            );
          }
        };
        void printRequest.then(finishTauriPrint, () => finishTauriPrint(false));
        return;
      }
      void printRequest.then((dispatched) => {
        if (!dispatched) {
          cleanup();
          setPrintBlockedMessage(
            'Native print could not be started on this device. Use Save HTML File (or Share HTML File) below to save the page, or Save PDF to save a PDF file.'
          );
        }
      });
      // Keep #workspace-print-stage mounted while non-Android native PrintManager snapshots the WebView DOM.
      printSafetyTimerRef.current = window.setTimeout(cleanup, 120000);
      return;
    }

    const startedAt = typeof performance !== 'undefined' ? performance.now() : Date.now();
    let printThrew = false;
    try {
      window.focus();
      window.print();
    } catch {
      // Capability probe: window.print() failure sets printThrew for fallback UI.
      printThrew = true;
    }
    const elapsed = (typeof performance !== 'undefined' ? performance.now() : Date.now()) - startedAt;

    if (printThrew) {
      cleanup();
      setPrintBlockedMessage(
        'This browser or embedded preview blocked the print dialog. Use Save HTML File or Save PDF below instead.'
      );
      return;
    }

    if (!printEventFired && elapsed < 120) {
      printFallbackTimerRef.current = window.setTimeout(() => {
        printFallbackTimerRef.current = null;
        if (!printEventFired) {
          cleanup();
          setPrintBlockedMessage(
            'This embedded preview frame blocked the system print dialog. Use Save HTML File (or Share HTML File) to open the file in Chrome/Safari and print it there.'
          );
        }
      }, 450);
    } else {
      // Safety net in case afterprint does not fire in some WebViews
      printSafetyTimerRef.current = window.setTimeout(cleanup, 120000);
    }
  };

  const controller: PrintPreviewController = {
    applyZoomCentered,
    batchAnimalCount,
    batchPageCount,
    batchPhotoHydrating,
    binderArchivedCount,
    canShareHtml,
    copiedSummary,
    copiedSummaryTimerRef,
    dismissFileActionError,
    docSize,
    effectiveBreederLogoUrl,
    fileActionBusy,
    fileActionError,
    fitZoom,
    handleDownloadHtm,
    handleDownloadPdf,
    handleIframeLoad,
    handlePrint,
    handleShareHtm,
    handleUploadPreviewLogo,
    pedigreeDocMode,
    iframeRef,
    isMountedRef,
    logoInputRef,
    logoUploading,
    printBlockedMessage,
    shareFallbackNotice,
    printFitNotice: printFitNote
      ? printFitNote
      : printFitScale !== null && printFitScale < MIN_READABLE_BLANK_PRINT_SCALE
        ? `${
            printFitDepth ? `At ${printFitDepth} generations this` : 'This'
          } sheet prints at ${Math.round(printFitScale * 100)}% to fit on one page. The writing lines are ${
            printFitScale < 0.6 ? 'very small' : 'small'
          }; choose 3 generations for more room.`
        : null,
    setCopiedSummary,
    setFileActionError,
    setPrintBlockedMessage,
    shareReasonId,
    sizerRef,
    viewportRef,
    zoom,
    zoomLabelRef,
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
        <PreviewToolbar {...props} {...controller} />
        <Ink frame={iframeRef} />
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
        <PreviewStage {...props} {...controller} />
      </div>
      {/* The printability question rides with the preview, because every PDF download starts here. */}
      <PdfPrintWarningHost />
    </DialogShell>
  );
}

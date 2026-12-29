/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The print-preview share, download and PDF action hook.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Tracks busy and error state and runs each file action through the guarded attempts module.
 */

import { useCallback, useMemo, useRef, useState } from 'react';
import { usePlatformBridge } from '@app/PlatformBridgeContext';
import { getDiagnosticsPort } from '../../app/ports/diagnostics';
import {
  canShareHtmlDocument,
  downloadTextFile,
  SHARE_SHEET_MAX_FILE_BYTES,
  shareTextFileOrDownload,
} from '@utils/webFileActions';
import {
  SHARE_ANSWER_TIMEOUT_MS,
  guardShareAttempt,
  runPrintPreviewFileAction,
} from './attempts';
import type { PrintPreviewFileActionKind, PrintPreviewFileError } from './shared';

export function usePrintPreviewFileActions(
  filename: string,
  htmlContent: string,
  title: string,
  onDownloadPdf: (() => Promise<void>) | undefined,
  isMountedRef: { current: boolean }
) {
  const [fileActionBusy, setFileActionBusy] = useState<PrintPreviewFileActionKind | null>(null);
  const [fileActionError, setFileActionError] = useState<PrintPreviewFileError | null>(null);
  const [shareFallbackNotice, setShareFallbackNotice] = useState<string | null>(null);
  const fileActionInFlightRef = useRef(false);
  const lastFileToastIdRef = useRef<string | null>(null);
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

  return {
    fileActionBusy,
    fileActionError,
    setFileActionError,
    shareFallbackNotice,
    dismissFileActionError,
    handleDownloadHtm,
    handleDownloadPdf,
    handleShareHtm,
    canShareHtml,
  };
}

/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The print preview's title row: close, the two per-export toggles, zoom, share/download/PDF, copy summary, e-mail and print.
 * PART 2 — FOR AI / DEVELOPERS: A `Pick` of `PrintPreviewBindings` over the modal's untouched toolbar markup; every handler is the modal's own.
 */
import { Check, Copy, Download, FileDown, Loader2, Mail, Printer, Share2, X, ZoomIn, ZoomOut } from 'lucide-react';
import { copyTextWithFallback } from '../../utils/webFileActions';
import { getDiagnosticsPort } from '../../app/ports/diagnostics';
import type { PrintPreviewBindings } from './printPreviewTypes';

export type PreviewToolbarProps = Pick<
  PrintPreviewBindings,
  | 'applyZoomCentered'
  | 'canShareHtml'
  | 'copiedSummary'
  | 'copiedSummaryTimerRef'
  | 'dismissFileActionError'
  | 'fileActionBusy'
  | 'fitZoom'
  | 'handleDownloadHtm'
  | 'handleDownloadPdf'
  | 'handlePrint'
  | 'handleShareHtm'
  | 'includeCageCardQr'
  | 'includePrimaryPhoto'
  | 'isMountedRef'
  | 'mailtoUrl'
  | 'onClose'
  | 'onDownloadPdf'
  | 'onToggleIncludeCageCardQr'
  | 'onToggleIncludePrimaryPhoto'
  | 'plainTextSummary'
  | 'setCopiedSummary'
  | 'setFileActionError'
  | 'shareReasonId'
  | 'title'
  | 'zoom'
  | 'zoomLabelRef'
>;

export function PreviewToolbar(props: PreviewToolbarProps) {
  const {
    applyZoomCentered,
    canShareHtml,
    copiedSummary,
    copiedSummaryTimerRef,
    dismissFileActionError,
    fileActionBusy,
    fitZoom,
    handleDownloadHtm,
    handleDownloadPdf,
    handlePrint,
    handleShareHtm,
    includeCageCardQr,
    includePrimaryPhoto,
    isMountedRef,
    mailtoUrl,
    onClose,
    onDownloadPdf,
    onToggleIncludeCageCardQr,
    onToggleIncludePrimaryPhoto,
    plainTextSummary,
    setCopiedSummary,
    setFileActionError,
    shareReasonId,
    title,
    zoom,
    zoomLabelRef,
  } = props;

  return (
        <div className="flex flex-col sm:flex-row sm:items-center gap-2 px-3 sm:px-5 py-2 border-b border-[var(--workspace-border)] min-w-0">
          <div className="flex items-center justify-between gap-2 min-w-0 sm:max-w-[26%] sm:shrink-0 xl:max-w-[36%]">
            <h2 className="text-sm sm:text-base font-semibold break-words whitespace-normal min-w-0">{title}</h2>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close preview"
              className="sm:hidden shrink-0 min-h-[44px] min-w-[38px] rounded-lg border border-[var(--workspace-border)] hover:bg-[var(--workspace-subtle)] flex items-center justify-center transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="min-w-0 w-full sm:w-auto sm:flex-1 sm:overflow-x-auto">
          <div className="ml-auto flex flex-wrap justify-end sm:w-max sm:flex-nowrap items-center gap-1.5">
            {onToggleIncludePrimaryPhoto && (
              <label
                title="Override whether the primary animal photo appears in this print/export without changing global Settings"
                className="min-h-[38px] px-2.5 sm:px-3 py-1.5 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] text-xs font-medium inline-flex items-center gap-2 cursor-pointer select-none whitespace-nowrap"
              >
                <input
                  type="checkbox"
                  checked={Boolean(includePrimaryPhoto)}
                  onChange={(e) => onToggleIncludePrimaryPhoto(e.target.checked)}
                  className="rounded border-[var(--workspace-border)] accent-[var(--workspace-sage)]"
                />
                <span>Include Primary Photo (This Export)</span>
              </label>
            )}

            {onToggleIncludeCageCardQr && (
              <label className="min-h-[38px] px-2.5 sm:px-3 py-1.5 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] text-xs font-medium inline-flex items-center gap-2 cursor-pointer select-none whitespace-nowrap">
                <input
                  type="checkbox"
                  checked={Boolean(includeCageCardQr)}
                  onChange={(e) => onToggleIncludeCageCardQr(e.target.checked)}
                  className="rounded border-[var(--workspace-border)] accent-[var(--workspace-sage)]"
                />
                <span>QR Profile Code</span>
              </label>
            )}

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => applyZoomCentered(zoom - 0.15)}
                aria-label="Zoom out preview"
                className="min-h-[38px] min-w-[38px] rounded-lg border border-[var(--workspace-border)] hover:bg-[var(--workspace-subtle)] flex items-center justify-center"
              >
                <ZoomOut className="w-4 h-4" />
              </button>
              <button
                type="button"
                ref={zoomLabelRef}
                onClick={() => {
                  const target = Math.abs(zoom - 1) < 0.02 && fitZoom < 0.99 ? fitZoom : 1;
                  applyZoomCentered(target);
                }}
                title={fitZoom < 0.99 ? 'Toggle fit width / 100%' : 'Reset preview zoom to 100%'}
                className="min-h-[38px] px-2.5 rounded-lg border border-[var(--workspace-border)] text-xs font-mono tabular-nums hover:bg-[var(--workspace-subtle)]"
              >
                {Math.round(zoom * 100)}%
              </button>
              <button
                type="button"
                onClick={() => applyZoomCentered(zoom + 0.15)}
                aria-label="Zoom in preview"
                className="min-h-[38px] min-w-[38px] rounded-lg border border-[var(--workspace-border)] hover:bg-[var(--workspace-subtle)] flex items-center justify-center"
              >
                <ZoomIn className="w-4 h-4" />
              </button>
            </div>

            <button
              type="button"
              onClick={handleShareHtm}
              disabled={fileActionBusy !== null}
              aria-busy={fileActionBusy === 'share'}
              aria-describedby={!canShareHtml ? shareReasonId : undefined}
              title={
                canShareHtml
                  ? 'Share the .HTM web page using your device share sheet'
                  : 'Native file sharing is unavailable in this browser — Share Web Page saves the file instead.'
              }
              className={`min-h-[38px] px-3 py-1.5 rounded-lg border border-[var(--workspace-border)] text-xs font-medium transition-colors inline-flex items-center gap-1.5 whitespace-nowrap ${
                fileActionBusy === null
                  ? 'hover:bg-[var(--workspace-subtle)]'
                  : 'bg-[var(--workspace-canvas)] text-[var(--workspace-muted)] opacity-55 cursor-not-allowed'
              }`}
            >
              {fileActionBusy === 'share' ? (
                <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
              ) : (
                <Share2 className="w-4 h-4" aria-hidden="true" />
              )}
              {fileActionBusy === 'share' ? 'Sharing...' : 'Share Web Page'}
            </button>
            {!canShareHtml && (
              <span id={shareReasonId} className="sr-only">
                Native file sharing is unavailable in this browser — Share Web Page saves the file instead.
              </span>
            )}
            <button
              type="button"
              onClick={handleDownloadHtm}
              disabled={fileActionBusy !== null}
              aria-busy={fileActionBusy === 'download'}
              title="Save the .HTM web page file to this device"
              className={`min-h-[38px] px-3 py-1.5 rounded-lg border border-[var(--workspace-border)] text-xs font-medium transition-colors inline-flex items-center gap-1.5 whitespace-nowrap ${
                fileActionBusy === null
                  ? 'hover:bg-[var(--workspace-subtle)]'
                  : 'opacity-60 cursor-not-allowed'
              }`}
            >
              {fileActionBusy === 'download' ? (
                <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
              ) : (
                <Download className="w-4 h-4" aria-hidden="true" />
              )}
              {fileActionBusy === 'download' ? 'Saving...' : 'Save Web Page'}
            </button>
            {onDownloadPdf && (
              <button
                type="button"
                onClick={handleDownloadPdf}
                disabled={fileActionBusy !== null}
                aria-busy={fileActionBusy === 'pdf'}
                title="Build and save the .PDF file on this device, offline"
                className={`min-h-[38px] px-3 py-1.5 rounded-lg border border-[var(--workspace-border)] text-xs font-medium transition-colors inline-flex items-center gap-1.5 whitespace-nowrap ${
                  fileActionBusy === null
                    ? 'hover:bg-[var(--workspace-subtle)]'
                    : 'opacity-60 cursor-not-allowed'
                }`}
              >
                {fileActionBusy === 'pdf' ? (
                  <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                ) : (
                  <FileDown className="w-4 h-4" aria-hidden="true" />
                )}
                {fileActionBusy === 'pdf' ? 'Building PDF...' : 'Save PDF'}
              </button>
            )}
            {plainTextSummary && (
              <button
                type="button"
                onClick={async () => {
                  dismissFileActionError();
                  try {
                    const copyMode = await copyTextWithFallback(plainTextSummary);
                    if (copyMode === 'unsupported') {
                      if (isMountedRef.current) {
                        setFileActionError({
                          action: 'share',
                          title: 'Could Not Copy Summary',
                          detail:
                            'Clipboard access is blocked or unavailable in this browser. Use Save Web Page or Print instead.',
                        });
                      }
                      return;
                    }
                    if (isMountedRef.current) {
                      setCopiedSummary(true);
                      if (copiedSummaryTimerRef.current !== null) {
                        window.clearTimeout(copiedSummaryTimerRef.current);
                      }
                      copiedSummaryTimerRef.current = window.setTimeout(() => {
                        copiedSummaryTimerRef.current = null;
                        if (isMountedRef.current) setCopiedSummary(false);
                      }, 1800);
                    }
                  } catch (err: unknown) {
                    const detail =
                      err instanceof Error && err.message.trim()
                        ? err.message.trim()
                        : 'Clipboard permission denied.';
                    getDiagnosticsPort().logDiagnosticEvent({
                      level: 'warn',
                      category: 'storage',
                      message: `Could not copy print preview summary: ${detail}`,
                      error: err,
                    });
                    if (isMountedRef.current) {
                      setFileActionError({
                        action: 'share',
                        title: 'Could Not Copy Summary',
                        detail: `${detail} Use Save Web Page or Print instead.`,
                      });
                    }
                  }
                }}
                title="Copy plain-text summary for email or messaging"
                className="min-h-[38px] px-3 py-1.5 rounded-lg border border-[var(--workspace-border)] hover:bg-[var(--workspace-subtle)] text-xs font-medium transition-colors inline-flex items-center gap-1.5 whitespace-nowrap"
              >
                {copiedSummary ? (
                  <Check className="w-4 h-4 text-[var(--workspace-sage)]" aria-hidden="true" />
                ) : (
                  <Copy className="w-4 h-4" aria-hidden="true" />
                )}
                {copiedSummary ? 'Copied Summary' : 'Copy Text'}
              </button>
            )}
            {mailtoUrl && (
              <a
                href={mailtoUrl}
                title="Compose email with pre-filled show entry summary"
                className="min-h-[38px] px-3 py-1.5 rounded-lg border border-[var(--workspace-border)] hover:bg-[var(--workspace-subtle)] text-xs font-medium transition-colors inline-flex items-center gap-1.5 whitespace-nowrap"
              >
                <Mail className="w-4 h-4" aria-hidden="true" />
                Email Entry
              </a>
            )}
            <button
              type="button"
              onClick={handlePrint}
              title="Open the system print dialog to print on paper or save as PDF"
              className="min-h-[38px] px-3.5 py-1.5 rounded-lg bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] text-xs font-semibold hover:opacity-95 transition-opacity inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <Printer className="w-4 h-4" aria-hidden="true" />
              Print
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close preview"
              className="hidden sm:flex shrink-0 min-h-[38px] min-w-[38px] rounded-lg hover:bg-[var(--workspace-subtle)] items-center justify-center transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
          </div>
        </div>

  );
}

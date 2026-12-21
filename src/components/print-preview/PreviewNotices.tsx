/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The preview's notice rows: extra toolbar content, the genetics reminder, the file-action error and the blocked-print banner.
 * PART 2 — FOR AI / DEVELOPERS: A `Pick` of `PrintPreviewBindings` over the modal's untouched notice markup, guards included, so the render order is unchanged.
 */
import { AlertCircle, Download, Loader2, Share2, ShieldAlert, X } from 'lucide-react';
import { isModulePanelOn } from '../../app/moduleHiderIds';
import { ColorGeneticsNotice } from '../ColorGeneticsNotice';
import { ModuleOwned } from '../ModuleOwned';
import type { PrintPreviewBindings } from './printPreviewTypes';

export type PreviewNoticesProps = Pick<
  PrintPreviewBindings,
  | 'batchPrintOptions'
  | 'binderPrintOptions'
  | 'canShareHtml'
  | 'dismissFileActionError'
  | 'extraToolbarContent'
  | 'fileActionBusy'
  | 'fileActionError'
  | 'handleDownloadHtm'
  | 'handleShareHtm'
  | 'headerNotice'
  | 'pedigreePrintOptions'
  | 'printBlockedMessage'
  | 'printFitNotice'
  | 'setPrintBlockedMessage'
  | 'shareFallbackNotice'
>;

export function PreviewNotices(props: PreviewNoticesProps) {
  const {
    batchPrintOptions,
    binderPrintOptions,
    canShareHtml,
    dismissFileActionError,
    extraToolbarContent,
    fileActionBusy,
    fileActionError,
    handleDownloadHtm,
    handleShareHtm,
    headerNotice,
    pedigreePrintOptions,
    printBlockedMessage,
    printFitNotice,
    setPrintBlockedMessage,
    shareFallbackNotice,
  } = props;

  return (
    <>
        {extraToolbarContent && (
          <div className="px-3 sm:px-5 py-2.5 border-b border-[var(--workspace-border)] bg-[var(--workspace-canvas)]/75 text-xs">
            {extraToolbarContent}
          </div>
        )}

        {(headerNotice ||
          (isModulePanelOn('genetics') &&
            (pedigreePrintOptions?.showGenotypes ||
              binderPrintOptions ||
              batchPrintOptions?.showGenotypes))) && (
          <div className="px-3 sm:px-5 py-2 border-b border-[var(--workspace-border)] bg-[var(--workspace-canvas)]/60 flex flex-wrap items-center gap-2">
            {headerNotice}
            {(pedigreePrintOptions?.showGenotypes ||
              binderPrintOptions ||
              batchPrintOptions?.showGenotypes) && (
              <ModuleOwned moduleId="genetics" label="Coat Genetics Notice">
                <ColorGeneticsNotice compact />
              </ModuleOwned>
            )}
          </div>
        )}

        {printFitNotice && (
          <div
            role="status"
            aria-live="polite"
            className="px-3 sm:px-5 py-2 border-b border-[var(--workspace-border)] bg-[var(--workspace-canvas)]/60 flex items-start gap-2 text-xs text-[var(--workspace-muted)]"
          >
            <AlertCircle
              className="w-4 h-4 shrink-0 mt-0.5 text-[var(--workspace-primary)]"
              aria-hidden="true"
            />
            <span>{printFitNotice}</span>
          </div>
        )}

        {shareFallbackNotice && (
          <div
            role="status"
            aria-live="polite"
            className="px-3 sm:px-5 py-2 border-b border-[var(--workspace-border)] bg-[var(--workspace-canvas)]/60 flex items-start gap-2 text-xs text-[var(--workspace-muted)]"
          >
            <AlertCircle
              className="w-4 h-4 shrink-0 mt-0.5 text-[var(--workspace-primary)]"
              aria-hidden="true"
            />
            <span>{shareFallbackNotice}</span>
          </div>
        )}

        {fileActionError && (
          <div
            role="alert"
            aria-live="assertive"
            className="px-3 sm:px-5 py-2.5 bg-[var(--workspace-danger)]/10 border-b border-[var(--workspace-danger)]/40 flex items-start justify-between gap-2 text-xs text-[var(--workspace-ink)]"
          >
            <div className="flex items-start gap-2 min-w-0">
              <ShieldAlert
                className="w-4 h-4 shrink-0 mt-0.5 text-[var(--workspace-danger)]"
                aria-hidden="true"
              />
              <div className="min-w-0 space-y-0.5">
                <div className="font-semibold">{fileActionError.title}</div>
                <p className="leading-snug text-[var(--workspace-muted)] break-words">
                  {fileActionError.detail}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={dismissFileActionError}
              aria-label="Dismiss file export error"
              className="shrink-0 min-h-[44px] min-w-[44px] rounded-md hover:bg-black/10 dark:hover:bg-white/10 flex items-center justify-center"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        )}

        {printBlockedMessage && (
          <div
            role="status"
            className="px-3 sm:px-5 py-2.5 bg-[var(--workspace-terracotta-tint)] border-b border-[var(--workspace-border)] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-xs text-[var(--workspace-ink)]"
          >
            <div className="flex items-start justify-between gap-2 min-w-0 flex-1">
              <div className="flex items-start gap-2 min-w-0">
                <AlertCircle
                  className="w-4 h-4 shrink-0 mt-0.5 text-[var(--workspace-terracotta)]"
                  aria-hidden="true"
                />
                <span className="leading-snug">{printBlockedMessage}</span>
              </div>
              <button
                type="button"
                onClick={() => setPrintBlockedMessage(null)}
                aria-label="Dismiss print notice"
                className="sm:hidden shrink-0 min-h-[44px] min-w-[44px] rounded-md hover:bg-black/10 dark:hover:bg-white/10 flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="flex flex-wrap items-center gap-2 sm:shrink-0 pl-6 sm:pl-0">
              <button
                type="button"
                disabled={fileActionBusy !== null}
                aria-busy={fileActionBusy === 'share'}
                onClick={handleShareHtm}
                title={
                  canShareHtml
                    ? 'Share the .HTM web page using native share sheet'
                    : 'Native file sharing is unavailable in this browser — Share Web Page saves the file instead.'
                }
                className={`min-h-[44px] px-3 py-1 rounded-md text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap ${
                  fileActionBusy === null
                    ? 'bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)]'
                    : 'border border-[var(--workspace-border)] bg-[var(--workspace-surface)] text-[var(--workspace-muted)] opacity-55 cursor-not-allowed'
                }`}
              >
                {fileActionBusy === 'share' ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                ) : (
                  <Share2 className="w-3.5 h-3.5" aria-hidden="true" />
                )}
                {fileActionBusy === 'share' ? 'Sharing...' : 'Share Web Page'}
              </button>
              <button
                type="button"
                disabled={fileActionBusy !== null}
                aria-busy={fileActionBusy === 'download'}
                onClick={handleDownloadHtm}
                className={`min-h-[44px] px-3 py-1 rounded-md border border-[var(--workspace-border)] bg-[var(--workspace-surface)] text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap ${
                  fileActionBusy !== null ? 'opacity-60 cursor-not-allowed' : ''
                }`}
              >
                {fileActionBusy === 'download' ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                ) : (
                  <Download className="w-3.5 h-3.5" aria-hidden="true" />
                )}
                {fileActionBusy === 'download' ? 'Saving...' : 'Save HTML File'}
              </button>
              {!canShareHtml && (
                <span className="text-[11px] text-[var(--workspace-muted)]">
                  (Share unavailable here — Share Web Page saves the file instead)
                </span>
              )}
              <button
                type="button"
                onClick={() => setPrintBlockedMessage(null)}
                aria-label="Dismiss print notice"
                className="hidden sm:flex min-h-[44px] min-w-[44px] rounded-md hover:bg-black/10 dark:hover:bg-white/10 items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

    </>
  );
}

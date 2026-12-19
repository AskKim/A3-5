/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

/**
 * PART 1 — FOR HUMANS: Support bundle export, send, copy and mailto controls.
 * PART 2 — FOR AI / DEVELOPERS: `DiagnosticsSupportExportCard` moved verbatim out of `DiagnosticsAndSupportPanel`; it takes
 * a `Pick<DiagnosticsBindings, …>` slice of the panel's bindings and renders only.
 */
import {
  Archive,
  Bug,
  Check,
  Copy,
  Download,
  Mail,
  Share2,
} from 'lucide-react';

import {
  formatByteSizePure,
} from '../../domain/imageOptimizationSpec';

import type { DiagnosticsBindings } from './useDiagnosticsBindings';

export type DiagnosticsSupportExportCardProps = Pick<
  DiagnosticsBindings,
  | 'busyAction'
  | 'copiedSummary'
  | 'feedback'
  | 'handleBuildBundle'
  | 'handleCopySupportText'
  | 'handleDownloadLogsJson'
  | 'handleDownloadLogsTxt'
  | 'handleSupportEmailChange'
  | 'heavyBundleGate'
  | 'includeDataInBundle'
  | 'includePhotosInBundle'
  | 'keeperAction'
  | 'mailtoHref'
  | 'manualCopyBox'
  | 'pendingHeavyBundleAttemptShare'
  | 'platformBridge'
  | 'quotaWarningGate'
  | 'recipientEmail'
  | 'recipientEmailError'
  | 'setIncludeDataInBundle'
  | 'setIncludePhotosInBundle'
  | 'setKeeperAction'
  | 'setManualCopyBox'
  | 'setPendingHeavyBundleAttemptShare'
  | 'setQuotaWarningGate'
  | 'snapshot'
  | 'totalPhotoBytes'
>;

export function DiagnosticsSupportExportCard(props: DiagnosticsSupportExportCardProps) {
  const {
    busyAction,
    copiedSummary,
    feedback,
    handleBuildBundle,
    handleCopySupportText,
    handleDownloadLogsJson,
    handleDownloadLogsTxt,
    handleSupportEmailChange,
    heavyBundleGate,
    includeDataInBundle,
    includePhotosInBundle,
    keeperAction,
    mailtoHref,
    manualCopyBox,
    pendingHeavyBundleAttemptShare,
    platformBridge,
    quotaWarningGate,
    recipientEmail,
    recipientEmailError,
    setIncludeDataInBundle,
    setIncludePhotosInBundle,
    setKeeperAction,
    setManualCopyBox,
    setPendingHeavyBundleAttemptShare,
    setQuotaWarningGate,
    snapshot,
    totalPhotoBytes,
  } = props;

  return (
    <>
      {/* Support Export & Send Controls */}
      <div className="p-4 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] space-y-3">
        <div className="space-y-1.5 text-xs">
          <div className="font-semibold">Bug Report Bundle Options &amp; Recipient</div>
          <p className="text-[11px] text-[var(--workspace-muted)]">
            Bug report ZIPs contain redacted logs and app settings only by default. Workspace
            records and photos are attached only when you tick the boxes below.
          </p>
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={includeDataInBundle}
              onChange={(e) => {
                setIncludeDataInBundle(e.target.checked);
                if (!e.target.checked) setIncludePhotosInBundle(false);
              }}
              className="w-4 h-4 accent-[var(--workspace-sage)]"
            />
            <span>
              Include a copy of my workspace records and settings ({snapshot.animals.length}{' '}
              animals) — optional, off by default; attached only if you tick this box
            </span>
          </label>
          {includeDataInBundle && (
            <label className="flex items-center gap-2 cursor-pointer pl-6 text-[var(--workspace-muted)]">
              <input
                type="checkbox"
                checked={includePhotosInBundle}
                onChange={(e) => setIncludePhotosInBundle(e.target.checked)}
                className="w-4 h-4 accent-[var(--workspace-sage)]"
              />
              <span>
                Include photos ({(snapshot.animalPhotos ?? []).length} photos ·{' '}
                {formatByteSizePure(totalPhotoBytes)}) — optional, off by default; attached only
                if you tick this box
              </span>
            </label>
          )}
        </div>

        <div className="space-y-1 text-xs">
          <label htmlFor="support-keeper-action" className="block font-medium text-[var(--workspace-ink)]">
            What were you doing? (optional)
          </label>
          <textarea
            id="support-keeper-action"
            name="support-keeper-action"
            rows={2}
            value={keeperAction}
            onChange={(e) => setKeeperAction(e.target.value)}
            placeholder="For example: adding a rabbit or saving a breeding record"
            className="w-full px-3 py-2 rounded-lg bg-[var(--workspace-surface)] border border-[var(--workspace-border)] text-xs"
          />
          <p className="text-[11px] text-[var(--workspace-muted)]">
            This goes in the report file. Leave it blank if you are not sure.
          </p>
        </div>

        <div className="space-y-1 text-xs">
          <div className="flex flex-col sm:flex-row sm:items-center gap-2">
            <label htmlFor="support-recipient-email" className="text-[var(--workspace-muted)] shrink-0">
              Recipient Email (optional):
            </label>
            <input
              id="support-recipient-email"
              name="support-recipient-manual"
              type="email"
              inputMode="email"
              autoComplete="off"
              spellCheck={false}
              value={recipientEmail}
              onChange={(e) => handleSupportEmailChange(e.target.value)}
              placeholder="Leave blank to add it in your mail app"
              aria-invalid={Boolean(recipientEmailError)}
              className="flex-1 min-w-0 min-h-[38px] px-3 py-1.5 rounded-lg bg-[var(--workspace-surface)] border border-[var(--workspace-border)] font-mono text-xs"
            />
          </div>
          {recipientEmailError && (
            <p role="alert" className="text-[11px] text-[var(--workspace-danger)] font-medium">
              {recipientEmailError}
            </p>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <button
            type="button"
            disabled={busyAction}
            onClick={() => void handleBuildBundle(true)}
            className="min-h-[42px] px-3.5 py-2 rounded-xl bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] text-xs font-semibold inline-flex items-center justify-center gap-1.5 disabled:opacity-50"
          >
            <Share2 className="w-4 h-4 shrink-0" aria-hidden="true" />
            {includeDataInBundle
              ? 'Send Bug Report + Data (.ZIP)'
              : 'Send Bug Report (.ZIP)'}
          </button>

          <button
            type="button"
            disabled={busyAction}
            onClick={() => void handleBuildBundle(false)}
            className="min-h-[42px] px-3.5 py-2 rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-surface)] text-xs font-semibold hover:bg-[var(--workspace-subtle)] inline-flex items-center justify-center gap-1.5 disabled:opacity-50"
          >
            <Archive className="w-4 h-4 text-[var(--workspace-sage)] shrink-0" aria-hidden="true" />
            {includeDataInBundle
              ? 'Download Bug Report + Data (.ZIP)'
              : 'Download Bug Report (.ZIP)'}
          </button>

          <button
            type="button"
            disabled={busyAction}
            onClick={() => void handleDownloadLogsTxt()}
            className="min-h-[38px] px-3 py-1.5 rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-surface)] text-xs font-medium hover:bg-[var(--workspace-subtle)] inline-flex items-center justify-center gap-1.5 disabled:opacity-50"
          >
            <Download className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            Download Error Logs (.TXT)
          </button>

          <button
            type="button"
            disabled={busyAction}
            onClick={() => void handleDownloadLogsJson()}
            className="min-h-[38px] px-3 py-1.5 rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-surface)] text-xs font-medium hover:bg-[var(--workspace-subtle)] inline-flex items-center justify-center gap-1.5 disabled:opacity-50"
          >
            <Download className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            Download Error Logs (.JSON)
          </button>
        </div>

        {quotaWarningGate && (
          <div
            role="alert"
            className="p-3 rounded-xl bg-[var(--workspace-terracotta-tint)] border border-[var(--workspace-terracotta)] text-xs space-y-2"
          >
            <div className="font-semibold text-[var(--workspace-ink)]">
              {quotaWarningGate.preflight.headline}
            </div>
            <p className="text-[11px] text-[var(--workspace-ink)] leading-relaxed">
              {quotaWarningGate.preflight.detail}
            </p>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  const share = quotaWarningGate.attemptShare;
                  setQuotaWarningGate(null);
                  void handleBuildBundle(share, true, true);
                }}
                className="min-h-[34px] px-3 py-1 rounded-lg bg-[var(--workspace-terracotta-button)] text-white text-[11px] font-semibold"
              >
                Continue Despite Low Quota
              </button>
              <button
                type="button"
                onClick={() => {
                  setIncludePhotosInBundle(false);
                  setQuotaWarningGate(null);
                }}
                className="min-h-[34px] px-3 py-1 rounded-lg bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] text-[11px] font-semibold"
              >
                Uncheck Photos to Save Quota
              </button>
              <button
                type="button"
                onClick={() => setQuotaWarningGate(null)}
                className="min-h-[34px] px-3 py-1 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-surface)] text-[11px]"
              >
                Cancel
              </button>
            </div>
          </div>
        )}

        {pendingHeavyBundleAttemptShare !== null && (
          <div
            role="alert"
            className="p-3 rounded-xl bg-[var(--workspace-terracotta-tint)] border border-[var(--workspace-terracotta)] text-xs space-y-2"
          >
            <div className="font-semibold text-[var(--workspace-ink)]">{heavyBundleGate.title}</div>
            <p className="text-[11px] text-[var(--workspace-ink)] leading-relaxed">
              {heavyBundleGate.body} Unchecking photos or using Timestamped Backup (.JSON) +
              Download Error Logs (.TXT) avoids .ZIP memory spikes on older or Tier 1 devices.
            </p>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  const share = pendingHeavyBundleAttemptShare;
                  setPendingHeavyBundleAttemptShare(null);
                  void handleBuildBundle(share, true);
                }}
                className="min-h-[34px] px-3 py-1 rounded-lg bg-[var(--workspace-terracotta-button)] text-white text-[11px] font-semibold"
              >
                Try .ZIP Bundle Anyway
              </button>
              <button
                type="button"
                onClick={() => {
                  setIncludePhotosInBundle(false);
                  setPendingHeavyBundleAttemptShare(null);
                }}
                className="min-h-[34px] px-3 py-1 rounded-lg bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] text-[11px] font-semibold"
              >
                Uncheck Photos (Safer .ZIP)
              </button>
              <button
                type="button"
                onClick={() => setPendingHeavyBundleAttemptShare(null)}
                className="min-h-[34px] px-3 py-1 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-surface)] text-[11px]"
              >
                Cancel
              </button>
            </div>
          </div>
        )}

        {feedback && (
          <div
            role="status"
            aria-live="polite"
            className="p-3 rounded-xl bg-[var(--workspace-sage-tint)] border border-[var(--workspace-sage)] text-xs space-y-2"
          >
            <div>{feedback}</div>
            <div className="flex flex-wrap items-center gap-3">
              {mailtoHref && (
                <a
                  href={mailtoHref}
                  onClick={(e) => {
                    if (platformBridge.getCapabilities().hasNativeBridge) {
                      e.preventDefault();
                      platformBridge.openExternalUrl?.(mailtoHref, 'support_email');
                    }
                  }}
                  className="min-h-[34px] px-3 py-1.5 rounded-lg bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] font-semibold inline-flex items-center gap-1.5"
                >
                  <Mail className="w-3.5 h-3.5" aria-hidden="true" />
                  {recipientEmail.trim()
                    ? `Open Email Draft (${recipientEmail.trim()})`
                    : 'Open Email Draft'}
                </a>
              )}
              <button
                type="button"
                onClick={() => void handleCopySupportText()}
                className="min-h-[34px] px-3 py-1.5 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-surface)] font-medium inline-flex items-center gap-1.5"
              >
                {copiedSummary ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-[var(--workspace-sage)]" aria-hidden="true" />
                    Copied Report
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                    Copy Text Report
                  </>
                )}
              </button>
            </div>
            {manualCopyBox?.target === 'support' && (
              <div className="pt-1 space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-medium text-[var(--workspace-ink)]">
                    {manualCopyBox.label} (tap to select all)
                  </span>
                  <button
                    type="button"
                    onClick={() => setManualCopyBox(null)}
                    className="text-[11px] underline text-[var(--workspace-muted)]"
                  >
                    Hide box
                  </button>
                </div>
                <textarea
                  readOnly
                  aria-label={manualCopyBox.label}
                  value={manualCopyBox.text}
                  onFocus={(e) => e.currentTarget.select()}
                  onClick={(e) => e.currentTarget.select()}
                  rows={6}
                  className="w-full p-2.5 rounded-lg bg-[var(--workspace-surface)] border border-[var(--workspace-border)] font-mono text-[11px]"
                />
              </div>
            )}
          </div>
        )}
      </div>

    </>
  );
}

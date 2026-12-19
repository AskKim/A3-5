/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Catches an unexpected crash so the app shows a recovery screen with a support file instead of going blank.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * React Top-Level Crash Error Boundary & Emergency Recovery / Support Export UI.
 *
 * If an unexpected render crash happens, records full diagnostics & component stack
 * synchronously, reassures the user their offline herd database is safe, and allows
 * direct recovery, reloading, or exporting logs + a copy of their data to support.
 */

import {
  AlertTriangle,
  Archive,
  Download,
  Mail,
  RefreshCw,
  RotateCcw,
  Share2,
} from 'lucide-react';
import React from 'react';
import type { WorkspaceSnapshot } from '../domain/models';
import {
  getDiagnosticsPort,
  type DiagnosticSummary,
} from '../app/ports/diagnostics';
import type { buildSupportMailtoHref as BuildSupportMailtoHrefFn } from '../domain/supportBundle';
import {
  listRollingSnapshotBackups,
  loadRollingSnapshotBackup,
} from '../app/ports/storageProtection';
import { createPedigreeDomainStorageAdapter } from '@app/pedigreeAppWiring';
import { purgeStaleBrowserCaches } from '../app/ports/webSqliteMaintenance';
import {
  downloadTextFile,
  shareBinaryFileOrDownload,
} from '../utils/webFileActions';

interface CrashErrorBoundaryProps {
  children: React.ReactNode;
}

interface CrashErrorBoundaryState {
  hasError: boolean;
  error: Error | null;
  componentStack: string;
  showDetails: boolean;
  busy: boolean;
  includeData: boolean;
  includePhotos: boolean;
  recipientEmail: string;
  feedback: string | null;
  lastBuiltMailMeta: {
    filename: string;
    summary: DiagnosticSummary;
    includedData: boolean;
    includedPhotos: boolean;
    snapshotOmissionReason: string | null;
  } | null;
}

interface SupportSnapshotResult {
  snapshot: WorkspaceSnapshot | null;
  omissionReason: string | null;
}

/**
 * Adapter first, rolling backup second. When neither can produce a snapshot the reason is kept so
 * the exported bundle says why the workspace copy is missing instead of silently shipping logs.
 */
export async function loadBestAvailableSnapshotForSupport(
  includePhotos: boolean
): Promise<SupportSnapshotResult> {
  let failure: unknown = null;
  try {
    const adapter = createPedigreeDomainStorageAdapter();
    const initPromise = adapter.initialize({ lightweightPhotos: !includePhotos });
    const timeoutPromise = new Promise<never>((_, reject) =>
      setTimeout(() => reject(new Error('Support snapshot adapter init timeout')), 8000)
    );
    return { snapshot: await Promise.race([initPromise, timeoutPromise]), omissionReason: null };
  } catch (adapterError) {
    // Captured in failure for rolling-backup fallback and support bundle.
    failure = adapterError;
  }

  let omissionReason = 'the workspace storage adapter could not be opened';
  try {
    const rolling = await listRollingSnapshotBackups();
    if (rolling.length === 0) {
      omissionReason = 'no rolling backup was found';
    } else {
      const snapshot = await loadRollingSnapshotBackup(rolling[0].key);
      if (snapshot) {
        return { snapshot, omissionReason: null };
      }
      omissionReason = 'the newest rolling backup could not be read';
    }
  } catch (fallbackError) {
    // Recorded in omissionReason and failure for crash rescue UI.
    omissionReason = 'the rolling backup fallback failed';
    failure = fallbackError;
  }

  getDiagnosticsPort().logDiagnosticEvent({
    level: 'error',
    category: 'storage',
    message: 'Support snapshot unavailable',
    error: failure,
    details: omissionReason,
  });
  return { snapshot: null, omissionReason };
}

export class CrashErrorBoundary extends React.Component<
  CrashErrorBoundaryProps,
  CrashErrorBoundaryState
> {
  private buildMailtoHrefFn: typeof BuildSupportMailtoHrefFn | null = null;

  constructor(props: CrashErrorBoundaryProps) {
    super(props);
    this.state = {
      hasError: false,
      error: null,
      componentStack: '',
      showDetails: false,
      busy: false,
      includeData: false,
      includePhotos: false,
      recipientEmail: '',
      feedback: null,
      lastBuiltMailMeta: null,
    };
  }

  static getDerivedStateFromError(error: Error): Partial<CrashErrorBoundaryState> {
    return {
      hasError: true,
      error,
      includePhotos: false,
      feedback: null,
      lastBuiltMailMeta: null,
    };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo): void {
    const compStack = info.componentStack || '';
    getDiagnosticsPort().recordReactCrash(error, compStack);
    if (typeof window !== 'undefined') {
      window.__PEDIGREE_RECORD_BOOT_CRASH__?.();
    }
    this.setState({ componentStack: compStack });
  }

  private handleDownloadLogsTxt = async () => {
    this.setState({ busy: true, feedback: null });
    try {
      const [entries, supportMod, { formatTimestampedBackupSlug }] = await Promise.all([
        getDiagnosticsPort().listDiagnosticLogs(),
        import('../domain/supportBundle'),
        import('../domain/syncAndExports'),
      ]);
      const summary = await getDiagnosticsPort().getDiagnosticSummary(entries);
      const { snapshot, omissionReason } = await loadBestAvailableSnapshotForSupport(false);
      const report = supportMod.formatSupportReportText(
        entries,
        summary,
        snapshot,
        omissionReason
      );
      const filename = `pedigree-crash-logs-${formatTimestampedBackupSlug()}.txt`;
      await downloadTextFile(filename, report, 'text/plain');
      this.setState({
        busy: false,
        feedback: `Downloaded ${filename} (${entries.length} log entries + current app state).`,
      });
    } catch (err) {
      // Surfaced to user via CrashErrorBoundary state.
      this.setState({
        busy: false,
        feedback: err instanceof Error ? err.message : 'Could not export text logs.',
      });
    }
  };

  private handleExportOrSendBundle = async (sendViaShare: boolean) => {
    this.setState({ busy: true, feedback: null, lastBuiltMailMeta: null });
    try {
      const [entries, supportMod] = await Promise.all([
        getDiagnosticsPort().listDiagnosticLogs(),
        import('../domain/supportBundle'),
      ]);
      this.buildMailtoHrefFn = supportMod.buildSupportMailtoHref;
      const summary = await getDiagnosticsPort().getDiagnosticSummary(entries);
      const supportSnapshot = await loadBestAvailableSnapshotForSupport(
        this.state.includeData && this.state.includePhotos
      );

      const built = await getDiagnosticsPort().buildSupportBundleZipOffThread({
        entries,
        summary,
        snapshot: supportSnapshot.snapshot,
        snapshotOmissionReason: this.state.includeData ? supportSnapshot.omissionReason : null,
        includeData: this.state.includeData,
        includePhotos: this.state.includeData && this.state.includePhotos,
      });

      const recipient = this.state.recipientEmail.trim();
      const lastBuiltMailMeta = {
        filename: built.filename,
        summary,
        includedData: built.includedData,
        includedPhotos: built.includedPhotos,
        snapshotOmissionReason: supportSnapshot.omissionReason,
      };

      if (sendViaShare) {
        const payloadLabel = built.includedData ? 'Bug report logs & data bundle' : 'Bug report logs bundle';
        const mode = await shareBinaryFileOrDownload({
          filename: built.filename,
          bytes: built.bytes,
          mimeType: 'application/zip',
          title: 'Pedigree Bug Report Bundle',
          text: `${
            recipient ? `${payloadLabel} for ${recipient}` : payloadLabel
          }`,
        });
        this.setState({
          busy: false,
          lastBuiltMailMeta,
          feedback:
            mode === 'cancelled'
              ? 'Share sheet cancelled — no file was saved.'
              : mode === 'shared'
                ? `Opened share sheet with ${built.filename}.${recipient ? ` You can send the bug report directly to ${recipient}.` : ''}`
                : `Saved ${built.filename}. Tap "Open Email Draft" below and attach the downloaded .ZIP${recipient ? ` to send to ${recipient}` : ''}.`,
        });
      } else {
        const mode = await shareBinaryFileOrDownload({
          filename: built.filename,
          bytes: built.bytes,
          mimeType: 'application/zip',
          title: 'Pedigree Bug Report Bundle',
        });
        this.setState({
          busy: false,
          lastBuiltMailMeta,
          feedback:
            mode === 'cancelled'
              ? 'Share sheet cancelled — no file was saved.'
              : `Exported ${built.filename} (${built.logCount} logs${
                  built.includedData ? `, ${built.animalCount} animals` : ''
                }).`,
        });
      }
    } catch (err) {
      // Surfaced to user via CrashErrorBoundary state.
      this.setState({
        busy: false,
        feedback: err instanceof Error ? err.message : 'Could not package bug report bundle.',
      });
    }
  };

  render(): React.ReactNode {
    if (!this.state.hasError) {
      return this.props.children;
    }

    const { error, componentStack, showDetails, busy, includeData, includePhotos, recipientEmail, feedback, lastBuiltMailMeta } =
      this.state;
    const mailtoHref =
      lastBuiltMailMeta && this.buildMailtoHrefFn
        ? this.buildMailtoHrefFn({
            recipientEmail,
            ...lastBuiltMailMeta,
          })
        : null;
    const memoryFault = error ? getDiagnosticsPort().isMemoryLikeError(error) : false;

    return (
      <main className="min-h-screen bg-[var(--workspace-canvas,#f2e9da)] text-[var(--workspace-ink,#241e18)] flex items-center justify-center p-4 sm:p-6">
        <div className="max-w-xl w-full bg-[var(--workspace-surface,#faf5eb)] border border-[var(--workspace-border,#cfc0a8)] rounded-2xl p-6 space-y-5 shadow-sm">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-[var(--workspace-terracotta-tint,#f5e1d5)] border border-[var(--workspace-terracotta,#a64826)] flex items-center justify-center shrink-0">
              <AlertTriangle
                className="w-5 h-5 text-[var(--workspace-terracotta,#a64826)]"
                aria-hidden="true"
              />
            </div>
            <div className="space-y-1 min-w-0">
              <h1 className="font-display text-xl font-semibold">
                Something interrupted this screen
              </h1>
              <p className="text-xs text-[var(--workspace-muted,#63584a)]">
                The error was logged locally with device &amp; memory diagnostics. Your saved offline
                herd database and photos remain safe in browser storage.
              </p>
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-[var(--workspace-canvas,#f2e9da)] border border-[var(--workspace-border,#cfc0a8)] space-y-2 text-xs">
            <div className="font-mono font-semibold text-[var(--workspace-danger,#b5382b)] break-words">
              {error ? `${error.name}: ${error.message}` : 'Unexpected application error'}
            </div>
            {memoryFault && (
              <p className="text-[11px] text-[var(--workspace-muted,#63584a)]">
                Memory pressure detected — photos stay off by default so the diagnostic export
                stays lightweight.
              </p>
            )}
            <button
              type="button"
              aria-expanded={showDetails}
              aria-controls="crash-technical-details"
              onClick={() => this.setState((s) => ({ showDetails: !s.showDetails }))}
              className="min-h-[44px] sm:min-h-[28px] py-1 underline text-[11px] text-[var(--workspace-muted,#63584a)] inline-flex items-center"
            >
              {showDetails ? 'Hide technical details' : 'Show stack trace & component details'}
            </button>
            {showDetails && (
              <pre
                id="crash-technical-details"
                role="region"
                tabIndex={0}
                aria-label="Technical crash details"
                className="mt-2 p-2.5 rounded-lg bg-black/5 text-[10px] font-mono overflow-x-auto max-h-44 whitespace-pre-wrap break-words"
              >
                {[error?.stack, componentStack].filter(Boolean).join('\n\n')}
              </pre>
            )}
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() =>
                this.setState({
                  hasError: false,
                  error: null,
                  componentStack: '',
                  feedback: null,
                })
              }
              className="min-h-[42px] px-4 py-2 rounded-xl bg-[var(--workspace-sage,#2d5e3f)] text-[var(--workspace-on-sage,#fff8f0)] text-xs font-semibold inline-flex items-center gap-1.5"
            >
              <RotateCcw className="w-4 h-4" aria-hidden="true" />
              Try Recovering Screen
            </button>
            <button
              type="button"
              onClick={() => {
                getDiagnosticsPort().markCleanSessionExit();
                window.location.reload();
              }}
              className="min-h-[42px] px-4 py-2 rounded-xl border border-[var(--workspace-border,#cfc0a8)] text-xs font-semibold inline-flex items-center gap-1.5"
            >
              <RefreshCw className="w-4 h-4" aria-hidden="true" />
              Reload App
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={async () => {
                this.setState({ busy: true });
                try {
                  await purgeStaleBrowserCaches();
                } finally {
                  getDiagnosticsPort().markCleanSessionExit();
                  window.location.href = `${window.location.pathname}?emergency_reset=true`;
                }
              }}
              className="min-h-[42px] px-3.5 py-2 rounded-xl border border-[var(--workspace-border,#cfc0a8)] text-xs font-medium inline-flex items-center gap-1.5 disabled:opacity-50"
            >
              Purge Caches &amp; Safe Reset
            </button>
          </div>

          <div className="border-t border-[var(--workspace-border,#cfc0a8)] pt-4 space-y-3">
            <div className="text-xs font-semibold">
              Export Crash Logs &amp; Send Bug Report
            </div>
            <p className="text-[11px] text-[var(--workspace-muted,#63584a)]">
              Bug reports contain redacted logs and app settings only by default. Workspace data
              and photos are attached only if you tick the boxes below.
            </p>

            <div className="flex flex-col sm:flex-row sm:items-center gap-2 text-xs">
              <label htmlFor="crash-recipient-email" className="text-[var(--workspace-muted,#63584a)] shrink-0">
                Recipient Email (optional):
              </label>
              <input
                id="crash-recipient-email"
                name="crash-recipient-manual"
                type="email"
                inputMode="email"
                autoComplete="off"
                spellCheck={false}
                value={recipientEmail}
                onChange={(e) => {
                  this.setState({ recipientEmail: e.target.value });
                }}
                placeholder="Leave blank to add it in your mail app"
                className="flex-1 min-w-0 min-h-[38px] px-3 py-1.5 rounded-lg bg-[var(--workspace-canvas,#f2e9da)] border border-[var(--workspace-border,#cfc0a8)] font-mono text-xs"
              />
            </div>

            <div className="space-y-1.5 text-xs">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={includeData}
                  onChange={(e) => {
                    const checked = e.target.checked;
                    this.setState((prev) => ({
                      includeData: checked,
                      includePhotos: checked ? prev.includePhotos : false,
                    }));
                  }}
                />
                <span>
                  Include a copy of my offline herd &amp; breeding data — optional, off by default;
                  attached only if you tick this box
                </span>
              </label>
              {includeData && (
                <label className="flex items-center gap-2 cursor-pointer pl-5 text-[var(--workspace-muted,#63584a)]">
                  <input
                    type="checkbox"
                    checked={includePhotos}
                    onChange={(e) => this.setState({ includePhotos: e.target.checked })}
                  />
                  <span>
                    Include animal photos — optional, off by default; attached only if you tick this
                    box
                  </span>
                </label>
              )}
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                disabled={busy}
                onClick={() => void this.handleExportOrSendBundle(true)}
                className="min-h-[40px] px-3.5 py-2 rounded-xl bg-[var(--workspace-sage,#2d5e3f)] text-[var(--workspace-on-sage,#fff8f0)] text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-50"
              >
                <Share2 className="w-3.5 h-3.5" aria-hidden="true" />
                {includeData ? 'Send Bug Report + Data (.ZIP)' : 'Send Bug Report (.ZIP)'}
              </button>

              <button
                type="button"
                disabled={busy}
                onClick={() => void this.handleExportOrSendBundle(false)}
                className="min-h-[40px] px-3.5 py-2 rounded-xl border border-[var(--workspace-border,#cfc0a8)] text-xs font-medium inline-flex items-center gap-1.5 disabled:opacity-50"
              >
                <Archive className="w-3.5 h-3.5" aria-hidden="true" />
                Download .ZIP
              </button>

              <button
                type="button"
                disabled={busy}
                onClick={() => void this.handleDownloadLogsTxt()}
                className="min-h-[40px] px-3.5 py-2 rounded-xl border border-[var(--workspace-border,#cfc0a8)] text-xs font-medium inline-flex items-center gap-1.5 disabled:opacity-50"
              >
                <Download className="w-3.5 h-3.5" aria-hidden="true" />
                Logs Only (.TXT)
              </button>
            </div>

            {feedback && (
              <div
                role="status"
                aria-live="polite"
                className="p-2.5 rounded-xl bg-[var(--workspace-sage-tint,#dcebd9)] border border-[var(--workspace-sage,#2d5e3f)] text-xs space-y-2"
              >
                <div>{feedback}</div>
                {mailtoHref && (
                  <a
                    href={mailtoHref}
                    className="inline-flex items-center gap-1.5 font-semibold underline text-[var(--workspace-sage,#2d5e3f)]"
                  >
                    <Mail className="w-3.5 h-3.5" aria-hidden="true" />
                    {recipientEmail.trim()
                      ? `Open Email Draft to ${recipientEmail.trim()}`
                      : 'Open Email Draft'}
                  </a>
                )}
              </div>
            )}
          </div>
        </div>
      </main>
    );
  }
}

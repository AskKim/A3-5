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
  ChevronDown,
  Download,
  Mail,
  RefreshCw,
  RotateCcw,
  Share2,
  ShieldCheck,
} from 'lucide-react';
import React from 'react';

// Kept in the existing recovery-modal lazy chunk so the rescue link does not spend boot bytes.
const DeveloperRescueLink = retryableLazy<Record<string, never>>(() =>
  import('./WipedStorageRecoveryModal').then((module) => ({ default: module.DeveloperRescueLink }))
);
import type { WorkspaceSnapshot } from '../domain/models';
import {
  getDiagnosticsPort,
  type DiagnosticSummary,
} from '../app/ports/diagnostics';
import type { buildSupportMailtoHref as BuildSupportMailtoHrefFn } from '../domain/supportBundleText';
import {
  isOfflineNow,
  listRollingSnapshotBackups,
  loadRollingSnapshotBackup,
} from '../app/ports/storageProtection';
import { createPedigreeDomainStorageAdapter } from '@app/pedigreeAppWiring';
import { purgeStaleBrowserCaches } from '../app/ports/webSqliteMaintenance';
import { runningShellBuildInfo } from '@utils/staleShell';
import { KeeperActionField, readKeeperAction } from '@utils/keeperActionField';
import { InlineChunkBoundary, retryableLazy } from '@utils/lazyRoute';
import { routeHrefFor } from '@domain/routePaths';

const SHARE_CANCELLED_MESSAGE = 'Share sheet canceled — no file was saved.';
const CRASH_RESET_OFFLINE_MESSAGE =
  'This reset needs the network and the records on this device are safe, so reconnect and try again.';
const isRescueOffline = (): boolean => isOfflineNow();
const CN0 = 'bg-(--workspace-canvas,#f2e9da)';
const CN1 = 'disabled:opacity-50';
const CN2 = 'font-semibold';
const CN3 = 'items-center';

const CL0 = 'border-(--workspace-border,#cfc0a8)';
const CL1 = 'text-(--workspace-muted,#63584a)';
const CB0 = `min-h-10 px-3.5 py-2 rounded-xl border ${CL0} text-xs font-medium inline-flex ${CN3} gap-1.5 ${CN1}`;
const SAGE = 'bg-(--workspace-sage,#2d5e3f) text-(--workspace-on-sage,#fff8f0)';
const BTN42 = 'min-h-[42px] px-4 py-2 rounded-xl';
const ICON35 = 'w-3.5 h-3.5';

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

/** Recovery-screen report: shared builder, running build stamp and logs only unless a snapshot is passed. */
async function runRecoveryReportAction(
  filenamePrefix = 'pedigree-route-error',
  keeperAction: string | null = readKeeperAction(),
  snapshot: WorkspaceSnapshot | null = null,
  omissionReason?: string | null
): Promise<{ entryCount: number; filename: string }> {
  const [support, sync] = await Promise.all([
    import('../domain/supportBundleText'),
    import('../domain/syncAndExports'),
  ]);
  const entries = await getDiagnosticsPort().listDiagnosticLogs();
  const summary = await getDiagnosticsPort().getDiagnosticSummary(entries);
  const text = support.formatSupportReportText(
    entries,
    summary,
    snapshot,
    omissionReason,
    runningShellBuildInfo(),
    keeperAction
  );
  const filename = `${filenamePrefix}-${sync.formatTimestampedBackupSlug()}.txt`;
  const { downloadTextFile } = await import('@utils/webFileActions');
  await downloadTextFile(filename, text, 'text/plain');
  return { entryCount: entries.length, filename };
}

declare global {
  interface Window {
    __RECOVERY_REPORT__?: (filenamePrefix?: string, keeperAction?: string | null) => Promise<unknown>;
  }
}
if (typeof window !== 'undefined') {
  window.__RECOVERY_REPORT__ = runRecoveryReportAction;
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
    let initTimeoutId: ReturnType<typeof setTimeout> | undefined;
    let timedOut = false;
    const timeoutPromise = new Promise<never>((_, reject) => {
      initTimeoutId = setTimeout(() => {
        timedOut = true;
        reject(new Error('Support snapshot adapter init timeout'));
      }, 8000);
    });
    // Late settlement after a timeout: swallow the rejection (no sticky toast on the
    // crash screen) and close the handle the late init opened.
    void initPromise.then(
      () => {
        if (timedOut) adapter.close?.();
      },
      () => undefined
    );
    try {
      const snapshot = await Promise.race([initPromise, timeoutPromise]);
      adapter.close?.();
      return { snapshot, omissionReason: null };
    } catch (err) {
      if (!timedOut) adapter.close?.();
      throw err;
    } finally {
      if (initTimeoutId !== undefined) clearTimeout(initTimeoutId);
    }
  } catch (adapterError) {
    // Captured in failure for rolling-backup fallback and support bundle.
    failure = adapterError;
  }

  let omissionReason = 'the app could not open its saved records';
  try {
    const rolling = await listRollingSnapshotBackups();
    if (rolling.length === 0) {
      omissionReason = 'there is no Backup Copy to add';
    } else {
      const snapshot = await loadRollingSnapshotBackup(rolling[0].key);
      if (snapshot) {
        return { snapshot, omissionReason: null };
      }
      omissionReason = 'the newest Backup Copy could not be read';
    }
  } catch (fallbackError) {
    // Recorded in omissionReason and failure for crash rescue UI.
    omissionReason = 'the Backup Copy could not be read';
    failure = fallbackError;
  }

  getDiagnosticsPort().logDiagnosticEvent({
    level: 'error',
    category: 'storage',
    message: 'No Backup Copy for the report',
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
      const { snapshot, omissionReason } = await loadBestAvailableSnapshotForSupport(false);
      const { filename, entryCount } = await runRecoveryReportAction(
        'pedigree-crash-logs',
        readKeeperAction(),
        snapshot,
        omissionReason
      );
      this.setState({
        busy: false,
        feedback: `Saved ${filename} (${entryCount} log entries and app details).`,
      });
    } catch (err) {
      // Surfaced to user via CrashErrorBoundary state.
      this.setState({
        busy: false,
        feedback: err instanceof Error ? err.message : 'Could not save the log.',
      });
    }
  };

  private handleExportOrSendBundle = async (sendViaShare: boolean) => {
    this.setState({ busy: true, feedback: null, lastBuiltMailMeta: null });
    try {
      const [entries, supportMod] = await Promise.all([
        getDiagnosticsPort().listDiagnosticLogs(),
        import('../domain/supportBundleText'),
      ]);
      this.buildMailtoHrefFn = supportMod.buildSupportMailtoHref;
      const summary = await getDiagnosticsPort().getDiagnosticSummary(entries);
      const supportSnapshot = await loadBestAvailableSnapshotForSupport(
        this.state.includePhotos
      );

      const built = await getDiagnosticsPort().buildSupportBundleZipOffThread({
        entries,
        summary,
        snapshot: supportSnapshot.snapshot,
        snapshotOmissionReason: supportSnapshot.omissionReason,
        keeperAction: readKeeperAction(),
        includeData: this.state.includeData,
        includePhotos: this.state.includePhotos,
        buildInfo: runningShellBuildInfo(),
      });

      const recipient = this.state.recipientEmail.trim();
      const lastBuiltMailMeta = {
        filename: built.filename,
        summary,
        includedData: built.includedData,
        includedPhotos: built.includedPhotos,
        snapshotOmissionReason: supportSnapshot.omissionReason,
      };

      const { shareBinaryFileOrDownload } = await import('@utils/webFileActions');
      const mode = await shareBinaryFileOrDownload({
        filename: built.filename,
        bytes: built.bytes,
        mimeType: 'application/zip',
        title: 'Bug Report',
        ...(sendViaShare
          ? {
              text: `${
                built.includedData ? 'Bug report logs and herd data' : 'Bug report logs'
              }${recipient ? ` for ${recipient}` : ''}`,
            }
          : {}),
      });
      this.setState({
        busy: false,
        lastBuiltMailMeta,
        feedback:
          mode === 'cancelled'
            ? SHARE_CANCELLED_MESSAGE
            : sendViaShare
              ? mode === 'shared'
                ? `Opened share sheet with ${built.filename}.${recipient ? ` You can send the bug report directly to ${recipient}.` : ''}`
                : `Saved ${built.filename}. Tap "Open Email Draft" below and attach the downloaded .ZIP${recipient ? ` to send to ${recipient}` : ''}.`
              : `Saved ${built.filename} (${built.logCount} log entries${
                  built.includedData ? `, ${built.animalCount} animals` : ''
                }).`,
      });
    } catch (err) {
      // Surfaced to user via CrashErrorBoundary state.
      this.setState({
        busy: false,
        feedback: err instanceof Error ? err.message : 'Could not make the report file.',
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
      <main className={`min-h-screen ${CN0} text-(--workspace-ink,#241e18) flex ${CN3} justify-center p-4 sm:p-6`}>
        <div className={`max-w-xl w-full min-w-0 bg-(--workspace-surface,#faf5eb) border ${CL0} rounded-2xl p-5 sm:p-6 space-y-5 shadow-sm overflow-hidden`}>
          <div className="flex items-start gap-3 min-w-0">
            <div className={`w-11 h-11 rounded-xl bg-(--workspace-terracotta-tint,#f5e1d5) border border-(--workspace-terracotta,#a64826) flex ${CN3} justify-center shrink-0`}>
              <AlertTriangle
                className="w-5 h-5 text-(--workspace-terracotta,#a64826)"
                aria-hidden="true"
              />
            </div>
            <div className="space-y-1.5 min-w-0">
              <h1 className={`font-display text-xl ${CN2} leading-snug text-(--workspace-ink,#241e18)`}>
                Something interrupted this screen
              </h1>
              <p className={`text-sm leading-relaxed ${CL1}`}>
                {error
                  ? 'Start with Reload App below — that clears this most of the time.'
                  : 'An unexpected problem paused this screen. Reloading usually fixes it.'}
              </p>
            </div>
          </div>

          <div className={`flex items-start gap-2.5 rounded-xl ${CN0} border ${CL0} px-3.5 py-3`}>
            <ShieldCheck
              className="w-5 h-5 text-(--workspace-sage,#2d5e3f) shrink-0 mt-0.5"
              aria-hidden="true"
            />
            <p className="text-sm font-medium leading-snug text-(--workspace-ink,#241e18)">
              Your saved herd and photos are safe on this device. Nothing has been deleted.
            </p>
          </div>

          {memoryFault && (
            <p className={`rounded-xl bg-(--workspace-terracotta-tint,#f5e1d5) border border-(--workspace-terracotta,#a64826) px-3.5 py-2.5 text-sm text-(--workspace-ink,#241e18)`}>
              Your device is low on memory, so photos stay off for now. Closing other browser tabs helps.
            </p>
          )}

          <div className="space-y-2.5">
            <button
              type="button"
              onClick={() => {
                getDiagnosticsPort().markCleanSessionExit();
                window.location.reload();
              }}
              className={`w-full min-h-12 px-4 py-3 rounded-xl ${SAGE} text-sm ${CN2} inline-flex ${CN3} justify-center gap-2`}
            >
              <RefreshCw className="w-4 h-4 shrink-0" aria-hidden="true" />
              Reload App
            </button>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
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
                className={`w-full min-h-11 px-3.5 py-2.5 rounded-xl border ${CL0} ${CN0} text-left`}
              >
                <span className={`flex ${CN3} gap-1.5 text-sm ${CN2} text-(--workspace-ink,#241e18)`}>
                  <RotateCcw className="w-4 h-4 shrink-0" aria-hidden="true" />
                  Try Recovering Screen
                </span>
                <span className={`block text-xs ${CL1} mt-0.5`}>
                  Reopen without reloading
                </span>
              </button>

              <button
                type="button"
                disabled={busy}
                onClick={async () => {
                  const showOffline = () =>
                    this.setState({ busy: false, feedback: CRASH_RESET_OFFLINE_MESSAGE });
                  if (isNavigatorOffline()) {
                    showOffline();
                    return;
                  }
                  this.setState({ busy: true, feedback: null });
                  try {
                    await purgeStaleBrowserCaches();
                  } finally {
                    if (isNavigatorOffline()) {
                      showOffline();
                    } else {
                      getDiagnosticsPort().markCleanSessionExit();
                      try {
                        window.location.href = `${window.location.pathname}?emergency_reset=true`;
                      } catch {
                        // Navigation can fail while the network is gone; keep the card up with the sentence.
                        showOffline();
                      }
                    }
                  }
                }}
                className={`w-full min-h-11 px-3.5 py-2.5 rounded-xl border ${CL0} ${CN0} text-left ${CN1}`}
              >
                <span className={`block text-sm ${CN2} text-(--workspace-ink,#241e18)`}>
                  Clear Cache and Reset
                </span>
                <span className={`block text-xs ${CL1} mt-0.5`}>
                  Refreshes app files; keeps records
                </span>
              </button>
            </div>
          </div>

          <div className="min-w-0">
            <button
              type="button"
              aria-expanded={showDetails}
              aria-controls="crash-technical-details"
              onClick={() => this.setState((s) => ({ showDetails: !s.showDetails }))}
              className={`min-h-10 w-full px-3 py-2 rounded-xl border ${CL0} text-xs font-medium ${CL1} inline-flex ${CN3} justify-between gap-2`}
            >
              <span>{showDetails ? 'Hide technical details' : 'Show technical details (for support)'}</span>
              <ChevronDown
                className={`w-4 h-4 shrink-0 transition-transform ${showDetails ? 'rotate-180' : ''}`}
                aria-hidden="true"
              />
            </button>
            {showDetails && (
              <pre
                id="crash-technical-details"
                role="region"
                tabIndex={0}
                aria-label="Technical crash details"
                className={`mt-2 p-3 rounded-lg ${CN0} border ${CL0} text-xs font-mono text-(--workspace-ink,#241e18) overflow-x-auto max-h-48 whitespace-pre-wrap break-all`}
              >
                {[error?.message, error?.stack, componentStack].filter(Boolean).join('\n\n') ||
                  'No extra technical details were captured.'}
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
              className={`${BTN42} ${SAGE} text-xs ${CN2} inline-flex ${CN3} gap-1.5`}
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
              className={`${BTN42} border ${CL0} text-xs ${CN2} inline-flex ${CN3} gap-1.5`}
            >
              <RefreshCw className="w-4 h-4" aria-hidden="true" />
              Reload App
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={async () => {
                const showOffline = () =>
                  this.setState({ busy: false, feedback: CRASH_RESET_OFFLINE_MESSAGE });
                if (isRescueOffline()) {
                  showOffline();
                  return;
                }
                this.setState({ busy: true, feedback: null });
                try {
                  await purgeStaleBrowserCaches();
                } finally {
                  if (isRescueOffline()) {
                    showOffline();
                  } else {
                    getDiagnosticsPort().markCleanSessionExit();
                    try {
                      window.location.href = `${window.location.pathname}?emergency_reset=true`;
                    } catch {
                      // Navigation can fail while the network is gone; keep the card up with the sentence.
                      showOffline();
                    }
                  }
                }
              }}
              className={`min-h-[42px] px-3.5 py-2 rounded-xl border ${CL0} text-xs font-medium inline-flex ${CN3} gap-1.5 ${CN1}`}
            >
              Clear Cache and Reset
            </button>
          </div>
          <InlineChunkBoundary
            label="the developer rescue links"
            fallback={() => (
              <p className={`text-xs leading-relaxed ${CL1}`}>
                Still stuck?{' '}
                <a
                  href={routeHrefFor('development', import.meta.env.BASE_URL || '/')}
                  className="underline font-semibold text-(--workspace-ink,#241e18)"
                >
                  Open the Developer page
                </a>
                . Extra rescue links did not load until you reload.
              </p>
            )}
          >
            <React.Suspense fallback={null}>
              <DeveloperRescueLink />
            </React.Suspense>
          </InlineChunkBoundary>

          <div className={`border-t ${CL0} pt-4 space-y-3`}>
            <div className="space-y-1">
              <h2 className={`text-sm ${CN2} text-(--workspace-ink,#241e18)`}>
                Crash Report (optional)
              </h2>
              <p className={`text-xs ${CL1}`}>
                Only needed if reloading did not fix it. Your records and photos are never added unless you tick the boxes below.
              </p>
            </div>

            <KeeperActionField />

            <div className="space-y-1 text-xs">
              <label
                htmlFor="crash-recipient-email"
                className="block font-semibold text-(--workspace-ink,#241e18)"
              >
                Support email (optional)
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
                placeholder="Recipient email address"
                className={`w-full min-h-11 px-3 py-2 rounded-lg ${CN0} border ${CL0} text-sm text-(--workspace-ink,#241e18) placeholder:text-(--workspace-muted,#63584a)`}
              />
            </div>

            <div className="space-y-1 text-xs text-(--workspace-ink,#241e18)">
              <label className={`flex ${CN3} gap-2.5 min-h-10 cursor-pointer`}>
                <input
                  type="checkbox"
                  checked={includeData}
                  onChange={(e) => {
                    const checked = e.target.checked;
                    this.setState((prev) => ({
                      includeData: checked,
                      includePhotos: checked && prev.includePhotos,
                    }));
                  }}
                />
                <span>
                  Include a copy of my offline herd (optional, off by default)
                </span>
              </label>
              {includeData && (
                <label className={`flex ${CN3} gap-2.5 min-h-10 cursor-pointer pl-6 ${CL1}`}>
                  <input
                    type="checkbox"
                    checked={includePhotos}
                    onChange={(e) => this.setState({ includePhotos: e.target.checked })}
                  />
                  <span>Include animal photos</span>
                </label>
              )}
            </div>

            <div className="flex flex-col sm:flex-row sm:flex-wrap gap-2">
              <button
                type="button"
                disabled={busy}
                onClick={() => void this.handleExportOrSendBundle(true)}
                className={`min-h-11 px-3.5 py-2 rounded-xl ${SAGE} text-xs ${CN2} inline-flex ${CN3} justify-center gap-1.5 ${CN1}`}
              >
                <Share2 className={ICON35} aria-hidden="true" />
                {includeData ? 'Send Bug Report + Data (.ZIP)' : 'Send Bug Report (.ZIP)'}
              </button>

              <button
                type="button"
                disabled={busy}
                onClick={() => void this.handleExportOrSendBundle(false)}
                className={`${CB0} min-h-11 justify-center`}
              >
                <Archive className={ICON35} aria-hidden="true" />
                Download Report (.ZIP)
              </button>

              <button
                type="button"
                disabled={busy}
                onClick={() => void this.handleDownloadLogsTxt()}
                className={`${CB0} min-h-11 justify-center`}
              >
                <Download className={ICON35} aria-hidden="true" />
                Download Logs Only (.TXT)
              </button>
            </div>

            {feedback && (
              <div
                role="status"
                aria-live="polite"
                className="p-3 rounded-xl bg-(--workspace-sage-tint,#dcebd9) border border-(--workspace-sage,#2d5e3f) text-xs text-(--workspace-ink,#241e18) space-y-2"
              >
                <div>{feedback}</div>
                {mailtoHref && (
                  <a
                    href={mailtoHref}
                    className={`inline-flex ${CN3} gap-1.5 ${CN2} underline text-(--workspace-sage,#2d5e3f)`}
                  >
                    <Mail className={ICON35} aria-hidden="true" />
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

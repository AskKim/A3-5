/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Contains faults inside the developer screens, so a problem there cannot take down the rest of the app.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Isolated Error Boundary for "Development" Developer & Troubleshooting Screen.
 *
 * Ensures any fault inside diagnostic inspection, memory dump tooling, or developer
 * state tools stays strictly isolated from active breeding, herd, and pedigree views,
 * logging crash telemetry cleanly while letting users recover locally or exit safely.
 */

import { AlertTriangle, Download, Home, RefreshCw, Settings, ShieldAlert } from 'lucide-react';
import React from 'react';

// Reuses the recovery-modal lazy chunk so the rescue link stays out of boot.
const DeveloperRescueLink = retryableLazy<Record<string, never>>(() =>
  import('./WipedStorageRecoveryModal').then((module) => ({ default: module.DeveloperRescueLink }))
);
import { getDiagnosticsPort } from '../app/ports/diagnostics';
import { InlineChunkBoundary, RouteChunkError, retryableLazy } from '@utils/lazyRoute';
import { routeHrefFor } from '@domain/routePaths';
import { runningShellBuildInfo } from '@utils/staleShell';
import { downloadTextFile } from '@utils/webFileActions';
import { KeeperActionField, readKeeperAction } from '@utils/keeperActionField';

const CB1 = 'min-h-11 sm:min-h-[38px] px-4 py-2 rounded-xl border border-(--workspace-border) ';
const CB0 = `${CB1}bg-(--workspace-canvas) hover:bg-(--workspace-subtle) text-xs font-semibold inline-flex items-center gap-1.5`;

interface DevelopmentErrorBoundaryImplProps {
  children: React.ReactNode;
  onExitToSettings: () => void;
  onExitToHome: () => void;
  caughtError?: Error;
}

interface DevelopmentErrorBoundaryImplState {
  hasError: boolean;
  error: Error | null;
  componentStack: string;
  showDetails: boolean;
  exportBusy: boolean;
  exportFeedback: string | null;
}

export class DevelopmentErrorBoundaryImpl extends React.Component<
  DevelopmentErrorBoundaryImplProps,
  DevelopmentErrorBoundaryImplState
> {
  constructor(props: DevelopmentErrorBoundaryImplProps) {
    super(props);
    this.state = {
      hasError: Boolean(props.caughtError),
      error: props.caughtError ?? null,
      componentStack: '',
      showDetails: false,
      exportBusy: false,
      exportFeedback: null,
    };
  }

  static getDerivedStateFromError(error: Error): Partial<DevelopmentErrorBoundaryImplState> {
    return {
      hasError: true,
      error,
      exportFeedback: null,
    };
  }

  componentDidMount(): void {
    const caught = this.props.caughtError;
    if (caught && !(caught instanceof RouteChunkError)) {
      getDiagnosticsPort().recordReactCrash(caught, caught.stack ?? '');
    }
  }

  componentDidCatch(error: Error, info: React.ErrorInfo): void {
    // A route chunk replaced by an update is not a developer-panel crash: let the outer
    // RouteErrorBoundary show the refresh notice and log it as a warning, not FATAL [react].
    if (error instanceof RouteChunkError) return;
    const compStack = info.componentStack || '';
    getDiagnosticsPort().recordReactCrash(error, compStack);
    this.setState({ componentStack: compStack });
  }

  private handleResetBoundary = () => {
    this.setState({
      hasError: false,
      error: null,
      componentStack: '',
      showDetails: false,
      exportFeedback: null,
    });
  };

  private handleDownloadCrashLogTxt = async () => {
    this.setState({ exportBusy: true, exportFeedback: null });
    try {
      const [entries, { formatSupportReportText }, { formatTimestampedBackupSlug }] = await Promise.all([
        getDiagnosticsPort().listDiagnosticLogs(),
        import('../domain/supportBundleText'),
        import('../domain/syncAndExports'),
      ]);
      const summary = await getDiagnosticsPort().getDiagnosticSummary(entries);
      const report = formatSupportReportText(
        entries,
        summary,
        null,
        undefined,
        runningShellBuildInfo(),
        readKeeperAction()
      );
      const filename = `pedigree-development-fault-${formatTimestampedBackupSlug()}.txt`;
      await downloadTextFile(filename, report, 'text/plain');
      this.setState({
        exportBusy: false,
        exportFeedback: `Downloaded ${filename} (${entries.length} diagnostic entries).`,
      });
    } catch (err) {
      // Surfaced to user via DevelopmentErrorBoundaryImpl state.
      this.setState({
        exportBusy: false,
        exportFeedback:
          err instanceof Error ? err.message : 'Could not export diagnostic log report.',
      });
    }
  };

  render(): React.ReactNode {
    if (!this.state.hasError) {
      return this.props.children;
    }

    if (this.state.error instanceof RouteChunkError) {
      // Re-throw so the route-level boundary owns the one calm refresh notice and its Reload.
      throw this.state.error;
    }

    const message = this.state.error?.message || 'Unexpected error inside Developer & Troubleshooting panel.';

    return (
      <section
        role="alert"
        aria-live="assertive"
        className="bg-(--workspace-surface) border border-(--workspace-danger) rounded-2xl p-6 space-y-4 max-w-3xl mx-auto"
      >
        <div className="flex items-start gap-3">
          <ShieldAlert className="w-6 h-6 text-(--workspace-danger) shrink-0 mt-0.5" aria-hidden="true" />
          <div className="space-y-1 min-w-0">
            <h1 className="font-display text-xl font-semibold text-(--workspace-ink)">
              &ldquo;Development&rdquo; Diagnostic Panel Hit an Isolated Error
            </h1>
            <p className="text-xs text-(--workspace-muted) leading-relaxed">
              This fault was trapped inside the Developer &amp; Troubleshooting boundary so your
              active herd records, breeding lab, and pedigrees remain completely safe and
              unaffected.
            </p>
          </div>
        </div>

        <div className="p-3 rounded-xl bg-(--workspace-terracotta-tint) border border-(--workspace-terracotta) text-xs font-mono text-(--workspace-ink) break-words">
          {message}
        </div>

        <InlineChunkBoundary
          label="the developer rescue links"
          fallback={() => (
            <p className="text-xs space-y-1">
              <a
                href={routeHrefFor('development', import.meta.env.BASE_URL || '/')}
                className="underline font-semibold inline-flex min-h-11 items-center"
              >
                Open the Developer page
              </a>{' '}
              — the extra rescue links did not load. Reload the app to try again.
            </p>
          )}
        >
          <React.Suspense fallback={null}>
            <DeveloperRescueLink />
          </React.Suspense>
        </InlineChunkBoundary>
        <KeeperActionField />

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={this.handleResetBoundary}
            className="min-h-11 sm:min-h-[38px] px-4 py-2 rounded-xl bg-(--workspace-sage) text-(--workspace-on-sage) text-xs font-semibold inline-flex items-center gap-1.5"
          >
            <RefreshCw className="w-4 h-4" aria-hidden="true" />
            Retry Developer Panel
          </button>

          <button
            type="button"
            onClick={this.props.onExitToSettings}
            className={CB0}
          >
            <Settings className="w-4 h-4" aria-hidden="true" />
            Back to Settings
          </button>

          <button
            type="button"
            onClick={this.props.onExitToHome}
            className={CB0}
          >
            <Home className="w-4 h-4" aria-hidden="true" />
            All Species Home
          </button>

          <button
            type="button"
            disabled={this.state.exportBusy}
            onClick={() => void this.handleDownloadCrashLogTxt()}
            className={`${CB1}bg-(--workspace-surface) hover:bg-(--workspace-subtle) text-xs font-medium inline-flex items-center gap-1.5 disabled:opacity-50`}
          >
            <Download className="w-4 h-4" aria-hidden="true" />
            {this.state.exportBusy ? 'Exporting Logs...' : 'Download Crash Logs (.TXT)'}
          </button>
        </div>

        {this.state.exportFeedback && (
          <div
            role="status"
            aria-live="polite"
            className="p-2.5 rounded-xl bg-(--workspace-sage-tint) border border-(--workspace-sage) text-xs"
          >
            {this.state.exportFeedback}
          </div>
        )}

        <div>
          <button
            type="button"
            onClick={() => this.setState((prev) => ({ showDetails: !prev.showDetails }))}
            aria-expanded={this.state.showDetails}
            className="text-xs underline text-(--workspace-muted) hover:text-(--workspace-ink) inline-flex items-center gap-1"
          >
            <AlertTriangle className="w-3.5 h-3.5" aria-hidden="true" />
            {this.state.showDetails ? 'Hide Technical Stack Trace' : 'Show Technical Stack Trace'}
          </button>

          {this.state.showDetails && (
            <pre
              role="region"
              tabIndex={0}
              aria-label="Technical stack trace"
              className="mt-2 p-3 rounded-xl bg-(--workspace-canvas) border border-(--workspace-border) font-mono text-[11px] overflow-x-auto max-h-60 whitespace-pre-wrap break-words text-(--workspace-muted)"
            >
              {this.state.error?.stack || message}
              {this.state.componentStack ? `\n\nComponent Stack:\n${this.state.componentStack}` : ''}
            </pre>
          )}
        </div>
      </section>
    );
  }
}

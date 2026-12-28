/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

/**
 * PART 1 — FOR HUMANS: The crash-log and support-bundle panel is a composition shell now. Its nine
 * cards live in `src/components/diagnostics/`, its state, probes, locks and reset-phrase gates live in
 * `useDiagnosticsBindings`, and this file only decides which group is shown.
 * PART 2 — FOR AI / DEVELOPERS: 2,043 lines became this shell plus nine cards; every moved block is
 * byte-verbatim, and each card takes a `Pick<DiagnosticsBindings, …>` slice.
 */
import {
  Bug,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';

import type { DiagnosticsAndSupportPanelProps, DiagnosticsHandlerProps } from './diagnostics/diagnosticsTypes';
import { useDiagnosticsBindings } from './diagnostics/useDiagnosticsBindings';
import { DiagnosticsMetricsCard } from './diagnostics/DiagnosticsMetricsCard';
import { DiagnosticsStorageCard } from './diagnostics/DiagnosticsStorageCard';
import { DiagnosticsRetentionCard } from './diagnostics/DiagnosticsRetentionCard';
import { DiagnosticsSupportExportCard } from './diagnostics/DiagnosticsSupportExportCard';
import { DiagnosticsLogViewer } from './diagnostics/DiagnosticsLogViewer';
import { DiagnosticsPhotoPrunerCard } from './diagnostics/DiagnosticsPhotoPrunerCard';
import { DiagnosticsDatabaseHealthCard } from './diagnostics/DiagnosticsDatabaseHealthCard';
import { DiagnosticsCacheRecoveryCard } from './diagnostics/DiagnosticsCacheRecoveryCard';
import { SaveFailureNotice } from './SaveFailureNotice';

export type { DiagnosticsAndSupportPanelProps };

/** The 14 members both developer workspaces pass to the panel identically. */
export type DiagnosticsPanelSharedProps = Pick<
  DiagnosticsAndSupportPanelProps,
  'snapshot' | 'deviceCapability' | 'storageStatus' | 'onRefreshStorageStatus' | keyof DiagnosticsHandlerProps
>;

/** Builds the shared panel bundle so both workspaces spread the same members into the panel. */
export function buildDiagnosticsPanelSharedProps(props: DiagnosticsPanelSharedProps): DiagnosticsPanelSharedProps {
  return {
    snapshot: props.snapshot,
    deviceCapability: props.deviceCapability,
    storageStatus: props.storageStatus,
    onRefreshStorageStatus: props.onRefreshStorageStatus,
    onScanDatabaseHealth: props.onScanDatabaseHealth,
    onRepairDatabaseHealth: props.onRepairDatabaseHealth,
    onResetDatabaseConnection: props.onResetDatabaseConnection,
    onPurgeCorruptedCaches: props.onPurgeCorruptedCaches,
    onLocateConflicts: props.onLocateConflicts,
    onHydrateSnapshotForExport: props.onHydrateSnapshotForExport,
    onAnalyzePhotoFootprint: props.onAnalyzePhotoFootprint,
    onPruneOrphanPhotos: props.onPruneOrphanPhotos,
    onReoptimizeOversizedPhotos: props.onReoptimizeOversizedPhotos,
    onPruneFullResPhotoPayloads: props.onPruneFullResPhotoPayloads,
  };
}

export function DiagnosticsAndSupportPanel(props: DiagnosticsAndSupportPanelProps) {
  const bindings = useDiagnosticsBindings(props);
  const {
    collapsible,
    config,
    entries,
    errorEntriesCountForHeader,
    expanded,
    isSectionExpanded,
    showMaintenanceSections,
    onToggleExpanded,
    showLogsSections,
    snapshot,
  } = bindings;

  return (
    <section
      id={showLogsSections ? 'crash-diagnostics' : 'maintenance-repair'}
      className="bg-[var(--workspace-surface)] border border-[var(--workspace-border)] rounded-2xl p-5 sm:p-6 space-y-5"
    >
      {collapsible ? (
        <button
          type="button"
          aria-expanded={isSectionExpanded}
          onClick={onToggleExpanded}
          className="w-full text-left flex items-start justify-between gap-3 group"
        >
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-display text-lg font-semibold text-[var(--workspace-ink)]">
                {showLogsSections
                  ? 'Crash Logs and Bug Reports'
                  : 'Database Health, Photo Pruner & Cache Recovery'}
              </h2>
              <span className="font-mono text-[11px] text-[var(--workspace-muted)]">
                {showLogsSections
                  ? `${entries.length} log${entries.length === 1 ? '' : 's'} · ${errorEntriesCountForHeader} error${errorEntriesCountForHeader === 1 ? '' : 's'}`
                  : `${(snapshot.animalPhotos ?? []).length} photo${(snapshot.animalPhotos ?? []).length === 1 ? '' : 's'} · DB health · Cache recovery`}
              </span>
            </div>
            <p className="text-xs text-[var(--workspace-muted)] mt-0.5">
              {showLogsSections
                ? `Keeps app crashes, failed actions and low-memory notes for ${config.retentionDays} days.`
                : 'Audit photo byte usage, scan structural integrity, reset connections, or purge stale browser caches safely.'}
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 shrink-0 text-xs font-semibold text-[var(--workspace-muted)] group-hover:text-[var(--workspace-ink)] pt-0.5">
            <Bug className="w-4 h-4 text-[var(--workspace-sage)] shrink-0" aria-hidden="true" />
            {isSectionExpanded ? (
              <ChevronUp className="w-4 h-4 shrink-0" aria-hidden="true" />
            ) : (
              <ChevronDown className="w-4 h-4 shrink-0" aria-hidden="true" />
            )}
          </span>
        </button>
      ) : (
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="font-display text-lg font-semibold text-[var(--workspace-ink)]">
              {showLogsSections
                ? 'Crash Logs and Bug Reports'
                : 'Database Health, Photo Pruner & Cache Recovery'}
            </h2>
            <p className="text-xs text-[var(--workspace-muted)] mt-0.5">
              {showLogsSections
                ? `Keeps app crashes, failed actions and low-memory notes for ${config.retentionDays} days.`
                : 'Audit photo byte usage, scan structural integrity, reset connections, or purge stale browser caches safely.'}
            </p>
          </div>
          <Bug className="w-5 h-5 text-[var(--workspace-sage)] shrink-0" aria-hidden="true" />
        </div>
      )}

      {isSectionExpanded && (
        <>
          {showLogsSections && (
            <>
              <DiagnosticsMetricsCard {...bindings} />
              <DiagnosticsStorageCard {...bindings} />
              <DiagnosticsRetentionCard {...bindings} />
              <DiagnosticsSupportExportCard {...bindings} />
              <DiagnosticsLogViewer {...bindings} />
            </>
          )}

          {showMaintenanceSections && (
            <>
              <DiagnosticsPhotoPrunerCard {...bindings} />
              <DiagnosticsDatabaseHealthCard {...bindings} />
              <SaveFailureNotice scope="diagnostics" />
              <DiagnosticsCacheRecoveryCard {...bindings} />
            </>
          )}
        </>
      )}
    </section>
  );
}

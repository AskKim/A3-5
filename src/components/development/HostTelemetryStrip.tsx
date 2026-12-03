/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The collapsible four-column host telemetry strip: tier, storage headroom, database footprint and network/update/outbox counters.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * One render region of `DevelopmentScreen.tsx`, moved here verbatim by IMP-577: markup, class
 * strings, copy, ordering and formatting are byte-identical to the console they came from. The
 * screen owns every hook, state value and handler; this module renders the bindings it is given and
 * nothing else, so the panel keeps its own guard only where it had one.
 */

import type { DeviceCapabilityController } from '../../app/ports/deviceCapabilityDetector';
import type { DevelopmentScreenProps } from './developmentTypes';
import { usePwaUpdateStatus } from '../../app/ports/pwaUpdateManager';
import { useConnectivityStatus } from '../../app/ports/storageProtection';
import { DeveloperConsoleSubunitId, computeSnapshotCollectionFootprint } from '../../domain/developmentGuardrails';
import { evaluateWorkloadForTier } from '../../domain/deviceCapability';
import { formatByteSizePure } from '../../domain/imageOptimizationSpec';
import { Activity, ChevronDown, ChevronUp, Cpu, Database, HardDrive, Wifi, WifiOff } from 'lucide-react';

export interface HostTelemetryStripProps extends Pick<DevelopmentScreenProps, 'snapshot' | 'storageStatus' | 'opfsSupported'> {
  assessment: DeviceCapabilityController['assessment'];
  baseId: string;
  connectivity: ReturnType<typeof useConnectivityStatus>;
  pwaUpdate: ReturnType<typeof usePwaUpdateStatus>;
  subunitOpen: Record<DeveloperConsoleSubunitId, boolean>;
  toggleSubunit: (id: DeveloperConsoleSubunitId) => void;
  collectionFootprint: ReturnType<typeof computeSnapshotCollectionFootprint>;
  workload: ReturnType<typeof evaluateWorkloadForTier>;
  pendingOutboxCount: number | null;
  unresolvedConflictCount: number | null;
}

export function HostTelemetryStrip({ assessment, snapshot, storageStatus, opfsSupported, baseId, connectivity, pwaUpdate, subunitOpen, toggleSubunit, collectionFootprint, workload, pendingOutboxCount, unresolvedConflictCount }: HostTelemetryStripProps) {
  return (
      <section
        aria-label="Host telemetry summary"
        className="bg-[var(--workspace-surface)] border border-[var(--workspace-border)] rounded-2xl p-4 sm:p-5 space-y-4"
      >
        <button
          type="button"
          aria-expanded={subunitOpen.telemetry}
          aria-controls={`${baseId}-telemetry-panel`}
          onClick={() => toggleSubunit('telemetry')}
          className="w-full text-left flex items-center justify-between gap-3 group"
        >
          <div className="min-w-0 flex-1 flex flex-wrap items-center gap-x-3 gap-y-1">
            <span className="inline-flex items-center gap-1.5 font-display text-sm font-bold text-[var(--workspace-ink)]">
              <Activity className="w-4 h-4 text-[var(--workspace-sage)] shrink-0" aria-hidden="true" />
              Host Telemetry Summary
            </span>
            <span className="font-mono text-[11px] tabular-nums text-[var(--workspace-muted)]">
              Tier {assessment.tier} ·{' '}
              {storageStatus?.supported && storageStatus.quotaBytes > 0
                ? `${storageStatus.percentUsed}% quota`
                : opfsSupported
                ? 'OPFS active'
                : 'IDB active'}{' '}
              · {collectionFootprint.totalRecords.toLocaleString('en-US')} records ·{' '}
              {connectivity.manualOffline
                ? 'Manual Offline'
                : connectivity.isEffectivelyOnline
                ? 'Online'
                : 'Offline'}
            </span>
          </div>
          {subunitOpen.telemetry ? (
            <ChevronUp
              className="w-4 h-4 text-[var(--workspace-muted)] group-hover:text-[var(--workspace-ink)] shrink-0"
              aria-hidden="true"
            />
          ) : (
            <ChevronDown
              className="w-4 h-4 text-[var(--workspace-muted)] group-hover:text-[var(--workspace-ink)] shrink-0"
              aria-hidden="true"
            />
          )}
        </button>

        {subunitOpen.telemetry && (
          <div
            id={`${baseId}-telemetry-panel`}
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-1"
          >
            <div className="bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] rounded-xl p-3.5">
              <div className="flex items-center justify-between gap-2 text-[11px] font-medium text-[var(--workspace-muted)]">
                <span>Detected Hardware Class</span>
                <Cpu className="w-3.5 h-3.5 text-[var(--workspace-sage)] shrink-0" aria-hidden="true" />
              </div>
              <div className="font-display text-lg font-bold tabular-nums text-[var(--workspace-ink)] mt-1">
                Tier {assessment.tier} · <span className="capitalize">{assessment.formFactor}</span>
              </div>
              <div className="text-[11px] font-mono text-[var(--workspace-muted)] truncate mt-0.5">
                {assessment.signalSummary} · {assessment.confidence}
              </div>
            </div>

            <div className="bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] rounded-xl p-3.5">
              <div className="flex items-center justify-between gap-2 text-[11px] font-medium text-[var(--workspace-muted)]">
                <span>Storage &amp; Quota Headroom</span>
                <HardDrive className="w-3.5 h-3.5 text-[var(--workspace-sage)] shrink-0" aria-hidden="true" />
              </div>
              <div className="font-mono text-lg font-bold tabular-nums text-[var(--workspace-ink)] mt-1">
                {storageStatus?.supported && storageStatus.quotaBytes > 0
                  ? `${storageStatus.percentUsed}% used`
                  : opfsSupported
                  ? 'OPFS Active'
                  : 'IDB Active'}
              </div>
              <div className="text-[11px] font-mono text-[var(--workspace-muted)] truncate mt-0.5">
                {storageStatus?.supported && storageStatus.quotaBytes > 0
                  ? `${formatByteSizePure(storageStatus.usageBytes)} / ${formatByteSizePure(storageStatus.quotaBytes)}`
                  : opfsSupported
                  ? 'OPFS + SQLite active'
                  : 'IndexedDB / fallback'}
                {' · '}
                {storageStatus?.persisted ? 'Persistent' : 'Best-effort'}
              </div>
            </div>

            <div className="bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] rounded-xl p-3.5">
              <div className="flex items-center justify-between gap-2 text-[11px] font-medium text-[var(--workspace-muted)]">
                <span>Database Footprint</span>
                <Database className="w-3.5 h-3.5 text-[var(--workspace-sage)] shrink-0" aria-hidden="true" />
              </div>
              <div className="font-mono text-lg font-bold tabular-nums text-[var(--workspace-ink)] mt-1">
                {collectionFootprint.totalRecords.toLocaleString('en-US')} records
              </div>
              <div className="text-[11px] font-mono text-[var(--workspace-muted)] truncate mt-0.5">
                ~{formatByteSizePure(collectionFootprint.totalEstimatedBytes)} ·{' '}
                {assessment.definition.maxRecommendedRecords
                  ? `${workload.utilizationPercent ?? 0}% of Tier ${assessment.tier} cap`
                  : `${snapshot.animals.length} animals`}
              </div>
            </div>

            <div className="bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] rounded-xl p-3.5">
              <div className="flex items-center justify-between gap-2 text-[11px] font-medium text-[var(--workspace-muted)]">
                <span>Network, Update &amp; Sync</span>
                {connectivity.isEffectivelyOnline ? (
                  <Wifi className="w-3.5 h-3.5 text-[var(--workspace-sage)] shrink-0" aria-hidden="true" />
                ) : (
                  <WifiOff className="w-3.5 h-3.5 text-[var(--workspace-terracotta)] shrink-0" aria-hidden="true" />
                )}
              </div>
              <div className="font-display text-lg font-bold text-[var(--workspace-ink)] mt-1">
                {connectivity.manualOffline
                  ? 'Manual Offline'
                  : connectivity.isEffectivelyOnline
                  ? 'Online'
                  : 'Offline'}
              </div>
              <div className="text-[11px] font-mono text-[var(--workspace-muted)] truncate mt-0.5">
                SW: {pwaUpdate.state.policy}
                {pendingOutboxCount !== null ? ` · Outbox: ${pendingOutboxCount}` : ''}
                {unresolvedConflictCount !== null && unresolvedConflictCount > 0
                  ? ` · Conflicts: ${unresolvedConflictCount}`
                  : ''}
              </div>
            </div>
          </div>
        )}
      </section>
  );
}

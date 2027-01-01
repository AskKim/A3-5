/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The collapsible four-column host telemetry strip: tier, storage headroom, database footprint and network/update/outbox counters.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * The collapsible host telemetry strip, moved out of `DevelopmentScreen.tsx` by IMP-577: tier,
 * storage headroom, database footprint and the network, update and outbox counters, reading its
 * live status from the hooks and props it is given.
 */

import { CLASSES } from './developmentClasses';
import type { DeviceCapabilityController } from '../../app/ports/deviceCapabilityDetector';
import type { DevelopmentScreenProps } from './developmentTypes';
import { usePwaUpdateStatus } from '../../app/ports/pwaUpdateManager';
import { useConnectivityStatus } from '../../app/ports/storageProtection';
import { DeveloperConsoleSubunitId, computeSnapshotCollectionFootprint } from '../../domain/developmentGuardrails';
import { evaluateWorkloadForTier } from '../../domain/deviceCapability';
import { formatByteSizePure } from '../../domain/imageOptimizationSpec';
import { Activity, ChevronDown, ChevronUp, Cpu, Database, HardDrive, Wifi, WifiOff } from 'lucide-react';

interface HostTelemetryStripProps extends Pick<DevelopmentScreenProps, 'snapshot' | 'storageStatus' | 'opfsSupported'> {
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
        aria-labelledby={`${baseId}-telemetry-heading`}
        className={`${CLASSES.n} ${CLASSES.v} p-4 sm:p-5 space-y-4`}
      >
        <button
          type="button"
          aria-expanded={subunitOpen.telemetry}
          aria-controls={`${baseId}-telemetry-panel`}
          onClick={() => toggleSubunit('telemetry')}
          className={`w-full min-h-[24px] text-left flex ${CLASSES.r} gap-3 group`}
        >
          <div className={`min-w-0 flex-1 ${CLASSES.k} gap-x-3 gap-y-1`}>
            <h2
              id={`${baseId}-telemetry-heading`}
              className={`inline-flex items-center gap-1.5 font-display text-sm ${CLASSES.z}`}
            >
              <Activity className={`w-4 h-4 ${CLASSES.m}`} aria-hidden="true" />
              Host Telemetry Summary
            </h2>
            <span className={`font-mono text-[11px] ${CLASSES.J}`}>
              Tier {assessment.tier} ·{' '}
              {storageStatus?.supported && storageStatus.quotaBytes > 0
                ? `${storageStatus.percentUsed}% quota`
                : opfsSupported
                ? 'OPFS active'
                : 'IDB Active'}{' '}
              · {collectionFootprint.totalRecords.toLocaleString('en-US')} records ·{' '}
              {connectivity.manualOffline
                ? 'Pause App Updates'
                : connectivity.isEffectivelyOnline
                ? 'Online'
                : 'Offline'}
            </span>
          </div>
          {subunitOpen.telemetry ? (
            <ChevronUp
              className={`w-4 h-4 ${CLASSES.h} shrink-0`}
              aria-hidden="true"
            />
          ) : (
            <ChevronDown
              className={`w-4 h-4 ${CLASSES.h} shrink-0`}
              aria-hidden="true"
            />
          )}
        </button>

        {subunitOpen.telemetry && (
          <div
            id={`${baseId}-telemetry-panel`}
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-1"
          >
            <div className={`bg-[var(--workspace-canvas)] border ${CLASSES.o} p-3.5`}>
              <div className={`flex ${CLASSES.r} gap-2 ${CLASSES.l}`}>
                <span>Detected Hardware Class</span>
                <Cpu className={`${CLASSES.B} shrink-0`} aria-hidden="true" />
              </div>
              <div className="font-display text-lg font-bold tabular-nums text-[var(--workspace-ink)] mt-1">
                Tier {assessment.tier} · <span className="capitalize">{assessment.formFactor}</span>
              </div>
              <div className={CLASSES.y}>
                {assessment.signalSummary} · {assessment.confidence}
              </div>
            </div>

            <div className={`bg-[var(--workspace-canvas)] border ${CLASSES.o} p-3.5`}>
              <div className={`flex ${CLASSES.r} gap-2 ${CLASSES.l}`}>
                <span>Storage &amp; Quota Headroom</span>
                <HardDrive className={`${CLASSES.B} shrink-0`} aria-hidden="true" />
              </div>
              <div className="font-mono text-lg font-bold tabular-nums text-[var(--workspace-ink)] mt-1">
                {storageStatus?.supported && storageStatus.quotaBytes > 0
                  ? `${storageStatus.percentUsed}% used`
                  : opfsSupported
                  ? 'OPFS Active'
                  : 'IDB Active'}
              </div>
              <div className={CLASSES.y}>
                {storageStatus?.supported && storageStatus.quotaBytes > 0
                  ? `${formatByteSizePure(storageStatus.usageBytes)} / ${formatByteSizePure(storageStatus.quotaBytes)}`
                  : opfsSupported
                  ? 'OPFS + SQLite active'
                  : 'IndexedDB / fallback'}
                {' · '}
                {storageStatus?.persisted ? 'Persistent' : 'Best-effort'}
              </div>
            </div>

            <div className={`bg-[var(--workspace-canvas)] border ${CLASSES.o} p-3.5`}>
              <div className={`flex ${CLASSES.r} gap-2 ${CLASSES.l}`}>
                <span>Database Footprint</span>
                <Database className={`${CLASSES.B} shrink-0`} aria-hidden="true" />
              </div>
              <div className="font-mono text-lg font-bold tabular-nums text-[var(--workspace-ink)] mt-1">
                {collectionFootprint.totalRecords.toLocaleString('en-US')} records
              </div>
              <div className={CLASSES.y}>
                ~{formatByteSizePure(collectionFootprint.totalEstimatedBytes)} ·{' '}
                {assessment.definition.maxRecommendedRecords
                  ? `${workload.utilizationPercent ?? 0}% of Tier ${assessment.tier} cap`
                  : `${snapshot.animals.length} animal${snapshot.animals.length === 1 ? '' : 's'}`}
              </div>
            </div>

            <div className={`bg-[var(--workspace-canvas)] border ${CLASSES.o} p-3.5`}>
              <div className={`flex ${CLASSES.r} gap-2 ${CLASSES.l}`}>
                <span>Network, Update &amp; Sync</span>
                {connectivity.isEffectivelyOnline ? (
                  <Wifi className={`${CLASSES.B} shrink-0`} aria-hidden="true" />
                ) : (
                  <WifiOff className="w-3.5 h-3.5 text-[var(--workspace-terracotta)] shrink-0" aria-hidden="true" />
                )}
              </div>
              <div className={`font-display text-lg ${CLASSES.z} mt-1`}>
                {connectivity.manualOffline
                  ? 'Pause App Updates'
                  : connectivity.isEffectivelyOnline
                  ? 'Online'
                  : 'Offline'}
              </div>
              <div className={CLASSES.y}>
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

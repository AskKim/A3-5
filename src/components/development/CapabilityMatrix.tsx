/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The permanent five-tier capability and memory hierarchy reference, with its high-density comparison table.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * One render region of `DevelopmentScreen.tsx`, moved here verbatim by IMP-577: markup, class
 * strings, copy, ordering and formatting are byte-identical to the console they came from. The
 * screen owns every hook, state value and handler; this module renders the bindings it is given and
 * nothing else, so the panel keeps its own guard only where it had one.
 */

import type { DeviceCapabilityController } from '../../app/ports/deviceCapabilityDetector';
import type { DevelopmentScreenProps } from './developmentTypes';
import { DeveloperConsoleSubunitId } from '../../domain/developmentGuardrails';
import { DEVICE_CAPABILITY_TIER_LIST, getTierStoragePolicy } from '../../domain/deviceCapability';
import { formatByteSizePure } from '../../domain/imageOptimizationSpec';
import { ChevronDown, ChevronUp, Cpu, RefreshCw } from 'lucide-react';

export interface CapabilityMatrixProps extends Pick<DevelopmentScreenProps, 'snapshot' | 'deviceCapability'> {
  assessment: DeviceCapabilityController['assessment'];
  baseId: string;
  subunitOpen: Record<DeveloperConsoleSubunitId, boolean>;
  toggleSubunit: (id: DeveloperConsoleSubunitId) => void;
  activeTierPolicy: ReturnType<typeof getTierStoragePolicy>;
}

export function CapabilityMatrix({ assessment, snapshot, deviceCapability, baseId, subunitOpen, toggleSubunit, activeTierPolicy }: CapabilityMatrixProps) {
  return (
      <section
        data-permanent-tier-hierarchy="true"
        aria-labelledby={`${baseId}-tier-hierarchy-title`}
        className="bg-[var(--workspace-surface)] border border-[var(--workspace-border)] rounded-2xl p-4 sm:p-5 space-y-4"
      >
        <button
          type="button"
          aria-expanded={subunitOpen.tier_hierarchy}
          aria-controls={`${baseId}-tier-hierarchy-panel`}
          onClick={() => toggleSubunit('tier_hierarchy')}
          className="w-full text-left flex items-start justify-between gap-3 group"
        >
          <div className="space-y-0.5 min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono text-[var(--workspace-sage)]">
              <Cpu className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>PERMANENT REFERENCE · NON-CLOSEABLE MATRIX</span>
            </div>
            <div className="flex flex-wrap items-baseline gap-x-3 gap-y-0.5">
              <h2
                id={`${baseId}-tier-hierarchy-title`}
                className="font-display text-lg font-bold text-[var(--workspace-ink)]"
              >
                Device Tier &amp; Memory Hierarchy Guidelines (Tiers 1–5)
              </h2>
              <span className="font-mono text-[11px] text-[var(--workspace-muted)]">
                Tier {assessment.tier} ({assessment.definition.title}) ·{' '}
                {assessment.definition.recommendedImagePreset} ·{' '}
                {assessment.definition.recommendedDefaultGenerations}G
              </span>
            </div>
          </div>
          {subunitOpen.tier_hierarchy ? (
            <ChevronUp
              className="w-4 h-4 text-[var(--workspace-muted)] group-hover:text-[var(--workspace-ink)] shrink-0 mt-1"
              aria-hidden="true"
            />
          ) : (
            <ChevronDown
              className="w-4 h-4 text-[var(--workspace-muted)] group-hover:text-[var(--workspace-ink)] shrink-0 mt-1"
              aria-hidden="true"
            />
          )}
        </button>

        {subunitOpen.tier_hierarchy && (
          <div id={`${baseId}-tier-hierarchy-panel`} className="space-y-4 pt-1">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-xs text-[var(--workspace-muted)] leading-relaxed flex-1 min-w-[220px]">
                Host hardware is currently classified as{' '}
                <strong className="text-[var(--workspace-ink)]">
                  Tier {assessment.tier} ({assessment.definition.title})
                </strong>
                {' · '}recommended photo preset{' '}
                <span className="font-mono text-[var(--workspace-ink)]">
                  {assessment.definition.recommendedImagePreset}
                </span>
                {' · '}startup tree default{' '}
                <span className="font-mono text-[var(--workspace-ink)]">
                  {assessment.definition.recommendedDefaultGenerations}G
                </span>
                {' · '}safe import ceiling{' '}
                <span className="font-mono text-[var(--workspace-ink)]">
                  {formatByteSizePure(activeTierPolicy.maxSafeImportBytesHint)}
                </span>
                .
              </p>

              <button
                type="button"
                onClick={() => deviceCapability.refreshDetection()}
                className="min-h-[38px] sm:min-h-[34px] px-3 py-1.5 rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] hover:bg-[var(--workspace-subtle)] text-xs font-semibold inline-flex items-center gap-1.5 shrink-0"
              >
                <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                Re-probe Hardware
              </button>
            </div>

            {/* High-Density Comparison Table */}
            <div
              role="region"
              tabIndex={0}
              aria-label="Device capability tier comparison table"
              className="overflow-x-auto border border-[var(--workspace-border)] rounded-xl"
            >
              <table aria-label="Device capability tier comparison" className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-[var(--workspace-canvas)] border-b border-[var(--workspace-border)] text-[11px] font-mono uppercase tracking-wide text-[var(--workspace-muted)]">
                    <th scope="col" className="py-2.5 px-3">Tier &amp; Class</th>
                    <th scope="col" className="py-2.5 px-3">Hardware &amp; JS Heap Reality</th>
                    <th scope="col" className="py-2.5 px-3">Workload Cap &amp; Defaults</th>
                    <th scope="col" className="py-2.5 px-3">Vault / IDB Policy</th>
                    <th scope="col" className="py-2.5 px-3">Warning Banner Rules</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--workspace-border)]">
                  {DEVICE_CAPABILITY_TIER_LIST.map((def) => {
                    const isCurrent = def.tier === assessment.tier;
                    const tierPolicy = getTierStoragePolicy(def.tier);
                    return (
                      <tr
                        key={def.tier}
                        className={
                          isCurrent
                            ? 'bg-[var(--workspace-sage-tint)]/45 font-medium text-[var(--workspace-ink)]'
                            : 'bg-[var(--workspace-surface)] text-[var(--workspace-ink)]'
                        }
                      >
                        <td className="py-2.5 px-3 align-top whitespace-nowrap">
                          <div className="flex items-center gap-1.5 font-semibold">
                            <span className="font-mono">Tier {def.tier}</span>
                            {isCurrent && (
                              <span className="text-[10px] font-mono uppercase text-[var(--workspace-sage)] font-bold">
                                · Current
                              </span>
                            )}
                          </div>
                          <div className="text-[11px] text-[var(--workspace-muted)] whitespace-normal mt-0.5 max-w-[170px]">
                            {def.title}
                          </div>
                        </td>
                        <td className="py-2.5 px-3 align-top text-[11px] space-y-0.5 min-w-[210px]">
                          <div>{def.targetHardware}</div>
                          <div className="text-[var(--workspace-muted)]">{def.browserReality}</div>
                        </td>
                        <td className="py-2.5 px-3 align-top text-[11px] font-mono tabular-nums whitespace-nowrap">
                          <div>
                            Cap:{' '}
                            {def.maxRecommendedRecords
                              ? `≤ ${def.maxRecommendedRecords.toLocaleString('en-US')}`
                              : '25,000+'}
                          </div>
                          <div className="text-[var(--workspace-muted)]">
                            {def.recommendedImagePreset} · {def.recommendedDefaultGenerations}G
                          </div>
                          <div className="text-[var(--workspace-muted)]">
                            Import ≤ {formatByteSizePure(tierPolicy.maxSafeImportBytesHint)}
                          </div>
                        </td>
                        <td className="py-2.5 px-3 align-top text-[11px] font-mono tabular-nums whitespace-nowrap">
                          <div>
                            OPFS: {tierPolicy.monthlyCap}m / {tierPolicy.preUpgradeCap}u /{' '}
                            {tierPolicy.manualCap}man
                          </div>
                          <div className="text-[var(--workspace-muted)]">
                            Rolling IDB: {tierPolicy.rollingIdbCap} ·{' '}
                            {tierPolicy.dehydrateMirrorPhotos ? 'Dehydrate' : 'Full-res mirror'}
                          </div>
                        </td>
                        <td className="py-2.5 px-3 align-top text-[11px] text-[var(--workspace-muted)] min-w-[160px]">
                          Home: {def.homeClosable ? 'Closable' : 'Locked visible'}
                          {' · '}
                          Settings: {def.settingsClosable ? 'Closable' : 'Permanent'}
                          {def.canReopenInSettings ? ' · Reopenable' : ''}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Compact 3-Layer Hybrid Storage & Browser Reality Footer */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-[11px] text-[var(--workspace-muted)] pt-2 border-t border-[var(--workspace-border)]">
              <div>
                <span className="font-semibold text-[var(--workspace-ink)]">3-Layer Hybrid Storage: </span>
                Primary SQLite WASM / IndexedDB snapshot · OPFS{' '}
                <span className="font-mono">/backups</span> &amp;{' '}
                <span className="font-mono">/archives</span> + streamed{' '}
                <span className="font-mono">/tmp</span> staging · Cross-device Backup Sync folder
                offload.
              </div>
              <div>
                <span className="font-semibold text-[var(--workspace-ink)]">Active Memory Guardrails: </span>
                Tiers 1–3 dehydrate full-res photos from 15s IDB fallback mirrors &amp; rolling
                backups (3–4× heap reduction) while preserving primary SQLite full-res &amp;
                thumbnails.
              </div>
            </div>
          </div>
        )}
      </section>
  );
}

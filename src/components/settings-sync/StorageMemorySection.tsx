/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: One panel of the settings screen, moved out verbatim so the screen is a
 * composition of the panels it renders.
 * PART 2 — FOR AI / DEVELOPERS: IMP-597; the bindings slice this panel reads is its props type.
 */
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Preferences, calendar setup, appearance, and the buttons that launch backups and tools.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Workspace Preferences, Calendar Integration, Appearance Studio & Backup/Tool Launchers (`Settings`).
 * Logically organized with a default-open Top Navigation & Status Hub plus 6 collapsible subunits
 * (all defaulting to collapsed until expanded individually or via "Open All"):
 * - Top Unit (Open by default): Title, "Open All / Collapse All" control, unified Quick Launchers
 *   (Backup Hub, Health Library, Help Guides, Developer, About, Prompts), Jump-to-Section nav,
 *   and Live Status strip.
 * 1. Farm & Breeder Details (Workspace name, Breeder name, Logo, Contact & Address with 100% Local Privacy)
 * 2. Species & Pedigree Standards (Merged Species Setup + Units, Currency & Pedigree)
 * 3. Appearance & Custom Color Studio (Theme mode, Warm presets, Custom color pickers)
 * 4. Calendar Integration & Task Alarms (Destination modes, Google calendar, Automated dispatch, Alarms)
 * 5. Device Storage, Photos & Memory (Storage meter, Compression presets, OPFS auto-offload, Device tier)
 * 6. Backup, Sync, Install & Shortcuts (Merged Backup/Sync/Install/Health + Keyboard Shortcuts)
 */

import { ChevronDown, ChevronUp, HardDrive } from 'lucide-react';

import {
  formatByteSizePure,
  IMAGE_OPTIMIZATION_PRESETS,
  ImageOptimizationPresetId,
} from '../../domain/imageOptimizationSpec';
import { DeviceCapabilityCard } from '.././DeviceCapabilityCard';
import { ImageCompressionNotice } from '.././ImageCompressionNotice';

import type { SettingsSyncBindings } from './useSettingsSyncBindings';

export type StorageMemorySectionProps = Pick<
  SettingsSyncBindings,
  | 'allPhotos'
  | 'autoOffloadRetiredToOpfs'
  | 'baseId'
  | 'deviceCapability'
  | 'imageOptimizationPreset'
  | 'onUpdateSettings'
  | 'opfsSupported'
  | 'setAutoOffloadRetiredToOpfs'
  | 'setImageOptimizationPreset'
  | 'settings'
  | 'storageQuotaSummary'
  | 'storageStatus'
  | 'subunitOpen'
  | 'toggleSubunit'
  | 'totalPhotoSavingsPct'
  | 'totalStoredPhotoBytes'
  | 'totalWorkspaceRecords'
>;

export function StorageMemorySection(props: StorageMemorySectionProps) {
  const { allPhotos, autoOffloadRetiredToOpfs, baseId, deviceCapability, imageOptimizationPreset, onUpdateSettings, opfsSupported, setAutoOffloadRetiredToOpfs, setImageOptimizationPreset, settings, storageQuotaSummary, storageStatus, subunitOpen, toggleSubunit, totalPhotoSavingsPct, totalStoredPhotoBytes, totalWorkspaceRecords } = props;

  return (
    <>
            <section
              id={`${baseId}-section-storage_memory`}
              aria-labelledby={`${baseId}-heading-storage_memory`}
              className="scroll-mt-4 bg-[var(--workspace-surface)] border border-[var(--workspace-border)] rounded-3xl p-5 sm:p-6 space-y-5 shadow-xs"
            >
              <button
                type="button"
                aria-expanded={subunitOpen.storage_memory}
                aria-controls={`${baseId}-panel-storage_memory`}
                onClick={() => toggleSubunit('storage_memory')}
                className="w-full text-left flex items-start justify-between gap-3 group"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2
                      id={`${baseId}-heading-storage_memory`}
                      className="font-display text-lg font-bold text-[var(--workspace-ink)] flex items-center gap-2"
                    >
                      <HardDrive className="w-4 h-4 text-[var(--workspace-sage)] shrink-0" aria-hidden="true" />
                      <span>Device Storage, Photos &amp; Memory</span>
                    </h2>
                    <span className="font-mono text-[11px] tabular-nums text-[var(--workspace-muted)]">
                      {storageQuotaSummary} · {allPhotos.length} photo{allPhotos.length === 1 ? '' : 's'} ·{' '}
                      {IMAGE_OPTIMIZATION_PRESETS[imageOptimizationPreset].shortBadge}
                    </span>
                  </div>
                  <p className="text-xs text-[var(--workspace-muted)] mt-0.5">
                    Storage quotas, photo compression presets, offloaded animals, and device tier
                  </p>
                </div>
                <span className="inline-flex items-center shrink-0 text-[var(--workspace-muted)] group-hover:text-[var(--workspace-ink)] pt-1">
                  {subunitOpen.storage_memory ? (
                    <ChevronUp className="w-4 h-4" aria-hidden="true" />
                  ) : (
                    <ChevronDown className="w-4 h-4" aria-hidden="true" />
                  )}
                </span>
              </button>

              {subunitOpen.storage_memory && (
                <div
                  id={`${baseId}-panel-storage_memory`}
                  className="space-y-5 pt-4 border-t border-[var(--workspace-border)]"
                >
                  {/* Storage Quota Meter */}
                  {storageStatus && storageStatus.supported && (
                    <div className="p-4 rounded-2xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                        <span className="inline-flex items-center gap-1.5 font-semibold text-[var(--workspace-ink)]">
                          <HardDrive className="w-4 h-4 text-[var(--workspace-slate)]" aria-hidden="true" />
                          <span>Space the app uses in this browser</span>
                          {storageStatus.persisted ? (
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-[var(--workspace-sage-tint)] text-[var(--workspace-sage)] border border-[var(--workspace-sage)]/40">
                              Protected
                            </span>
                          ) : (
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-medium bg-[var(--workspace-canvas)] text-[var(--workspace-muted)] border border-[var(--workspace-border)]">
                              Standard
                            </span>
                          )}
                        </span>
                        <span className="font-mono tabular-nums text-[11px] text-[var(--workspace-muted)]">
                          {storageStatus.quotaBytes > 0
                            ? `${formatByteSizePure(storageStatus.usageBytes)} of ${formatByteSizePure(storageStatus.quotaBytes)} the browser allows (${storageStatus.percentUsed}%)`
                            : `${formatByteSizePure(storageStatus.usageBytes)} used`}
                        </span>
                      </div>

                      <p className="text-[11px] text-[var(--workspace-muted)]">
                        Counts the app&apos;s own files, copies and snapshots. Your records alone are smaller.
                      </p>

                      {storageStatus.quotaBytes > 0 && (
                        <div
                          className="h-2 rounded-full bg-[var(--workspace-subtle)] overflow-hidden"
                          role="progressbar"
                          aria-label="Browser storage quota usage"
                          aria-valuenow={Math.round(storageStatus.percentUsed)}
                          aria-valuemin={0}
                          aria-valuemax={100}
                        >
                          <div
                            style={{ width: `${Math.max(1, Math.min(100, storageStatus.percentUsed))}%` }}
                            className={`h-full rounded-full transition-all ${
                              storageStatus.percentUsed >= 90
                                ? 'bg-[var(--workspace-danger)]'
                                : storageStatus.percentUsed >= 75
                                  ? 'bg-[var(--workspace-terracotta)]'
                                  : 'bg-[var(--workspace-sage)]'
                            }`}
                          />
                        </div>
                      )}

                      {storageStatus.percentUsed >= 75 && (
                        <p className="text-[11px] text-[var(--workspace-terracotta)] font-medium">
                          Storage is above {Math.round(storageStatus.percentUsed)}% of quota. Consider
                          exporting a Complete .ZIP backup or choosing a smaller photo optimization preset.
                        </p>
                      )}
                    </div>
                  )}

                  {/* Photo Compression Profile */}
                  <div className="space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <label
                        htmlFor={`${baseId}-imageOptimizationPreset`}
                        className="block text-xs font-semibold text-[var(--workspace-ink)]"
                      >
                        Image Optimization Profile
                      </label>
                      <span className="text-[11px] font-mono tabular-nums text-[var(--workspace-muted)]">
                        {allPhotos.length} photo{allPhotos.length === 1 ? '' : 's'} ·{' '}
                        {formatByteSizePure(totalStoredPhotoBytes)}
                        {totalPhotoSavingsPct > 0 ? ` (-${totalPhotoSavingsPct}% saved)` : ''}
                      </span>
                    </div>

                    <select
                      id={`${baseId}-imageOptimizationPreset`}
                      value={imageOptimizationPreset}
                      onChange={(e) =>
                        setImageOptimizationPreset(e.target.value as ImageOptimizationPresetId)
                      }
                      className="w-full min-h-[42px] px-3.5 py-2 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-sm font-medium"
                    >
                      {Object.values(IMAGE_OPTIMIZATION_PRESETS).map((preset) => (
                        <option key={preset.id} value={preset.id}>
                          {preset.shortBadge} — {preset.typicalSizeHint}
                        </option>
                      ))}
                    </select>

                    <p className="text-[11px] text-[var(--workspace-muted)]">
                      {IMAGE_OPTIMIZATION_PRESETS[imageOptimizationPreset].description}
                    </p>

                    <ImageCompressionNotice />
                  </div>

                  {/* OPFS Retired Animals Auto-Offload */}
                  <div className="pt-2 border-t border-[var(--workspace-border)] text-xs">
                    <label className="flex items-start gap-2.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={autoOffloadRetiredToOpfs}
                        disabled={!opfsSupported}
                        onChange={(e) => setAutoOffloadRetiredToOpfs(e.target.checked)}
                        className="w-4 h-4 mt-0.5 accent-[var(--workspace-sage)] rounded shrink-0"
                      />
                      <span>
                        <span className="font-medium text-[var(--workspace-ink)] block">
                          Auto-offload Sold &amp; Deceased animals in this browser
                        </span>
                        <span className="text-[11px] text-[var(--workspace-muted)] block mt-0.5">
                          Moves their photos and care logs out of your active herd in this browser to save memory, while keeping all lineage data intact.
                        </span>
                      </span>
                    </label>
                  </div>

                  {/* Device Capability & Tier Governor */}
                  {deviceCapability && (
                    <div className="pt-2 border-t border-[var(--workspace-border)]">
                      <DeviceCapabilityCard
                        location="settings"
                        controller={deviceCapability}
                        settings={settings}
                        totalWorkspaceRecords={totalWorkspaceRecords}
                        onApplyLowMemorySettings={(patch) => onUpdateSettings(patch)}
                      />
                    </div>
                  )}
                </div>
              )}
            </section>
    </>
  );
}

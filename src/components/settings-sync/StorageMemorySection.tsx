/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The storage and memory panel: storage quota, persistence lock, image-optimisation preset and the retired-animal offload control.
 * PART 2 — FOR AI / DEVELOPERS: IMP-597; the bindings slice this panel reads is its props type.
 */

import { CLASSES } from './settingsClasses';
import { HardDrive } from 'lucide-react';
import { isModulePanelOn } from '@app/ModuleHider';
import { StorageForecastCard } from './StorageForecastCard';

import {
  formatByteSizePure,
  IMAGE_OPTIMIZATION_PRESETS,
  ImageOptimizationPresetId,
} from '../../domain/imageOptimizationSpec';
import { STORAGE_FULL_SETTINGS_NOTE } from './settingsSyncTypes';
import { photoOffNoticeForAssessment } from '../../app/ports/imageOptimizer';
import { DeviceCapabilityCard } from '.././DeviceCapabilityCard';
import { ImageCompressionNotice } from '.././ImageCompressionNotice';

import type { SettingsSyncBindings } from './useSettingsSyncBindings';
import { SettingsSectionFrame } from './SettingsSectionFrame';

type StorageMemorySectionProps = Pick<
  SettingsSyncBindings,
  | 'allPhotos'
  | 'autoOffloadRetiredToOpfs'
  | 'baseId'
  | 'deviceCapability'
  | 'imageOptimizationPreset'
  | 'onOpenImportExportHub'
  | 'onUpdateSettings'
  | 'opfsSupported'
  | 'setAutoOffloadRetiredToOpfs'
  | 'setImageOptimizationPreset'
  | 'settings'
  | 'storageFullKnown'
  | 'storageQuotaSummary'
  | 'storageStatus'
  | 'subunitOpen'
  | 'toggleSubunit'
  | 'totalPhotoSavingsPct'
  | 'totalStoredPhotoBytes'
  | 'totalWorkspaceRecords'
>;

export function StorageMemorySection(props: StorageMemorySectionProps) {
  const { allPhotos, autoOffloadRetiredToOpfs, baseId, deviceCapability, imageOptimizationPreset, onOpenImportExportHub, onUpdateSettings, opfsSupported, setAutoOffloadRetiredToOpfs, setImageOptimizationPreset, settings, storageFullKnown, storageQuotaSummary, storageStatus, subunitOpen, toggleSubunit, totalPhotoSavingsPct, totalStoredPhotoBytes, totalWorkspaceRecords } = props;
  const photoOffNotice = deviceCapability
    ? photoOffNoticeForAssessment(deviceCapability.assessment)
    : null;

  return (
    <>
            <SettingsSectionFrame
              baseId={baseId}
              id="storage_memory"
              icon={HardDrive}
              title="Device Storage, Photos & Memory"
              meta={`${storageQuotaSummary} · ${allPhotos.length} photo${allPhotos.length === 1 ? '' : 's'} · ${IMAGE_OPTIMIZATION_PRESETS[imageOptimizationPreset].shortBadge}`}
              metaClass="tabular-nums"
              note={storageFullKnown ? STORAGE_FULL_SETTINGS_NOTE : undefined}
              description="Storage quotas, photo presets, offloaded animals and device tier"
              open={subunitOpen.storage_memory}
              onToggle={() => toggleSubunit('storage_memory')}
            >
    {/* Storage Quota Meter */}
    {storageStatus && storageStatus.supported && (
      <div className={`p-4 ${CLASSES.j} ${CLASSES.a} space-y-2`}>
        <div className={`flex flex-wrap ${CLASSES.m} gap-2 text-xs`}>
          <span className={`${CLASSES.g} gap-1.5 ${CLASSES.c}`}>
            <HardDrive className="w-4 h-4 text-[var(--workspace-slate)]" aria-hidden="true" />
            <span>Space this site uses in this browser</span>
            {storageStatus.persisted ? (
              <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-[var(--workspace-sage-tint)] text-[var(--workspace-sage)] border border-[var(--workspace-sage)]/40">
                Protected
              </span>
            ) : (
              <span className={`px-2 py-0.5 rounded-full text-xs font-medium bg-[var(--workspace-canvas)] text-[var(--workspace-muted)] ${CLASSES.a}`}>
                Standard
              </span>
            )}
          </span>
          <span className="font-mono tabular-nums text-xs text-[var(--workspace-muted)]">
            {storageStatus.quotaBytes > 0
              ? `${formatByteSizePure(storageStatus.usageBytes)} of ${formatByteSizePure(storageStatus.quotaBytes)} the browser allows (${storageStatus.percentUsed}%)`
              : `${formatByteSizePure(storageStatus.usageBytes)} used`}
          </span>
        </div>

        <p className="text-xs text-[var(--workspace-muted)]">
          This is the browser&apos;s estimate for this whole site; it includes your herd data, the app&apos;s files, caches and local Backup Copies, and the browser can move it on its own. A restore first saves a local Backup Copy of the herd and leaves it in this browser, so this figure can rise after a restore even when no records are lost.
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
          <p className="text-xs text-[var(--workspace-terracotta)] font-medium">
            Storage is above {Math.round(storageStatus.percentUsed)}% of quota. Export a Complete .ZIP backup or choose a smaller photo preset.
          </p>
        )}
      </div>
    )}

    {/* Storage Forecast (owned by the hidden-by-default `storage-forecast` module) */}
    {isModulePanelOn('storage-forecast') && (
      <StorageForecastCard
        storageStatus={storageStatus}
        allPhotos={allPhotos}
        totalStoredPhotoBytes={totalStoredPhotoBytes}
        totalWorkspaceRecords={totalWorkspaceRecords}
        onOpenImportExportHub={onOpenImportExportHub}
      />
    )}

    {/* Photo Compression Profile */}
    <div className="space-y-3">
      <div className={`flex flex-wrap ${CLASSES.m} gap-2`}>
        <label
          htmlFor={`${baseId}-imageOptimizationPreset`}
          className={`block text-xs ${CLASSES.c}`}
        >
          Image Optimization Profile
        </label>
        <span className="text-xs font-mono tabular-nums text-[var(--workspace-muted)]">
          {allPhotos.length} photo{allPhotos.length === 1 ? '' : 's'} ·{' '}
          {formatByteSizePure(totalStoredPhotoBytes)}
          {totalPhotoSavingsPct > 0 ? ` (-${totalPhotoSavingsPct}% saved)` : ''}
        </span>
      </div>

      {photoOffNotice ? (
        <p className="text-xs leading-relaxed text-[var(--workspace-ink)]">
          {photoOffNotice}
        </p>
      ) : (
        <>
          <select
            id={`${baseId}-imageOptimizationPreset`}
            value={imageOptimizationPreset}
            onChange={(e) =>
              setImageOptimizationPreset(e.target.value as ImageOptimizationPresetId)
            }
            className={`w-full min-h-[44px] px-3.5 py-2 ${CLASSES.n} ${CLASSES.a} text-sm font-medium`}
          >
            {Object.values(IMAGE_OPTIMIZATION_PRESETS).map((preset) => (
              <option
                key={preset.id}
                value={preset.id}
                title={`${preset.label} — ${preset.typicalSizeHint}`}
              >
                {preset.shortBadge}
              </option>
            ))}
          </select>

          <p className="text-xs text-[var(--workspace-muted)]">
            {IMAGE_OPTIMIZATION_PRESETS[imageOptimizationPreset].description}
          </p>

          <ImageCompressionNotice />
        </>
      )}
    </div>

    {/* Device Storage: Retired Animals Auto-Offload */}
    <div className={`pt-2 ${CLASSES.f} text-xs`}>
      <label className="flex items-start gap-2.5 cursor-pointer min-h-[44px]">
        <input
          type="checkbox"
          checked={autoOffloadRetiredToOpfs}
          disabled={!opfsSupported}
          onChange={(e) => setAutoOffloadRetiredToOpfs(e.target.checked)}
        />
        <span>
          <span className="font-medium text-[var(--workspace-ink)] block">
            Auto-offload Sold &amp; Deceased animals in this browser
          </span>
          <span className="text-xs text-[var(--workspace-muted)] block mt-0.5">
            Moves their photos and care logs out of your active herd. They stay in Device Storage
            until you delete them, so this does not free space.
          </span>
        </span>
      </label>
    </div>

    {/* Device Capability & Tier Governor */}
    {deviceCapability && (
      <div className={`pt-2 ${CLASSES.f}`}>
        <DeviceCapabilityCard
          location="settings"
          controller={deviceCapability}
          settings={settings}
          totalWorkspaceRecords={totalWorkspaceRecords}
          onApplyLowMemorySettings={(patch) => onUpdateSettings(patch)}
        />
      </div>
    )}

            </SettingsSectionFrame>
    </>
  );
}

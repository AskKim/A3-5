/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The Storage Forecast card inside Device Storage: estimated space ranges,
 * a calm forecast, top space contributors, a "Bounce Right Back" readiness check, and safe doors
 * to trim — with no automatic deletion of anything.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * The card component lives in the `@askkim/pwa-diagnostics` package
 * (`node_modules/@askkim/pwa-diagnostics/src/StorageForecastCard.tsx`), which prints exact byte
 * values and an exact fill-up date. This host wrapper owns the honest host copy instead: it reuses
 * the package's pure forecast math (`@askkim/pwa-diagnostics/storageForecast`) and Pedigree's
 * localStorage key, safe storage probe, clock, byte formatter, route hrefs, and CSS class tokens.
 */

import { useEffect, useState } from 'react';
import { HardDrive, Image as ImageIcon, ShieldCheck } from 'lucide-react';
import {
  appendStorageForecastSample,
  computeStorageForecast,
  normalizeStorageForecastSamples,
  rankStorageContributors,
  STORAGE_FORECAST_NOT_ENOUGH_HISTORY_LABEL,
  STORAGE_FORECAST_QUOTA_UNAVAILABLE_LABEL,
  type StorageContributorItem,
  type StorageForecastSample,
} from '@askkim/pwa-diagnostics/storageForecast';
import { formatByteSizePure } from '../../domain/imageOptimizationSpec';
import { nowIsoUtc } from '../../domain/models';
import { getSafeLocalStorage } from '../../app/ports/storageProbes';
import { routeHrefFor } from '@domain/routePaths';
import { CLASSES } from './settingsClasses';
import type { StorageForecastCardProps } from './StorageForecastCardPluginProps';

export type { StorageForecastCardProps } from './StorageForecastCardPluginProps';

const STORAGE_FORECAST_SAMPLES_KEY = 'pedigree.storageForecast.samples.v1';
const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
] as const;

function readForecastSamples(storageKey: string): StorageForecastSample[] {
  const ls = getSafeLocalStorage();
  if (!ls) return [];
  try {
    const raw = ls.getItem(storageKey);
    if (!raw) return [];
    return normalizeStorageForecastSamples(JSON.parse(raw));
  } catch {
    // Corrupt or blocked saved history is treated as no samples; the card still renders safely.
    return [];
  }
}

function writeForecastSamples(storageKey: string, samples: readonly StorageForecastSample[]): void {
  const ls = getSafeLocalStorage();
  if (!ls) return;
  try {
    ls.setItem(storageKey, JSON.stringify(samples));
  } catch {
    // Non-fatal in private browsing or tight quota; the forecast still renders from memory.
  }
}

/** A calm approximate range around a browser estimate; never a promised exact byte value. */
function formatByteRange(bytes: number): string {
  const safe = Math.max(0, Number.isFinite(bytes) ? bytes : 0);
  if (safe === 0) return '0 B';
  const low = formatByteSizePure(safe * 0.9);
  const high = formatByteSizePure(safe * 1.1);
  return low === high ? `about ${low}` : `about ${low}–${high}`;
}

function addDaysLabel(ymdIso: string, days: number): string | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(ymdIso);
  if (!match) return null;
  const stamp = new Date(
    Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3]) + Math.round(days))
  );
  if (!Number.isFinite(stamp.getTime())) return null;
  return `${MONTH_NAMES[stamp.getUTCMonth()]} ${stamp.getUTCDate()}, ${stamp.getUTCFullYear()}`;
}

function formatDayRange(fastDays: number, slowDays: number): string {
  const low = Math.max(0, Math.round(fastDays));
  const high = Math.max(low, Math.round(slowDays));
  if (high < 1) return 'less than a day';
  if (low === high) return low === 1 ? 'about 1 day' : `about ${low} days`;
  return `roughly ${low}–${high} days`;
}

function buildForecastSentence(
  forecast: ReturnType<typeof computeStorageForecast>,
  nowIso: string
): string {
  if (forecast.label === STORAGE_FORECAST_QUOTA_UNAVAILABLE_LABEL) {
    return `${STORAGE_FORECAST_QUOTA_UNAVAILABLE_LABEL} Space readings are browser estimates.`;
  }
  if (forecast.label === STORAGE_FORECAST_NOT_ENOUGH_HISTORY_LABEL) {
    return `${STORAGE_FORECAST_NOT_ENOUGH_HISTORY_LABEL}. Space readings are browser estimates.`;
  }
  if (forecast.estimatedDaysLeft === null || forecast.freeBytes === null || forecast.bytesPerDay <= 0) {
    return `${forecast.label}. Space readings are browser estimates.`;
  }
  if (forecast.estimatedDaysLeft > 36_500) {
    return 'At the recent growth rate, this browser likely has more than 100 years of space left. Space readings are browser estimates.';
  }
  const fastDays = forecast.freeBytes / (forecast.bytesPerDay * 1.25);
  const slowDays = forecast.freeBytes / (forecast.bytesPerDay * 0.75);
  const start = addDaysLabel(nowIso, fastDays);
  const end = addDaysLabel(nowIso, slowDays);
  if (!start || !end) {
    return `At the recent growth rate, this browser has space for ${formatDayRange(fastDays, slowDays)}. Space readings are browser estimates.`;
  }
  const dates = start === end ? start : `${start}–${end}`;
  return `At the recent growth rate, this browser may fill up around ${dates} (${formatDayRange(fastDays, slowDays)}). Space readings are browser estimates.`;
}

function buildContributorItems(
  allPhotos: StorageForecastCardProps['allPhotos'],
  totalWorkspaceRecords: number,
  totalStoredPhotoBytes: number,
  usageBytes: number | null
): StorageContributorItem[] {
  const bySpecies = new Map<string, { label: string; bytes: number; count: number }>();
  for (const photo of allPhotos) {
    const groupLabel = (photo.species || 'Unspecified').trim() || 'Unspecified';
    const key = groupLabel.toLowerCase();
    const bucket = bySpecies.get(key) ?? { label: groupLabel, bytes: 0, count: 0 };
    bucket.bytes += Math.max(0, Number(photo.storedBytes) || 0);
    bucket.count += 1;
    bySpecies.set(key, bucket);
  }

  const items: StorageContributorItem[] = Array.from(bySpecies.entries()).map(([key, bucket]) => ({
    id: `photo-${key}`,
    label: `Photos · ${bucket.label} (${bucket.count})`,
    bytes: bucket.bytes,
    kind: 'photo' as const,
  }));

  if (totalWorkspaceRecords > 0) {
    const residual =
      usageBytes !== null ? Math.max(0, usageBytes - Math.max(0, totalStoredPhotoBytes)) : 0;
    items.push({
      id: 'records',
      label: `Records & other site data (${totalWorkspaceRecords} records)`,
      bytes: residual,
      kind: 'record',
    });
  }

  return items;
}

export function StorageForecastCard(props: StorageForecastCardProps) {
  const base = import.meta.env.BASE_URL || '/';
  const backupHref = routeHrefFor('importExport', base);
  const photoManagementHref = `${routeHrefFor('development', base)}#maintenance-repair`;
  const {
    storageStatus,
    allPhotos,
    totalStoredPhotoBytes,
    totalWorkspaceRecords,
    onOpenImportExportHub,
  } = props;
  const [samples, setSamples] = useState<StorageForecastSample[]>(() =>
    readForecastSamples(STORAGE_FORECAST_SAMPLES_KEY)
  );

  const supported = Boolean(storageStatus && storageStatus.supported);
  const usageBytes = storageStatus ? storageStatus.usageBytes : null;
  const checkedAtIso = storageStatus?.checkedAtIso;

  useEffect(() => {
    if (!supported || usageBytes === null || !Number.isFinite(usageBytes) || usageBytes < 0) return;
    const atIso = checkedAtIso || nowIsoUtc();
    const nextSample: StorageForecastSample = { atIso, usedBytes: usageBytes };
    setSamples((prev) => {
      const next = appendStorageForecastSample(prev, nextSample, atIso);
      if (next === prev) return prev;
      writeForecastSamples(STORAGE_FORECAST_SAMPLES_KEY, next);
      return next;
    });
  }, [supported, usageBytes, checkedAtIso]);

  const quotaBytes = storageStatus?.quotaBytes ?? 0;
  const quotaAvailable = supported && quotaBytes > 0;
  const forecastNowIso = checkedAtIso || nowIsoUtc();
  const forecast = computeStorageForecast({
    samples,
    quotaBytes,
    nowIso: forecastNowIso,
  });
  const usedPercent = quotaAvailable
    ? Math.max(0, Math.min(100, Math.round((forecast.usedBytes / quotaBytes) * 100)))
    : 0;
  const contributors = rankStorageContributors(
    buildContributorItems(allPhotos, totalWorkspaceRecords, totalStoredPhotoBytes, usageBytes)
  );
  const freeBytes = forecast.freeBytes;
  const spaceIsTight =
    quotaAvailable && freeBytes !== null && (freeBytes / quotaBytes < 0.15 || freeBytes < 50_000_000);
  const readinessText = !quotaAvailable
    ? 'This browser does not report free space. Keep a downloaded backup file off this device so you can bounce right back.'
    : spaceIsTight
      ? 'Space is tight. Free some room with Photo Management, and keep a downloaded backup file off this device. A restore may not have room to save a safety copy first.'
      : 'There is room to save a safety copy before a restore. Keep a downloaded backup file off this device too, so you can bounce right back if browser data is cleared.';

  return (
    <div className={`p-4 ${CLASSES.j} ${CLASSES.a} space-y-3 min-w-0`}>
      <div className={`flex flex-wrap ${CLASSES.m} gap-2 text-xs`}>
        <span className={`${CLASSES.g} gap-1.5 ${CLASSES.c}`}>
          <HardDrive className="w-4 h-4 text-[var(--workspace-sage)] shrink-0" aria-hidden="true" />
          <span>Storage Forecast</span>
        </span>
        <span className={`font-mono tabular-nums ${CLASSES.b}`}>
          {quotaAvailable
            ? `${formatByteRange(forecast.usedBytes)} used · ${formatByteRange(freeBytes ?? 0)} free`
            : `${formatByteRange(forecast.usedBytes)} used`}
        </span>
      </div>

      {quotaAvailable ? (
        <div
          className="h-2 rounded-full bg-[var(--workspace-subtle)] overflow-hidden"
          role="progressbar"
          aria-label="Storage forecast quota usage"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={usedPercent}
        >
          <div
            style={{ width: `${Math.max(1, usedPercent)}%` }}
            className={`h-full rounded-full transition-all ${
              usedPercent >= 90
                ? 'bg-[var(--workspace-danger)]'
                : usedPercent >= 75
                  ? 'bg-[var(--workspace-terracotta)]'
                  : 'bg-[var(--workspace-sage)]'
            }`}
          />
        </div>
      ) : null}

      <p className="text-xs leading-relaxed text-[var(--workspace-ink)]" role="status" aria-live="polite">
        {buildForecastSentence(forecast, forecastNowIso)}
      </p>

      {contributors.length > 0 && (
        <div className="space-y-1.5">
          <h3 className={`text-[11px] ${CLASSES.l}`}>Top space contributors</h3>
          <ul className="space-y-1 text-xs min-w-0">
            {contributors.map((item) => (
              <li
                key={item.id}
                className="flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5 min-w-0"
              >
                <span className="inline-flex items-center gap-1.5 min-w-0 break-words text-[var(--workspace-ink)]">
                  {item.kind === 'photo' ? (
                    <ImageIcon className="w-3.5 h-3.5 text-[var(--workspace-sage)] shrink-0" aria-hidden="true" />
                  ) : null}
                  <span className="min-w-0 break-words">{item.label}</span>
                </span>
                <span className="font-mono tabular-nums text-[var(--workspace-muted)] shrink-0">
                  {formatByteSizePure(item.bytes)}
                </span>
              </li>
            ))}
          </ul>
          {contributors.some((item) => item.kind === 'record') && (
            <p className={`${CLASSES.b}`}>
              Record bytes are estimated as total site usage minus stored photos.
            </p>
          )}
        </div>
      )}

      <div className={`rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-surface)] p-3 space-y-1`}>
        <h3 className="text-xs font-semibold text-[var(--workspace-ink)] inline-flex items-center gap-1.5">
          <ShieldCheck className="w-3.5 h-3.5 text-[var(--workspace-muted)] shrink-0" aria-hidden="true" />
          <span>&quot;Bounce Right Back&quot; readiness check</span>
        </h3>
        <p className={`${CLASSES.b} leading-relaxed`}>{readinessText}</p>
      </div>

      <div className="flex flex-wrap gap-2">
        {onOpenImportExportHub ? (
          <button
            type="button"
            onClick={() => onOpenImportExportHub('backup')}
            className={`min-h-11 min-w-11 px-3.5 py-2 rounded-xl ${CLASSES.s} ${CLASSES.h} ${CLASSES.g} gap-1.5 hover:opacity-95`}
          >
            <ShieldCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Backup Copies</span>
          </button>
        ) : (
          <a
            href={backupHref}
            className={`min-h-11 min-w-11 px-3.5 py-2 rounded-xl ${CLASSES.s} ${CLASSES.h} ${CLASSES.g} gap-1.5 hover:opacity-95`}
          >
            <ShieldCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Backup Copies</span>
          </a>
        )}
        <a
          href={photoManagementHref}
          className={`min-h-11 min-w-11 px-3.5 py-2 rounded-xl ${CLASSES.L} ${CLASSES.a} ${CLASSES.M} text-xs ${CLASSES.c} ${CLASSES.g} gap-1.5`}
        >
          <ImageIcon className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>Photo Management</span>
        </a>
      </div>
      <p className={`${CLASSES.b}`}>
        Nothing is deleted automatically. Use these links to trim photos or make a backup yourself.
      </p>
    </div>
  );
}

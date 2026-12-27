/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The Storage Forecast card inside Device Storage: how full storage is, how
 * fast it grew, a calm fill-up estimate only when the readings support one, the top space
 * contributors, and safe doors to trim — with no automatic deletion of anything.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Owned by the `storage-forecast` module (hidden by default through the Module Hider). It reads
 * the current `StorageProtectionStatus`, keeps a bounded 30-entry sample history in `localStorage`
 * through the safe probe with try/catch guards, and links to Backup Copies and Photo Management.
 */

import { useEffect, useState } from 'react';
import { HardDrive, Image as ImageIcon, ShieldCheck } from 'lucide-react';

import {
  appendStorageForecastSample,
  computeStorageForecast,
  normalizeStorageForecastSamples,
  rankStorageContributors,
  type StorageContributorItem,
  type StorageForecastSample,
} from '../../domain/storageForecast';
import { formatByteSizePure } from '../../domain/imageOptimizationSpec';
import { nowIsoUtc } from '../../domain/models';
import { getSafeLocalStorage } from '../../app/ports/storageProbes';
import { routeHrefFor } from '@domain/routePaths';
import type { AnimalPhoto } from '../../domain/models';
import type { StorageProtectionStatus } from '../../app/ports/storageProtection';
import { CLASSES } from './settingsClasses';

const STORAGE_FORECAST_SAMPLES_KEY = 'pedigree.storageForecast.samples.v1';

export interface StorageForecastCardProps {
  readonly storageStatus: StorageProtectionStatus | null;
  readonly allPhotos: readonly AnimalPhoto[];
  readonly totalStoredPhotoBytes: number;
  readonly totalWorkspaceRecords: number;
  readonly onOpenImportExportHub?: (section?: 'backup') => void;
}

function readForecastSamples(): StorageForecastSample[] {
  const ls = getSafeLocalStorage();
  if (!ls) return [];
  try {
    const raw = ls.getItem(STORAGE_FORECAST_SAMPLES_KEY);
    if (!raw) return [];
    return normalizeStorageForecastSamples(JSON.parse(raw));
  } catch {
    // Silent by decision: an unreadable cache is the same as no history, and a fresh sample replaces it.
    return [];
  }
}

function writeForecastSamples(samples: readonly StorageForecastSample[]): void {
  const ls = getSafeLocalStorage();
  if (!ls) return;
  try {
    ls.setItem(STORAGE_FORECAST_SAMPLES_KEY, JSON.stringify(samples));
  } catch {
    // Non-fatal in private browsing or tight quota; the forecast still renders from memory.
  }
}

function buildContributorItems(
  allPhotos: readonly AnimalPhoto[],
  totalWorkspaceRecords: number,
  totalStoredPhotoBytes: number,
  usageBytes: number | null
): StorageContributorItem[] {
  const bySpecies = new Map<string, { label: string; bytes: number; count: number }>();
  for (const photo of allPhotos) {
    const species = (photo.species || 'Unspecified').trim() || 'Unspecified';
    const key = species.toLowerCase();
    const bucket = bySpecies.get(key) ?? { label: species, bytes: 0, count: 0 };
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

export function StorageForecastCard({
  storageStatus,
  allPhotos,
  totalStoredPhotoBytes,
  totalWorkspaceRecords,
  onOpenImportExportHub,
}: StorageForecastCardProps) {
  const [samples, setSamples] = useState<StorageForecastSample[]>(() => readForecastSamples());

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
      writeForecastSamples(next);
      return next;
    });
  }, [supported, usageBytes, checkedAtIso]);

  const quotaBytes = storageStatus?.quotaBytes ?? 0;
  const quotaAvailable = supported && quotaBytes > 0;
  const forecast = computeStorageForecast({
    samples,
    quotaBytes,
    nowIso: checkedAtIso || nowIsoUtc(),
  });
  const usedPercent = quotaAvailable
    ? Math.max(0, Math.min(100, Math.round((forecast.usedBytes / quotaBytes) * 100)))
    : 0;
  const contributors = rankStorageContributors(
    buildContributorItems(allPhotos, totalWorkspaceRecords, totalStoredPhotoBytes, usageBytes)
  );
  const base = import.meta.env.BASE_URL || '/';
  const photoManagementHref = `${routeHrefFor('development', base)}#maintenance-repair`;

  return (
    <div className={`p-4 ${CLASSES.j} ${CLASSES.a} space-y-3 min-w-0`}>
      <div className={`flex flex-wrap ${CLASSES.m} gap-2 text-xs`}>
        <span className={`${CLASSES.g} gap-1.5 ${CLASSES.c}`}>
          <HardDrive className="w-4 h-4 text-[var(--workspace-sage)] shrink-0" aria-hidden="true" />
          <span>Storage Forecast</span>
        </span>
        <span className={`font-mono tabular-nums ${CLASSES.b}`}>
          {quotaAvailable
            ? `${formatByteSizePure(forecast.usedBytes)} used · ${formatByteSizePure(forecast.freeBytes ?? 0)} free`
            : `${formatByteSizePure(forecast.usedBytes)} used`}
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

      <p className={`text-xs leading-relaxed text-[var(--workspace-ink)]`} role="status" aria-live="polite">
        {forecast.label.endsWith('.') ? forecast.label : `${forecast.label}.`}
      </p>

      {contributors.length > 0 && (
        <div className="space-y-1.5">
          <h3 className={`text-[11px] ${CLASSES.l}`}>Top space contributors</h3>
          <ul className="space-y-1 text-xs min-w-0">
            {contributors.map((item) => (
              <li
                key={item.id}
                className={`flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5 min-w-0`}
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
            href={routeHrefFor('importExport', base)}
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

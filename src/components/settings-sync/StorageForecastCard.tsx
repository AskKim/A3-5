/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Thin host wrapper for the Storage Forecast card inside Device Storage.
 * PART 2 — FOR AI / DEVELOPERS: Delegates forecast math and rendering to
 * `@askkim/pwa-diagnostics/StorageForecastCard` while supplying Pedigree's localStorage key,
 * safe storage probe, clock, byte formatter, route hrefs, and CSS class tokens. Kept as a local
 * stub target for `MODULE_MOUNTED_PANELS['storage-forecast']`.
 */

import { StorageForecastCard as PluginStorageForecastCard } from '@askkim/pwa-diagnostics/StorageForecastCard';
import { formatByteSizePure } from '../../domain/imageOptimizationSpec';
import { nowIsoUtc } from '../../domain/models';
import { getSafeLocalStorage } from '../../app/ports/storageProbes';
import { routeHrefFor } from '@domain/routePaths';
import { CLASSES } from './settingsClasses';
import type { StorageForecastCardProps } from './StorageForecastCardPluginProps';

export type { StorageForecastCardProps } from './StorageForecastCardPluginProps';

const STORAGE_FORECAST_SAMPLES_KEY = 'pedigree.storageForecast.samples.v1';

export function StorageForecastCard(props: StorageForecastCardProps) {
  const base = import.meta.env.BASE_URL || '/';
  return (
    <PluginStorageForecastCard
      {...props}
      samplesKey={STORAGE_FORECAST_SAMPLES_KEY}
      getStorage={getSafeLocalStorage}
      nowIso={nowIsoUtc}
      formatByteSize={formatByteSizePure}
      backupHref={routeHrefFor('importExport', base)}
      photoManagementHref={`${routeHrefFor('development', base)}#maintenance-repair`}
      classes={CLASSES}
    />
  );
}

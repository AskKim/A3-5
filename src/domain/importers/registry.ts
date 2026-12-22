/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The list of import formats, so a new source can be added without touching the screens.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Central External Platform Importer Registry (`src/domain/importers/registry.ts`).
 *
 * Designed so every additional livestock/pedigree platform we add (Kintracs, Hutch, Livestocked,
 * CattleMax, etc.) registers cleanly in one array with zero UI rewrite.
 *
 * HerdBoss exports and spreadsheet/JSON tables are separate entries, so the app module registry can
 * hide one format without taking its sibling with it. The Evans XML export entry reads the
 * `ExportedData` .XML export only; the `.XPEDX` flat file is not read here.
 */

import { createGenericImporterRegistry } from '@engine/primitives/genericRegistries';
import { EvansXmlImporter } from './evans/evansImporter';
import { HerdBossImporter } from './herdBossImporter';
import { PlatformImporter } from './importerTypes';
import { UniversalPedigreeImporter } from './csvPedigreeImporter';

export interface ImporterPluginDescriptor {
  readonly id: string;
  readonly label: string;
  readonly extensions: readonly string[];
  readonly moduleId: string;
  readonly load: () => Promise<PlatformImporter>;
}

export const IMPORTER_PLUGIN_DESCRIPTORS: readonly ImporterPluginDescriptor[] = [
  {
    id: 'herdboss',
    label: 'HerdBoss',
    extensions: ['.zip', '.csv', '.tsv', '.json'],
    moduleId: 'herdboss',
    load: async () => (await import('./herdBossImporter')).HerdBossImporter,
  },
  {
    id: 'universal-pedigree',
    label: 'Spreadsheet / JSON',
    extensions: ['.csv', '.tsv', '.txt', '.json', '.zip'],
    moduleId: 'csv-importer',
    load: async () => (await import('./csvPedigreeImporter')).UniversalPedigreeImporter,
  },
  {
    id: 'evans-xml',
    label: 'Evans XML',
    extensions: ['.xml'],
    moduleId: 'evans',
    load: async () => (await import('./evans/evansImporter')).EvansXmlImporter,
  },
];

export const PLATFORM_IMPORTERS: PlatformImporter[] = [
  HerdBossImporter,
  // The spreadsheet/JSON reader stays first: the panel opens on the platform listed first, and most
  // keepers bring a spreadsheet.
  UniversalPedigreeImporter,
  EvansXmlImporter,
  // A hidden module's reader is stubbed to `() => null` at build time, so an entry with no id is
  // dropped here; otherwise `getById` would fall back to it and hand a function back as an importer.
].filter((importer) => typeof importer.id === 'string');

// A build can hide every format at once (`verify:hidden-builds` does), which leaves this list empty:
// the registry contract wants at least one importer, so build it only when something ships rather
// than throw while the worker or the hub is merely being loaded.
const DEFAULT_IMPORTER_REGISTRY =
  PLATFORM_IMPORTERS.length > 0 ? createGenericImporterRegistry(PLATFORM_IMPORTERS) : null;

export function getImporterPluginDescriptorById(
  id: string
): ImporterPluginDescriptor | undefined {
  return IMPORTER_PLUGIN_DESCRIPTORS.find((entry) => entry.id === id);
}

export async function loadPlatformImporterById(id: string): Promise<PlatformImporter> {
  const descriptor = getImporterPluginDescriptorById(id);
  if (descriptor) {
    const loaded = await descriptor.load();
    if (loaded && typeof loaded.id === 'string') {
      return loaded;
    }
  }
  return getPlatformImporterById(id);
}

export function getPlatformImporterById(id: string): PlatformImporter {
  if (DEFAULT_IMPORTER_REGISTRY === null) {
    throw new Error(`No import format ships in this build (asked for "${id}").`);
  }
  return DEFAULT_IMPORTER_REGISTRY.getById(id);
}

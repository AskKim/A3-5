/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Builds the list of export formats, describes each plugin and loads or runs an external exporter by id.
 * PART 2 — FOR AI / DEVELOPERS: Exporter catalog and plugin runner split out of `registry.ts`; the barrel re-exports them.
 */

import {
  buildGenericExporterCatalog,
  createGenericExporterRegistry,
} from '@engine/primitives/genericRegistries';
import type {
  ExportedArtifactPayload,
  ExporterExecutionContext,
  ExternalExporterDescriptor,
} from '../exporterTypes';
import { BUILTIN_NON_NATIVE_EXPORTERS, PLANNED_EXTERNAL_SCHEMA_TARGETS } from './builtinExporters';
import type { ExporterPluginDescriptor } from './shared';

export function buildExporterCatalog(
  additionalExporters: readonly ExternalExporterDescriptor[] = []
): ExternalExporterDescriptor[] {
  return buildGenericExporterCatalog(
    BUILTIN_NON_NATIVE_EXPORTERS,
    additionalExporters,
    PLANNED_EXTERNAL_SCHEMA_TARGETS
  );
}

export const EXTERNAL_EXPORTERS: readonly ExternalExporterDescriptor[] = buildExporterCatalog();

const DEFAULT_EXPORTER_REGISTRY = createGenericExporterRegistry<
  ExporterExecutionContext,
  ExternalExporterDescriptor
>(EXTERNAL_EXPORTERS);

export function getExternalExporterById(
  id: string,
  catalog: readonly ExternalExporterDescriptor[] = EXTERNAL_EXPORTERS
): ExternalExporterDescriptor | undefined {
  if (catalog === EXTERNAL_EXPORTERS) {
    return DEFAULT_EXPORTER_REGISTRY.getById(id);
  }
  return createGenericExporterRegistry<ExporterExecutionContext, ExternalExporterDescriptor>(
    catalog
  ).getById(id);
}

const EXPORTER_MODULE_IDS: Readonly<Record<string, string>> = Object.freeze({
  'clean-csv': 'csv-exporter',
  'registry-worksheet-csv': 'csv-exporter',
  'kindling-records-csv': 'csv-exporter',
  'tasks-csv': 'csv-exporter',
  'handover-pack': 'csv-exporter',
  'single-animal-transfer-file': 'csv-exporter',
  'herdboss-transfer-bundle': 'herdboss',
  'evans-xml': 'evans',
  'formal-pedigree-htm': 'pedigree-print',
  'shareable-pedigree-card': 'pedigree-cards',
  'breeder-showcase-html': 'pedigree-cards',
  'binder-htm': 'binder-export',
  'pdf-report-dto-json': 'report-dto',
  'calendar-ics': 'ics-calendar',
});

export const EXPORTER_PLUGIN_DESCRIPTORS: readonly ExporterPluginDescriptor[] =
  BUILTIN_NON_NATIVE_EXPORTERS.map((entry) => ({
    id: entry.id,
    label: entry.name,
    extensions: [entry.formatExtension],
    moduleId: EXPORTER_MODULE_IDS[entry.id] ?? 'importExport',
    category: entry.category,
    load: async () => {
      const resolved = getExternalExporterById(entry.id);
      if (!resolved) {
        throw new Error(`Exporter plugin "${entry.id}" is unavailable. Pick another export format.`);
      }
      return resolved;
    },
  }));

export function getExporterPluginDescriptorById(
  id: string
): ExporterPluginDescriptor | undefined {
  return EXPORTER_PLUGIN_DESCRIPTORS.find((entry) => entry.id === id);
}

export async function loadExternalExporterById(
  id: string
): Promise<ExternalExporterDescriptor | undefined> {
  const descriptor = getExporterPluginDescriptorById(id);
  if (descriptor) {
    return descriptor.load();
  }
  return getExternalExporterById(id);
}

export async function runExternalExporterAsync(
  id: string,
  context: ExporterExecutionContext,
  catalog: readonly ExternalExporterDescriptor[] = EXTERNAL_EXPORTERS
): Promise<ExportedArtifactPayload> {
  if (catalog === EXTERNAL_EXPORTERS) {
    const loaded = await loadExternalExporterById(id);
    if (loaded?.exportPayload) {
      return loaded.exportPayload(context);
    }
  }
  return runExternalExporter(id, context, catalog);
}

export function runExternalExporter(
  id: string,
  context: ExporterExecutionContext,
  catalog: readonly ExternalExporterDescriptor[] = EXTERNAL_EXPORTERS
): ExportedArtifactPayload {
  if (catalog === EXTERNAL_EXPORTERS) {
    return DEFAULT_EXPORTER_REGISTRY.run(id, context);
  }
  return createGenericExporterRegistry<ExporterExecutionContext, ExternalExporterDescriptor>(
    catalog
  ).run(id, context);
}


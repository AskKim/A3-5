/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Public entry for the export-format registry: lists the available export formats and the helpers to load and run one.
 * PART 2 — FOR AI / DEVELOPERS: Barrel for `exporters/registry/builtinExporters` and `exporters/registry/catalog`; split out of the former single module.
 */

export { BUILTIN_NON_NATIVE_EXPORTERS, PLANNED_EXTERNAL_SCHEMA_TARGETS } from './registry/builtinExporters';
export {
  buildExporterCatalog,
  EXTERNAL_EXPORTERS,
  getExternalExporterById,
  EXPORTER_PLUGIN_DESCRIPTORS,
  getExporterPluginDescriptorById,
  loadExternalExporterById,
  runExternalExporterAsync,
  runExternalExporter,
} from './registry/catalog';
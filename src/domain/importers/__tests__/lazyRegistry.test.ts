/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import { describe, expect, it } from 'vitest';
import {
  IMPORTER_PLUGIN_DESCRIPTORS,
  getImporterPluginDescriptorById,
  getPlatformImporterById,
  loadPlatformImporterById,
} from '../registry';
import {
  EXPORTER_PLUGIN_DESCRIPTORS,
  getExporterPluginDescriptorById,
  getExternalExporterById,
  loadExternalExporterById,
  runExternalExporter,
  runExternalExporterAsync,
} from '../../exporters/registry';
import { buildFullPredefinedSampleSnapshot } from '../../sampleData';

describe('P3 lazy importer & exporter plugin descriptors', () => {
  it('exposes importer plugin descriptors with metadata and lazy loaders', async () => {
    expect(IMPORTER_PLUGIN_DESCRIPTORS.length).toBeGreaterThanOrEqual(3);

    const csvDescriptor = getImporterPluginDescriptorById('universal-pedigree');
    expect(csvDescriptor).toBeDefined();
    expect(csvDescriptor?.extensions).toContain('.csv');
    expect(csvDescriptor?.moduleId).toBe('csv-importer');

    const loadedCsv = await loadPlatformImporterById('universal-pedigree');
    expect(loadedCsv.id).toBe(getPlatformImporterById('universal-pedigree').id);

    const evansDescriptor = getImporterPluginDescriptorById('evans-xml');
    expect(evansDescriptor?.moduleId).toBe('evans');
    const loadedEvans = await loadPlatformImporterById('evans-xml');
    expect(loadedEvans.id).toBe('evans-xml');

    const herdbossDescriptor = getImporterPluginDescriptorById('herdboss');
    expect(herdbossDescriptor?.moduleId).toBe('herdboss');
    const loadedHerdboss = await loadPlatformImporterById('herdboss');
    expect(loadedHerdboss.id).toBe('herdboss');
  });

  it('exposes exporter plugin descriptors with real moduleIds and async execution', async () => {
    expect(EXPORTER_PLUGIN_DESCRIPTORS.length).toBeGreaterThanOrEqual(10);

    for (const desc of EXPORTER_PLUGIN_DESCRIPTORS) {
      expect(desc.moduleId).not.toBe('core');
    }

    expect(getExporterPluginDescriptorById('clean-csv')?.moduleId).toBe('csv-exporter');
    expect(getExporterPluginDescriptorById('binder-htm')?.moduleId).toBe('binder-export');
    expect(getExporterPluginDescriptorById('formal-pedigree-htm')?.moduleId).toBe('pedigree-print');
    expect(getExporterPluginDescriptorById('shareable-pedigree-card')?.moduleId).toBe('pedigree-cards');
    expect(getExporterPluginDescriptorById('pdf-report-dto-json')?.moduleId).toBe('report-dto');

    const evansDesc = getExporterPluginDescriptorById('evans-xml');
    expect(evansDesc?.moduleId).toBe('evans');
    expect(evansDesc?.extensions).toContain('.XML');

    const herdbossDesc = getExporterPluginDescriptorById('herdboss-transfer-bundle');
    expect(herdbossDesc?.moduleId).toBe('herdboss');

    const loadedCsv = await loadExternalExporterById('clean-csv');
    expect(loadedCsv?.id).toBe(getExternalExporterById('clean-csv')?.id);

    const snapshot = buildFullPredefinedSampleSnapshot();
    const syncRes = runExternalExporter('clean-csv', { snapshot });
    const asyncRes = await runExternalExporterAsync('clean-csv', { snapshot });
    expect(asyncRes.filename).toBe(syncRes.filename);
    expect(asyncRes.mimeType).toBe(syncRes.mimeType);
  });
});

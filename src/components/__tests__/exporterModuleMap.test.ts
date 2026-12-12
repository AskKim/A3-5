/**
 * Every registered non-native exporter must name the module that owns it.
 *
 * `ImportExportHubScreen` hides an exporter when its module is off, but it falls back to the generic
 * `importExport` module for a descriptor with no entry in `EXPORTER_MODULE_IDS`. A new exporter added
 * without a mapping therefore stayed visible with every format module off — which is how the Kindling
 * records sheet kept the whole Exporters tab alive. This test fails when that happens again.
 */
import { describe, expect, it } from 'vitest';
import { EXPORTER_MODULE_IDS } from '../ImportExportHubScreen';
import { BUILTIN_NON_NATIVE_EXPORTERS } from '../../domain/exporters/registry';

describe('exporter module map', () => {
  it('maps every registered non-native exporter to its owning module', () => {
    const unmapped = BUILTIN_NON_NATIVE_EXPORTERS.map((exporter) => exporter.id).filter(
      (id) => !(id in EXPORTER_MODULE_IDS)
    );
    expect(unmapped).toEqual([]);
  });
});

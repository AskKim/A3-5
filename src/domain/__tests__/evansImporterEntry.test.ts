/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Evans XML import entry tests (EVANS-READER-1 part 2, row 1). Every XML string here is invented
 * from the `ExportedData` shape; no real Evans export is in the repo.
 */
import { describe, expect, it } from 'vitest';
import { getPlatformImporterById, PLATFORM_IMPORTERS } from '../importers/registry';
import { makeEmptySnapshot } from './testFixtures';

const MALFORMED_XML = '<ExportedData><Animals><Record><CID>1</CID></Animals></ExportedData>';

function xmlInput(fileName: string, text: string) {
  return { fileName, bytes: new TextEncoder().encode(text) };
}

describe('Evans XML import entry', () => {
  it('is registered as an XML-only import format with a plain name', () => {
    const importer = getPlatformImporterById('evans-xml');
    expect(importer.id).toBe('evans-xml');
    expect(importer.acceptedExtensions).toEqual(['.xml']);
    expect(importer.name).toMatch(/Evans XML/i);
    expect(PLATFORM_IMPORTERS.some((entry) => entry.id === 'evans-xml')).toBe(true);
  });

  it('reports a broken XML file as a plain warning and writes nothing', () => {
    const importer = getPlatformImporterById('evans-xml');
    const preview = importer.parse(
      [xmlInput('broken.xml', MALFORMED_XML)],
      makeEmptySnapshot(),
      { fallbackSpeciesName: 'Rabbit' }
    );

    expect(preview.platformId).toBe('evans-xml');
    expect(preview.archiveNames).toEqual(['broken.xml']);
    expect(preview.animals).toEqual([]);
    expect(preview.warnings.join(' ')).toMatch(/not well-formed XML/i);
  });
});

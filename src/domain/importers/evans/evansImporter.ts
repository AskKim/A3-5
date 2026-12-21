/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The Import/Export entry for an Evans XML export file. Row 1 registers the
 * entry and shows the reader's problems in plain words; the animal review and the writer come next.
 * The whole Evans XML family sits behind the hidden `evans` module until a real Evans XML export
 * proves the import, so the keeper build shows this entry to nobody.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Evans XML platform importer descriptor (`src/domain/importers/evans/evansImporter.ts`).
 *
 * Registered in `src/domain/importers/registry.ts` and named in `IMPORTER_MODULE_FLAGS` in
 * `src/components/ImportExportHubScreen.tsx` behind the `evans` module, so the File type picker
 * offers it only while that module is on; `MODULE_BUILD_STUBS` stubs this file out of the keeper
 * build. The `.XPEDX` flat file is not read here.
 */
import type { WorkspaceSnapshot } from '../../models';
import type {
  ImporterRunOptions,
  PlatformImporter,
  PlatformImportPreview,
  RawArchiveInput,
} from '../importerTypes';
import { parseEvansXml } from './evansReader';

export const EVANS_XML_PLATFORM_ID = 'evans-xml';
export const EVANS_XML_PLATFORM_NAME = 'Evans XML export';

/** A preview with no animals: the row 1 shape until the animal review lands. */
function emptyEvansPreview(
  archiveNames: string[],
  warnings: string[]
): PlatformImportPreview {
  return {
    platformId: EVANS_XML_PLATFORM_ID,
    platformName: EVANS_XML_PLATFORM_NAME,
    archiveNames,
    diagnostics: [],
    stagedPhotos: [],
    stagedPhotosRawBytes: 0,
    missingPhotoZipRefsCount: 0,
    deferredMediaCount: 0,
    deferredMediaBytes: 0,
    deferredMediaSampleNames: [],
    deferredManifestRowCount: 0,
    animalsWithMultipleImagesCount: 0,
    warnings,
    speciesDetected: [],
    newSpeciesProfiles: [],
    animals: [],
    matchedExistingAnimalsCount: 0,
    conflicts: [],
    parentLinksResolved: 0,
    placeholderAncestorsCreated: 0,
    cages: [],
    breedings: [],
    tasks: [],
    careLogs: [],
    shows: [],
    schemaDiagnosticReport: `Importer: ${EVANS_XML_PLATFORM_NAME}\nFiles (${archiveNames.length}): ${archiveNames.join(', ')}`,
  };
}

function decodeXmlBytes(bytes: Uint8Array): string {
  return new TextDecoder('utf-8').decode(bytes);
}

/**
 * Reads the staged Evans XML files and returns a preview. Never throws on a bad file: the reader's
 * problems come back as plain warnings, and nothing is written here.
 */
export function buildEvansImportPreview(
  inputs: RawArchiveInput[],
  _existingSnapshot: WorkspaceSnapshot,
  _options: ImporterRunOptions
): PlatformImportPreview {
  const archiveNames = inputs.map((input) => input.fileName);
  const warnings: string[] = [];
  for (const input of inputs) {
    const result = parseEvansXml(decodeXmlBytes(input.bytes));
    for (const problem of result.problems) {
      warnings.push(`In "${input.fileName}": ${problem.message}`);
    }
  }
  if (warnings.length === 0) {
    warnings.push(
      'The Evans XML file was read. Check the animals again once the review is finished; no records were changed.'
    );
  }
  return emptyEvansPreview(archiveNames, warnings);
}

export const EvansXmlImporter: PlatformImporter = {
  id: EVANS_XML_PLATFORM_ID,
  name: EVANS_XML_PLATFORM_NAME,
  badge: 'XML export',
  supportsMultiZip: false,
  acceptedExtensions: ['.xml'],
  summary: 'Reads an Evans XML export (the ExportedData .XML file, not a .XPEDX file).',
  instructions:
    'Pick the .XML export file Evans wrote. Check what the app read, then confirm before anything changes.',
  parse: (inputs, existingSnapshot, options) =>
    buildEvansImportPreview(inputs, existingSnapshot, options),
};

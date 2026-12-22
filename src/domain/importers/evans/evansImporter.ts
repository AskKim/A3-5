/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The Import/Export entry for an Evans XML export file. The keeper adds the
 * file, checks the animals the app read, and nothing changes until the keeper confirms.
 * The whole Evans XML family sits behind the hidden `evans` module until a real Evans XML export
 * proves the import, so the keeper build shows this entry to nobody.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Evans XML platform importer descriptor (`src/domain/importers/evans/evansImporter.ts`).
 *
 * Registered in `src/domain/importers/registry.ts` and named in `IMPORTER_MODULE_FLAGS` in
 * `src/components/ImportExportHubScreen.tsx` behind the `evans` module, so the File type picker
 * offers it only while that module is on; `MODULE_BUILD_STUBS` stubs this file out of the keeper
 * build. The preview itself lives in `evansPreview.ts`. The `.XPEDX` flat file is not read here.
 */
import type { PlatformImporter } from '../importerTypes';
import {
  buildEvansImportPreview,
  EVANS_XML_PLATFORM_ID,
  EVANS_XML_PLATFORM_NAME,
} from './evansPreview';

export { EVANS_XML_PLATFORM_ID, EVANS_XML_PLATFORM_NAME };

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

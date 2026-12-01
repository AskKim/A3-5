/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-142, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one frozen-part entry: `loadImprovementsProse()` dynamic-imports the
 * generated `./index.ts` beside this file, so the ledger renders the same words without them
 * riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_142: ImprovementProse = {
  summary: 'Every caller now imports `@engine/binaryEncoding` and `@engine/codecs/archiveAndCsvUtils` directly: the four importer consumers (`herdBossImporter`, `pedigreeOcrParser`, `universalPedigreeImporter`, `csvColumnMapper`), `backupVault`, `backupArchive`, and the three test files. Both shim files are deleted, IMP-052\'s invariant on `backupVault.ts` now requires the engine path, and `EXTRACTION_INVENTORY.md` records the retirement instead of listing the shims as pending.',
  userIntent: '`src/domain/binaryEncoding.ts` and `src/domain/importers/archiveAndCsvUtils.ts` were eight-line re-export shims kept alive for six callers plus three tests. They advertised the engine path as optional, so new code could keep importing through the domain and quietly re-couple the domain layer to what was meant to be the extracted engine surface.',
  restorePlaybook: [
    'Import `@engine/binaryEncoding` and `@engine/codecs/archiveAndCsvUtils` directly; do not recreate a domain re-export.',
    'Before deleting a shim, codemod every caller (production and test) in one change; a partially migrated shim is worse than none.',
    'Update the inventory and any registry invariant that names the old path in the same change, or the ledger advertises a file that no longer exists.',
  ],
};

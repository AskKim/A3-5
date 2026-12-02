/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Retire the Domain Binary/Archive Compatibility Shims.
 * PART 2 — FOR AI / DEVELOPERS: IMP-142, retired verbatim from `registry-part-05.ts` into its own
 * module on 2026-12-02 (slice 2 of the file-size handoff). The object and its
 * `prose/imp-142.ts` are unchanged; `IMPROVEMENTS.md` must render identically, and
 * `npm run verify:improvements` is what proves the move was lossless.
 */
import type { ImprovementEntry } from '../types';

export const IMP_142: ImprovementEntry = {
  id: 'IMP-142',
  title: 'Retire the Domain Binary/Archive Compatibility Shims',
  category: 'stability-pwa',
  release: 'alpha-3',
  source: 'session',
  decidedOn: '2026-11-28',
  status: 'active',
  files: [
    'src/domain/binaryEncoding.ts',
    'src/domain/importers/archiveAndCsvUtils.ts',
    'src/domain/importers/herdBossImporter.ts',
    'src/domain/importers/pedigreeOcrParser.ts',
    'src/domain/importers/universalPedigreeImporter.ts',
    'src/domain/importers/csvColumnMapper.ts',
    'src/domain/backupVault.ts',
    'src/domain/backupArchive.ts',
    'EXTRACTION_INVENTORY.md',
    'IMPROVEMENTS.md',
    'MODULES.md',
    'src/domain/improvements/registry-part-04.ts',
    'src/domain/improvements/registry-part-05.ts',
  ],
  invariants: [
    {
      filePath: 'src/domain/backupVault.ts',
      requiredSubstrings: ["from '@engine/binaryEncoding'"],
      rationale:
        'The vault must import encoding helpers straight from the engine module; the domain re-export that used to sit in between is gone.',
    },
    {
      filePath: 'src/domain/importers/universalPedigreeImporter.ts',
      requiredSubstrings: ["from '@engine/codecs/archiveAndCsvUtils'"],
      rationale:
        'Importers read archive/CSV helpers from the engine codec module, which is what makes the domain layer droppable later.',
    },
    {
      filePath: 'EXTRACTION_INVENTORY.md',
      requiredSubstrings: ['retired in IMP-142'],
      rationale:
        'The inventory must not advertise deleted shims as available entry points.',
    },
  ],
};

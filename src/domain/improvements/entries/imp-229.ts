/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Delete the Pre-Rename Encrypted Envelope Reader.
 * PART 2 — FOR AI / DEVELOPERS: IMP-229, retired verbatim from `registry-part-05.ts` into its own
 * module on 2026-12-02 (slice 3 of the file-size handoff). The object and its
 * `prose/imp-229.ts` are unchanged; `IMPROVEMENTS.md` must render identically, and
 * `npm run verify:improvements` is what proves the move was lossless.
 */
import type { ImprovementEntry } from '../types';

export const IMP_229: ImprovementEntry = {
  id: 'IMP-229',
  title: 'Delete the Pre-Rename Encrypted Envelope Reader',
  category: 'workflow-polish',
  release: 'alpha-3',
  source: 'session',
  decidedOn: '2026-11-29',
  status: 'active',
  files: [
    'src/domain/encryptedExport.ts',
    'src/app/pedigreeAppWiring.ts',
    'src/domain/improvements/registry-part-05.ts',
    'IMPROVEMENTS.md',
  ],
  invariants: [
    {
      filePath: 'src/domain/encryptedExport.ts',
      requiredSubstrings: ["ENCRYPTED_ENVELOPE_FORMAT = 'pedigree-encrypted-v1'"],
      forbiddenSubstrings: ['LEGACY_ENCRYPTED_ENVELOPE_FORMAT'],
      rationale:
        'The envelope value is declared once and read once; keeping a second accepted tag here is how the deletion silently reacquires a compatibility path nobody needs.',
    },
    {
      filePath: 'src/app/pedigreeAppWiring.ts',
      requiredSubstrings: ['expectedFormat: ENCRYPTED_ENVELOPE_FORMAT'],
      forbiddenSubstrings: ['LEGACY_ENCRYPTED_ENVELOPE_FORMAT'],
      rationale:
        'The app-level ZIP extractor is the path a user actually hits when restoring an encrypted backup, so it must not carry a second tag the domain layer no longer defines.',
    },
  ],
};

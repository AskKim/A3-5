/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-229, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one frozen-part entry: `loadImprovementsProse()` dynamic-imports the
 * generated `./index.ts` beside this file, so the ledger renders the same words without them
 * riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_229: ImprovementProse = {
  summary: 'Removes `LEGACY_ENCRYPTED_ENVELOPE_FORMAT` and the retired envelope tag it held, along with every branch that accepted it. `src/domain/encryptedExport.ts` now validates, parses and unwraps the canonical `pedigree-encrypted-v1` tag only — one call per helper instead of a `??` chain — and `src/app/pedigreeAppWiring.ts` extracts ZIP envelopes against the canonical tag alone. Every other LEGACY_* identifier stays untouched: those name IndexedDB databases, folder-handle storage keys and ledger grandfathering lists that this app really did write on this user\'s devices. This one was different — a reader for a tag that no device can have written, which is untested compatibility surface rather than data continuity. If an encrypted export ever does ship and is later renamed, the rule is the one `formatTags.ts` already follows: write the new tag, keep reading the old one, and add a fixture that proves an old file still loads.',
  userIntent: 'IMP-224 kept the pre-rename envelope tag because an older encrypted backup might exist somewhere. The owner stated that nobody has ever been in possession of an encrypted file from this app, which removes that premise.',
  restorePlaybook: [
    'A legacy tag earns a reader only when some device could hold a file carrying it. This one could not: the owner confirmed no encrypted file from this app exists outside it, and the tag was never the value that shipped.',
    'The five `LEGACY_IDB_*` database constants were retired in IMP-257 once the copy path went and no install could hold the pre-rename name. What remains a legacy reader is `LEGACY_BACKUP_SINK_*` and the ledger lists: those describe storage this app wrote on real devices, and deleting them would strand a user\'s data.',
    'If encrypted exports later need a rename, follow `formatTags.ts`: writers emit the canonical tag, readers accept the pre-rename spelling, and a fixture proves an old file still restores.',
  ],
};

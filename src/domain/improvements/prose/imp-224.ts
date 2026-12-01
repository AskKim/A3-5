/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-224, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one frozen-part entry: `loadImprovementsProse()` dynamic-imports the
 * generated `./index.ts` beside this file, so the ledger renders the same words without them
 * riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_224: ImprovementProse = {
  summary: 'The deep dive found no browser or device tie anywhere in the LEGACY_ family. Every LEGACY_ identifier in `src/` is data continuity for files or storage keys this app already wrote: the pre-rename encrypted envelope tag, the five older IndexedDB database names (`LEGACY_IDB_DB_NAME`, `LEGACY_IDEAS_IDB_NAME`, `LEGACY_LOG_IDB_NAME`, `LEGACY_SYNC_IDB_NAME`, `LEGACY_ROLLING_IDB_NAME`; all five retired again in IMP-257), the two older folder-handle localStorage keys (`LEGACY_BACKUP_SINK_HANDLE_KEY`, `LEGACY_BACKUP_SINK_META_LS_KEY`), and the ledger grandfathering lists (`LEGACY_IMPROVEMENT_ENTRY_IDS`, `LEGACY_PROMPT_ENTRY_IDS`, `LEGACY_ENTRY_HEADING`). The older-device support the owner remembered is real but is not named LEGACY_*: it is the low-memory ZIP fallback advice text in `src/engine/primitives/deviceCapabilityProfile.ts`, the browser-target notes in the improvement rationales, and the module fallback in `index.html` — none of which touches these constants. Because the tie turned out to be data rather than browsers, no legacy reader was deleted; what actually went away is the duplicate pair in the app layer. `src/app/pedigreeAppWiring.ts` had re-declared both envelope literals as `PEDIGREE_ENCRYPTED_ENVELOPE_FORMAT` and `PEDIGREE_LEGACY_ENCRYPTED_ENVELOPE_FORMAT`, so the same two strings existed twice with two naming schemes and could drift independently. The app now imports `ENCRYPTED_ENVELOPE_FORMAT` and `LEGACY_ENCRYPTED_ENVELOPE_FORMAT` from `src/domain/encryptedExport.ts`, which is the single source of truth for the format value. In the same pass, the Evans printable is named `generateEvansPedigreeHtml` like every other document generator in `src/domain` — it was the only `Htm` in a family of `…Html` names — and the portable vault envelope tag moved from `core-portable-vault-v1` to `engine-portable-vault-v1`, dropping the reserved word `core` from a persisted identifier while the format is still unreleased. The Evans generator was written without a real fixture set, so its output correctness is not established by this entry; only its name and the format constants changed.',
  userIntent: 'The owner suspected the LEGACY_ entries were tied to legacy-browser or older-device support and asked for a deep dive before deciding. If they were not, the duplicate envelope constants were to collapse to one format that becomes the source of truth, and the Evans and portable-vault formats were to be brought current because neither has ever launched.',
  restorePlaybook: [
    'The envelope format is declared once, in `src/domain/encryptedExport.ts`. Never re-export a copy under an app prefix — the app shadowed the domain constant for exactly that reason and the legacy spelling then lived in two places.',
    'The pre-rename `LEGACY_ENCRYPTED_ENVELOPE_FORMAT` reader was deleted in IMP-229: no encrypted file from this app has ever existed outside it, so the tag had nothing to read. Add a reader only for a tag some device actually wrote.',
    'If legacy browser or device support ever needs a name, it is not this one: that work lives in the device capability advice and the module fallback, and none of the LEGACY_* constants describe a browser.',
    'The Evans printable was assembled without a real exported fixture, so treat its markup assertions as self-consistent rather than verified against a genuine external file. A real sample is still the missing proof.',
  ],
};

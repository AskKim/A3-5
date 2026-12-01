/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-216, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one frozen-part entry: `loadImprovementsProse()` dynamic-imports the
 * generated `./index.ts` beside this file, so the ledger renders the same words without them
 * riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_216: ImprovementProse = {
  summary: 'Replaces every human-readable occurrence of the old name (and its "Project" form) with The Free Pedigree Project across 70 tracked files: `index.html` title/social tags/JSON-LD/fallback copy, `src/App.tsx` update and home-screen prompts, `AboutModal`, the settings and help copy, `appConfig.interface.ts` default `appName`, print/export document titles, ICS calendar names, `public/404.html`, `metadata.json`, `package.json`, README/ARCHITECTURE/ROADMAP/CHANGELOG/CONTRIBUTING/MODULES/EXTRACTION_INVENTORY, the fastlane description and changelogs, the archived prompt snapshots and AI Studio exports, and the release workflow title template. Persisted identifiers were left alone in this pass — IndexedDB names, Web Locks and file format tags are data contracts — and IMP-218 moved them afterwards with a copy-on-first-open migration and legacy tag acceptance. Both boot-locked files changed, so `BOOT_ENTRY_LOCK_CHECKSUMS` was regenerated for `src/App.tsx` and `index.html`, and both ledgers were re-rendered from their registries.',
  userIntent: 'The project was renamed, so every place the old display name appeared — app UI, page title and social metadata, About dialog, settings, exports, docs and the Android store listing — had to read The Free Pedigree Project instead.',
  restorePlaybook: [
    'Run `npm run verify:naming` first: it is the mechanical form of the old grep and prints every `file:line` whose spelling is not a backticked history citation. For a manual sweep, `grep -rIn` over `src/` and `index.html` for each retired word still works; a hit means the rename regressed and the owning file needs the new name again.',
    'Keep every persisted identifier declared once and read from there — `IDB_DB_NAME`, `FORMAT_TAG_PREFIX` and `PEDIGREE_VAULT_FORMAT_TAG`. IMP-257 deleted the pre-rename constants those declarations used to be paired with, so a rename is now an edit to the declaration and its consumers in the same change.',
    'If `src/App.tsx` or `index.html` is edited again, regenerate its SHA-256 in `BOOT_ENTRY_LOCK_CHECKSUMS` in the same commit or the boot-lock test fails.',
  ],
};

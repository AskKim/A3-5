/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-178, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one frozen-part entry: `loadImprovementsProse()` dynamic-imports the
 * generated `./index.ts` beside this file, so the ledger renders the same words without them
 * riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_178: ImprovementProse = {
  summary: 'Adds `README.md` to `src/domain`, `src/app`, `src/components`, `src/hooks` and `src/native`: a catalog naming every module in each folder, the import direction `audit-layers.ts` enforces for that layer, and the verification commands that cover it. Widens `verify:readmes` so every immediate `src/` subdirectory is a layer that must ship a README, instead of only checking folders that happen to have one, and tightens the citation check to source-only basenames (`docs/`, `old/`, `import/` and `export/` no longer satisfy a stale path). The gate immediately caught seven modules the existing READMEs had stopped naming, which were documented rather than exempted.',
  userIntent: 'IMP-177 only checked folders that already shipped a README, so `src/domain`, `src/app`, `src/components`, `src/hooks` and `src/native` — the half of the tree a contributor actually edits — had no map at all, and a citation could be satisfied by a copy sitting in `docs/archive/`.',
  restorePlaybook: [
    'The layer list is derived from the directories in `src/`, so a new layer is covered the moment it exists — no list to update.',
    'Each catalog line mirrors the module\'s `PART 1 — FOR HUMANS` header, so `verify:dual-audience` and a reader see the same sentence.',
    'If a layer README fails as never naming a module, add the module to the catalog; never add the folder to an exemption.',
  ],
};

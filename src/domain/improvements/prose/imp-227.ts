/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-227, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one frozen-part entry: `loadImprovementsProse()` dynamic-imports the
 * generated `./index.ts` beside this file, so the ledger renders the same words without them
 * riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_227: ImprovementProse = {
  summary: 'First store slice, code-only, on the chosen vocabulary. The eighteen `--barn-*` design tokens are now `--workspace-*`: `--barn-border` alone had 2,040 `var()` references, and the whole set came to 5,667 references across 56 files in `src/` plus the declarations in `src/index.css`. They were literal everywhere, so no dynamic token construction had to be rewritten. The print markup moved with them: `#barn-print-stage` and its `#barn-print-stage-style` companion are `#workspace-print-stage` / `#workspace-print-stage-style` in `PrintPreviewModal.tsx` and in the scoped rules in `src/index.css`, and the generated document classes `.barn-title`, `.barn-logo` and `.barn-name` are `.workspace-title`, `.workspace-logo` and `.workspace-name` across the binder, batch print, breeder showcase, shareable card, show documents and the pedigree document builders. Two `<meta>` markers inside the exported HTML moved with their reader: `barn-preserve-accent-ink` is `workspace-preserve-accent-ink`, producer and the `PrintPreviewModal` query renamed together, while `barn-page-orientation` became `workspace-page-orientation` — it has no reader in `src/` at all, because the print path derives orientation from the `@page` rules, not from that tag. The task rows in the species dashboard switched internal DOM ids from `barn-task-<id>` to `pedigree-task-<id>`, matching the UID prefix IMP-222 froze, with the render test\'s lookups moved in the same change. `src/App.tsx` carries three of those tokens in its loading skeleton, so `BOOT_ENTRY_LOCK_CHECKSUMS` was regenerated for it in the same change (`src/main.tsx` and `index.html` are untouched). `src/storage/README.md` claimed a `BarnStorageAdapter` contract that has never existed: the interface in `storageAdapter.ts` is `StorageAdapter`, so the row now says that. Also removed the last barn wording from framework-layer markup, which the text-based layer scan never saw because it reads TypeScript, not CSS variable names. Deliberately unchanged: user-facing product labels ("Barn Bench", "Barn Settings", "My Barn", "Barn Health"), the persisted `barn_tasks` table, `barn_name` column, `barn_settings` / `barn_palette` rows and the `barnName` / `barnNameOnboarded` JSON fields, the `barn-store` slice comments, the `data-preserve-accent-ink` attribute (it carries no barn word) and every fixture string that models user data.',
  userIntent: 'With the framework sweep finished, the owner picked `workspace` as the neutral word for the application-state layer and asked to start the store rename with the slices that do not touch `useBarnStore.ts`, which another chat still owns.',
  restorePlaybook: [
    'The vocabulary is `workspace`. Layer code, tokens and CSS class names use it; product names ("Barn Bench", "Barn Settings", "My Barn") are labels, not identifiers, and keep their barn wording.',
    'Tokens and class names have no compatibility story because nothing outside the running document sees them: `--arm-*`, `--barn-*` and the print classes are rebuilt from source on every load. Persisted names are the opposite and are handled separately.',
    'A generated document\'s `<meta>` marker is only renamed when its reader moves too. `workspace-preserve-accent-ink` is queried by `PrintPreviewModal`; `workspace-page-orientation` has no reader, so deleting or renaming it is safe.',
    '`data-preserve-accent-ink` is a DOM attribute set at print time, not a persisted marker, and carries no content word. Do not fold it into the meta rename by pattern.',
    'Still barn-named on purpose and owned by `docs/plans/handoff-barn-store-rename.yaml`: `useBarnStore` and `src/hooks/barnStore/`, `BarnSettings` / `BarnDatabaseSnapshot` / `BarnTask` / `BarnStore*` / `BarnHealth*`, `barnName`, and the persisted `barn_tasks` / `barn_name` / `barn_settings` / `barn_palette` keys.',
  ],
};

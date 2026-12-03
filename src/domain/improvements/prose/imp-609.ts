/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-609, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one entry: `loadImprovementsProse()` dynamic-imports the generated
 * `./index.ts` beside this file, so the ledger renders exactly what this module holds without these
 * strings riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_609: ImprovementProse = {
  summary:
    'The external importer panel is a 44-line composition shell: its header, its source-platform and ' +
    'default-species combobox, its file-staging tray, its live preview summary, its spreadsheet ' +
    'column mapper, its review regions and its commit bar sit in named modules, and its state, ' +
    'parsers, probes and handlers stay in one bindings hook. ' +
    'Every render region moved verbatim into `src/components/external-importer/` ' +
    '(ExternalImporterHeader, PlatformSpeciesSelector, ArchiveStagingSection, ImportPreviewSection, ' +
    'ImportMappingSection, ImportReviewSection, ImportCommitSection) and the state, handlers and ' +
    'parsers moved into `useExternalImporterBindings`, whose typed bindings the panels take as ' +
    '`Pick<ExternalImporterBindings, …>` slices. ' +
    'A seeded-state dump over 5 states is byte-identical between a worktree pinned at the pre-split ' +
    'tip and the landed tree: 53,262 B of JSON, SHA-256 ' +
    '`e82da5428585a8ab47e16307d5d1d2d297d745cddd793a0eac2004a9c0ddda79`. ' +
    'The 2,243-line panel is 44 lines; the modules carry 123, 376, 281, 240, 441, 787, 210 and 727 lines.',
  userIntent:
    'ExternalImporterPanel was the largest remaining panel in the decomposition row at 2,243 lines and already had comment-delimited regions for the staging tray, the preview, the column mapper, the conflict resolver and the diagnostics inspector. Cutting on those seams gives it the same shell-and-sections shape as the console, hub, judge, settings, pedigree and breeding splits while every parser call and handler stays in one place.',
  restorePlaybook: [
    'The panels take a `Pick<ExternalImporterBindings, ...>` slice of the hook; adding a field means adding it to that slice, and the shell passes each field explicitly so the call site stays readable.',
    '`useExternalImporterBindings` owns the props interface (in `externalImporterTypes.ts`), every hook, parser call, lock and handler; a panel never declares state, so a new behaviour is one binding in the hook and one slice entry on the panel that shows it.',
    'A panel that reads `preview.*` guards with `if (!preview) return null;` because the preview block is only mounted under `{preview && (…)`; the staging panel deliberately has no guard, since its file inputs must render before any archive is staged.',
    'The equivalence harness is a temporary test built from `externalImporterPanel.deep.render.test.tsx` fixtures (`SNAPSHOT`, `buildPreview`, `incomingAnimal`), driving the default mount, the open species list, a staged CSV preview, the diagnostics inspector and the lifecycle review; seed `crypto.randomUUID` from a counter, freeze the clock and `cmp` the dump between a worktree at f7893235 and the new tree.',
  ],
};

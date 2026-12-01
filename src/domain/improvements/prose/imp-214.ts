/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-214, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one frozen-part entry: `loadImprovementsProse()` dynamic-imports the
 * generated `./index.ts` beside this file, so the ledger renders the same words without them
 * riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_214: ImprovementProse = {
  summary: 'Adds externalImporterPanel.deep.render.test.tsx (23 renders) around a stubbed off-thread parser and a swapped image-optimiser port. Covered: the count, per-file and combined-byte staging caps plus the duplicate-name replacement, the unreadable-file error and the background parse banner; the species combobox arrow/Enter selection, typed custom species, Escape and outside-press close; the starter-template failure and the switch to the spreadsheet importer; the spreadsheet mapping region’s matched/unmapped counts, samples, remap, explicit ignore and reset; unresolved sire placeholders and their toggle; the deferred-media breadcrumb toggle; the active/archived lifecycle list and the archive override that reaches the merge; new-species gestation/wean/term edits and the clamp at one day; conflict bulk rules, per-animal collapse and per-field choice reaching the commit; the duplicate-tattoo integrity notice; photo optimisation into the merge, the toggle-off path and a failed batch; a failed merge keeping the staged files; the QA report copy plus its clipboard fallback textarea; clearing an OCR scan; and the tier-1 memory caution switching to the compact preset. ExternalImporterPanel goes 43.4% to 86.6% statements (branches 78.4%, functions 82.3%, lines 88.3%); components rise to 53.0/46.2/43.2/54.4, so component floors move to 52/45/42/53. Totals 68.37/58.68/57.95/70.04 sit above the global floors. Not walked: the Home/End combobox shortcuts, the blur-close path, the workload over-limit guidance for a larger tier and the copied-report timer reset. Registering the entry pushed the improvement-registry chunk and the precache past their measured ceilings, so `verify:chunks --write-budget` re-measured both in the same commit.',
  userIntent: 'The external importer is the only door through which another app’s records enter the barn, and the review queue is where a breeder decides what to overwrite, archive or attach. Only the mount, the starter template and the happy-path merge were tested: a staging cap that stopped working, a column remap that silently dropped a field, a conflict bulk rule that applied to the wrong animal or a photo batch that merged unoptimised images would all have shipped unnoticed.',
  restorePlaybook: [
    'Stage files with fireEvent.change on the hidden input; the panel clears the input value itself, so a second change with the same name exercises the duplicate-replacement branch.',
    'For the byte caps, define a File’s size property instead of allocating megabytes; the guard runs before any read, so the fake size is enough.',
    'Remember the species filter matches substrings — getByLabelText(/Male Term/) also matches the Female Term input, so pass the exact label string.',
    'The photo path needs setImageOptimizerPort with a typed fake returning BatchImportPhotoResult; reset it in afterEach because the port is module-level.',
    'Both the importer and the image-compression notice render role="alert", so assert on the message text when a photo batch has proven the notice rendered.',
  ],
};

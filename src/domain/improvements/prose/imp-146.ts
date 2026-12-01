/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-146, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one frozen-part entry: `loadImprovementsProse()` dynamic-imports the
 * generated `./index.ts` beside this file, so the ledger renders the same words without them
 * riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_146: ImprovementProse = {
  summary: 'Adds eight focused test files and ratchets the gate to statements 57, branches 47, functions 43, lines 58 with per-area floors for domain, components, storage, hooks and engine. Coverage moved from 52.75/43.09/38.86/54.17 to 58.03/48.59/44.02/59.38: table-driven normalizer tests for every `models.ts` coercion (including fallbacks and clamps), a messy-backup parse test that drives the JSON sanitizer defaults and both CRM reports, jsdom mounts for the herd, species hub, economics, breeding, pedigree, CRM and print-preview screens against the full sample barn, store mutation tests through the injected memory adapter, and LAN transport capability/controller tests. Each ratchet batch landed with the tests that earned it instead of after the fact.',
  userIntent: 'Only the model layer and a handful of render surfaces were tested while 76 files carried zero executable coverage, so the app\'s largest screens, the JSON sanitizer defaults and the store mutations could regress without a single failing test. The floors also allowed one area\'s gains to pay for another\'s gaps.',
  restorePlaybook: [
    'Measure with the json-summary reporter, rank files by missing statements, and spend the next batch on the area floor that is furthest below its measurement.',
    'For pure domain code, test the fallback and clamp arms the happy path never reaches; that is where the branch coverage sits.',
    'Mount large screens with real fixture data and at least one interaction, not a bare heading assertion, or statements rise while branches stay flat.',
    'Exercise store mutations through the injected memory adapter instead of extracting the hook; the adapter is the existing seam.',
  ],
};

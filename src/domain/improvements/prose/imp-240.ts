/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-240, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one frozen-part entry: `loadImprovementsProse()` dynamic-imports the
 * generated `./index.ts` beside this file, so the ledger renders the same words without them
 * riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_240: ImprovementProse = {
  summary: 'Adds speciesEditorModal.deep.render.test.tsx (14 renders) exercising the real form. Covered: the blank-name rejection and a full custom create whose payload was asserted (slug id, trimmed name, fallback sex/offspring vocabulary, gestation/wean/rebreed clamps, empty maturity, comma-split breeds, prefix, weight unit, default three milestones); the duplicate-name refusal; preset prefill with the colliding-name suffix and its saved payload; the blank-mode reset; adding a milestone rule with timing, category and priority and removing it, plus the empty-label no-op; an edit round-trip that keeps the id, memo and createdAt while changing the name and rebreed offset; the Rabbit name lock; a refused save that keeps the modal open; breed-override validation (blank breed, no day offsets), add with gestation/wean/maturity, edit-and-resave that drops cleared fields, removal, and milestone day offsets with the draft-clear path; the empty-species removal gate with the backup warning, its cancel and the confirmed delete; the two blocked-removal explanations; and all three close paths (X, Cancel, Escape). SpeciesEditorModal goes 23.9% to 98.2% statements (branches 87.8%, functions 98.5%, lines 99.5%); components rise to 59.70/51.59/49.81/61.36, so component floors move to 58/50/48/60. Totals 70.74/60.73/61.02/72.48 sit above the global floors. Not walked: the fifteen-rule milestone cap, the unmatched-label fallback while loading a breed override, and the close guard that waits for an in-flight save.',
  userIntent: 'This modal is the only place a breeder can change a species gestation and weaning offsets, rename the birth/sex/offspring vocabulary, edit the master task milestone rules and add per-breed overrides. Only a mount-level smoke existed, so a blank custom species that saved the wrong clamps, a preset that overwrote an existing species name, a duplicate schedule that slipped past the check, or a breed override that silently lost its milestone offsets would all have shipped unnoticed.',
  restorePlaybook: [
    'The modal’s onSave is awaited behind useAsyncSubmitLock, so assert with vi.waitFor after submit; a synchronous expectation sees zero calls even though the component is working.',
    'Drive the form with fireEvent.submit on the dialog form to bypass jsdom constraint validation when testing the blank-name rejection; the real submit button stays disabled only while saving.',
    'Maturity inputs appear twice (species default and breed override), so match the full label text rather than a /Maturity Cutoff/ prefix.',
    'A milestone label appears in the rule list, in the override offset grid and in the saved summary; use getAllByText when asserting it rendered.',
    'The confirm-removal panel and the footer both carry a Cancel button, so choose the first match when dismissing the backup warning.',
    'Even a refused save (false) leaves the dialog open; assert the dialog rather than the submit label, which reads Saving… during the post-settle cooldown.',
  ],
};

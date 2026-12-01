/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-189, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one frozen-part entry: `loadImprovementsProse()` dynamic-imports the
 * generated `./index.ts` beside this file, so the ledger renders the same words without them
 * riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_189: ImprovementProse = {
  summary: 'Every place that said legal names now also names real postal addresses, including real city/state/region/postal-code references, and says so for the owner and for any contributor: `core-hygiene.md` Track B (item 0 adds that addresses are never exempt, item 2 treats a real place name as a finding even with no street line, item 3 covers a contributor\'s name, remediation forbids swapping one real address for another); the preflight steps stopped restating any of it in the same change (IMP-190), so this list is the only copy. Clearly synthetic placeholders (`123 Sample St, Anytown, ST 00000`, `Sample City`, `555-0100`) are named as the expected form, so fixtures and docs have somewhere safe to point.',
  userIntent: 'Every check that guarded identity said only "personal legal names", so a street line, PO box, hometown, county or postal code — the owner\'s or a contributor\'s — could be committed without any check calling it PII, even though a real city/state pair identifies a person as plainly as a name does.',
  restorePlaybook: [
    'A real city/state pair is a finding with no street address beside it — do not reintroduce the assumption that an address needs a street number to identify someone.',
    'The synthetic forms are the escape hatch: `123 Sample St, Anytown, ST 00000`, `Sample City`, `555-0100`. Replacing a real address with a different real one is not a fix.',
    'Never widen the declared-identity exemption to cover an address: attribution is the author name and its noreply email, nothing else.',
    'The preamble exists twice (`pf-launcher-uni.md` and its clean template) because `preflight:lint` compares them; edit both or the reset path silently reverts the rule.',
  ],
};

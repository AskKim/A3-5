/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-148, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one frozen-part entry: `loadImprovementsProse()` dynamic-imports the
 * generated `./index.ts` beside this file, so the ledger renders the same words without them
 * riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_148: ImprovementProse = {
  summary: 'Adds feed-inventory and judge-notebook mounts to the screen suite, a direct animal-editor render suite (existing animal save draft, cancel without saving, new animal creation) and four malformed-export cases for the HerdBoss importer (quoted commas with CRLF and BOM, duplicate ids kept unique, pedigree stubs synthesized for unmatched sire/dam names, header-only file). Together they moved coverage to 59.05/49.13/44.64/60.45, so the floors rise to 58/48/43/59 and the component floor to 24/17/14/24 and hooks to 45/33/44/46. Numeric floors are pinned by this entry only, so future raises do not rewrite older registry entries.',
  userIntent: 'The remaining zero-coverage workspace screens (feed inventory, judge notebook) and the partially covered animal editor and HerdBoss importer were the largest cheap gaps left after IMP-146, and the global floors still sat a full point below the measured values.',
  restorePlaybook: [
    'When a screen renders tab-gated sections, assert the heading and the interactive controls rather than text that only appears on a non-default tab.',
    'For an importer, test the malformed export arms: quoted commas, BOM/CRLF, duplicate ids and unmatched pedigree names are where the branches live.',
    'Keep numeric coverage floors pinned in the newest ratchet entry only; older entries should guard the shape of the ratchet, not its historical values.',
  ],
};

/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-262, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one frozen-part entry: `loadImprovementsProse()` dynamic-imports the
 * generated `./index.ts` beside this file, so the ledger renders the same words without them
 * riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_262: ImprovementProse = {
  summary: 'Adds `LEDGER_PROSE_LIMITS` and `clipLedgerProse` to `ledgerContract.ts`: the motivation fields (`Why:` / `User Goal:`, 240 chars), the legacy `Summary:` (320) and every invariant rationale (180) are clipped at a sentence boundary, while checks and recovery steps are emitted whole — paths, required identifiers and numbered playbook steps are never cut. The registries and both recovery JSON exports keep the full text, and the generated header now says so. `IMPROVEMENTS.md` drops 619,456 → 560,629 bytes (−58,827, −9.5%) and `PROMPT_CHANGES.md` 24,005 → 21,753 (−2,252, −9.4%); a measured 400-character cap on playbook steps would have saved nothing, so they are unchanged.',
  userIntent: '`IMPROVEMENTS.md` reached 605 KiB of rendered prose for 238 entries and `PROMPT_CHANGES.md` 24 KiB for 21, most of it multi-sentence motivation and rationale repeated on every entry, which makes the log unreadable on the device it is read on and keeps the lazily-loaded registry chunk against its budget.',
  restorePlaybook: [
    'Clip only motivation prose: the invariant checks and the numbered playbook steps are the recovery value of the ledger, and the header line states where the whole text still lives.',
    'Re-measure rather than guess before changing a limit: a 400-character playbook cap was simulated and saved nothing, because the steps were already under it.',
  ],
};

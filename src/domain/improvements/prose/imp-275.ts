/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-275, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one frozen-part entry: `loadImprovementsProse()` dynamic-imports the
 * generated `./index.ts` beside this file, so the ledger renders the same words without them
 * riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_275: ImprovementProse = {
  summary: 'Gives each `registry-part-0N` module its own lazily loaded chunk (`improvement-registry-part-01` … `-05`) while the facade, its types and `ledgerContract` stay together in the small `improvement-registry` chunk that imports them. Every part imports only the erased `ImprovementEntry` type, so the split introduces no runtime cycle; the earlier failure came from splitting the facade itself, which still stays whole. All chunk names keep the `improvement-registry` prefix the budget data-chunk list and the PWA ignore pattern already match, so the code budgets and the precache set are unchanged. Verified against the built module graph in a browser: importing the facade chunk initializes all five parts into one array of unique entries running from IMP-001 to the newest recorded entry.',
  userIntent: 'The data-chunk split stopped ledger prose from moving the code budgets, but the whole ledger still arrived in one chunk when diagnostics opened. The parts should load as their own chunks so no single file carries every entry and the data allowance is spread over files that can grow independently.',
  restorePlaybook: [
    'A sixth part needs a matching chunk rule with the same priority and the `improvement-registry-part-06` name, so the data-chunk prefix and precache ignore still cover it.',
    'Never move the facade or `ledgerContract` into a part chunk: that was the split that failed chunk init before.',
  ],
};

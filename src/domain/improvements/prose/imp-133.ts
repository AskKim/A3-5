/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-133, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one frozen-part entry: `loadImprovementsProse()` dynamic-imports the
 * generated `./index.ts` beside this file, so the ledger renders the same words without them
 * riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_133: ImprovementProse = {
  summary: 'Pins the pre-contract IDs (`LEGACY_PROMPT_ENTRY_IDS` PRM-001–PRM-008, `LEGACY_IMPROVEMENT_ENTRY_IDS` IMP-001–IMP-121) so every entry outside them must carry the ledger fields: `findLedgerOptInViolations` / `findLedgerPinViolations` in `src/domain/promptRegistry.ts` and `findImprovementLedgerOptInViolations` / `findImprovementLedgerPinViolations` in `src/domain/improvementRegistry.ts`, the pin checks running in both directions so an exemption cannot outlive its entry. Adds `npm run verify:prompts` to the `ci`, `deploy-pages`, `release` and `build-android-apk` workflows that already ran `verify:improvements`.',
  userIntent: 'Both ledger gates only rejected half-opted-in entries, so a brand-new prompt revision or improvement could still be logged in the old `### IMP-` / `### PRM-` shape simply by omitting every ledger field — and `verify:prompts` ran nowhere in CI, so prompt drift only failed on the author\'s machine.',
  restorePlaybook: [
    'Log a new improvement with `decidedOn` (plus `status`/`rejected` where they apply) and a new prompt revision with all three of `decidedOn`, `version`, `commitShaOrTag`.',
    'When an old entry opts into the contract, delete its ID from `LEGACY_*_ENTRY_IDS` — the pin gate fails until the list is pruned.',
    'Keep `npm run verify:prompts` in `ci.yml` beside `verify:improvements`, and run `npm run regen:ledgers` after touching a registry.',
  ],
};

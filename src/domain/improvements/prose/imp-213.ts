/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-213, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one frozen-part entry: `loadImprovementsProse()` dynamic-imports the
 * generated `./index.ts` beside this file, so the ledger renders the same words without them
 * riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_213: ImprovementProse = {
  summary: '`docs/decisions/0002-platform-depth-gates.md` is the one-page record: a table naming each concern, the gate that enforces it, and the exact regression that fails it (a new chunk cycle, a ceiling raised past its measurement, a boot chunk appearing without the allowlist, a dropped coverage floor, a deleted or hollowed bridge spec, an invariant that no longer matches, and the behaviour each suite actually pins), plus the two rules that keep the ratchets honest — `--write-budget` in the same commit as the change, and the numeric pins living in the newest entry that moved them rather than in every historical one. Indexed from `docs/README.md` so it is reachable from the documentation map. `MODULES.md` was regenerated from the tree (62 core/non-content, 236 content-specific, 298 total) and `EXTRACTION_INVENTORY.md` was re-checked file by file: every `src/engine` and `src/domain` source file is still listed, and its heading under-counted the domain side by one (88 stated, 89 present), now corrected to 120 non-test files.',
  userIntent: 'The handoff added a gate per concern — bundle ceilings, coverage floors, the Android bridge spec check, and a registry invariant for every new suite — but the only place that said which gate fails on what was the handoff itself, which is deleted when it closes. The next person to touch a ceiling or a suite had to read five scripts to find out what would go red.',
  restorePlaybook: [
    'When a gate is added, renamed or retired, edit the table in the same commit: a stale row is worse than no row, because it promises enforcement that no longer exists.',
    '`MODULES.md` is generated — run `npx tsx scripts/list-modules.ts --write`; `npm run verify:modules` fails on a hand edit.',
    '`EXTRACTION_INVENTORY.md` is hand-kept: after adding a source file, list it in its section and update the heading count, or the classification stops being 100%.',
    'The numbers themselves live in `scripts/chunk-budget.json`, `vitest.config.ts` and the registry entries; this page explains what they mean, so do not duplicate the values.',
  ],
};

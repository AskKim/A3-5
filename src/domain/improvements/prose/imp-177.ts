/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-177, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one frozen-part entry: `loadImprovementsProse()` dynamic-imports the
 * generated `./index.ts` beside this file, so the ledger renders the same words without them
 * riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_177: ImprovementProse = {
  summary: 'Adds `src/utils/README.md`, documenting all 11 utilities, the one import rule the layer audit enforces (`utils: [\'engine\']` — no domain, app, storage, hooks or components, no Node built-ins) and what the layer really is: the browser swap boundary a native build replaces wholesale (`webFileActions.ts`, `webPdfActions.ts`). Adds `npm run verify:readmes` (`scripts/verify-readmes.ts`), which walks each `src/` folder that ships a README and fails when a module in that folder is never named by it, or when it names a `.ts`/`.tsx` file that exists in no folder; it expands `part-01.ts … part-05.ts` elisions and ignores `*.test.ts(x)` citations. Wires the gate into `npm run verify` and `ci.yml`, and corrects the stale reminders header: the feature decides what is due and when, while delivery belongs to a channel outside the barrel (the split IMP-170 records).',
  userIntent: 'The layer READMEs are the map a reuser reads before extracting anything, and nothing kept them honest: `src/utils` had no README at all, a README could silently omit a module or cite a file that had been moved, and the reminders barrel sent readers to a `src/storage/reminderScheduler.ts` and a `src/app/ports/reminders.tsx` that did not exist on this branch yet.',
  restorePlaybook: [
    'Numbered elisions need the same prefix on both sides (`part-01.ts` … `part-05.ts`); a mismatched prefix is not expanded, and the modules it hid then fail as `never named`.',
    'Citations of `*.test.ts(x)` are exempt by design: folder READMEs point at tests that live in another layer (the features and registry READMEs both do).',
    'The gate only checks folders that already ship a README; requiring a README for every layer is the wider follow-up recorded as IMP-178.',
    'If a README fails as never naming a module, add the module name to the README — never exempt the file in the gate.',
  ],
};

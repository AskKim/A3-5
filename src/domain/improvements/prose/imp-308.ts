/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-308, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one frozen-part entry: `loadImprovementsProse()` dynamic-imports the
 * generated `./index.ts` beside this file, so the ledger renders the same words without them
 * riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_308: ImprovementProse = {
  summary: '`spaghetti-audit` and `memory-audit` are `REUSABLE` Phase A steps with prompt files, mate readmes and manifest entries, rendered into the launcher and wiring table by the generator. Both are read-only by contract: the only writes are `prompts/preflight/uni/reports/<name>.md` (capped at 60 lines) and one appended `_triage.md` line, both committed in the step\'s own commit so the launcher\'s clean-tree rollback never sees an untracked report. Scope, exclusions (`import/`, `old/`, `docs/archive/`) and the known-intentional pattern lists — crash-logger one-shot handlers, storage-protection connectivity pair, popup-template listeners, capped ideas store, tesseract worker, full-snapshot hydration, Kotlin `removeCallbacks` — are written into the prompts, so a re-run reports new drift instead of re-litigating settled decisions. The Prompts Directory treats `reports/` as output rather than prompts, and the launcher readme no longer copies module counts by hand.',
  userIntent: 'The structural and low-RAM audits existed only as prompt text pasted into a chat, so every run invented its own scope, output path and wording — and a read-only audit is exactly the kind of step that must not start from scratch each time.',
  restorePlaybook: [
    'Keep both steps read-only. A finding is reported and returned; fixing it is a separate request with its own diff and gates.',
    'Commit the two report files with the step. The launcher halts a run whose tree starts dirty, so an untracked report blocks every later step.',
    'Never copy module or step counts into `pf-launcher-uni-readme.md` by hand: `gen-preflight.mjs` renders them, and a hand-copied number goes stale the next time a step is added.',
  ],
};

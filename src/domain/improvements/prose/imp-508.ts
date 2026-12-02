/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-498, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one entry: `loadImprovementsProse()` dynamic-imports the generated
 * `./index.ts` beside this file, so the ledger renders exactly what this module holds without these
 * strings riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_508: ImprovementProse = {
  summary:
    '`SILENT_CATCH_REASONS.md` §4 has required a one-line reason comment on every catch that swallows an error, but nothing enforced it, so the population only grew: the audit measured 472 silent catches, 231 of them with no written reason, spread across 75 files. The new `verify:silent-catches` gate scans the tracked non-test tree, masks strings and comments, brace-matches each catch body (binding-less included), and classifies it as reporting when the body calls a reporter (report*/logDiagnostic*/recordDiagnostic*/onError/console/notify/postMessage/emitAsyncErrorToast) or rethrows. A silent body passes only with an interior comment; otherwise the gate names `file:line` and the remedy. A per-file baseline records the existing 231 so nothing is hidden, and the gate fails when any file exceeds it or a new file appears with one — the baseline may only shrink, and `--write-baseline` prints what it recorded.',
  userIntent:
    'A rule in a document is a suggestion. The audit had to measure the tree by hand to learn that nearly half the silent catches had no reason written down, which means the next reader has to do the same work to judge whether a swallowed error was deliberate. The baseline makes the debt visible and makes every new catch a decision instead of a habit.',
  restorePlaybook: [
    'Never raise a baseline to land a feature: add the reason comment or report the error. `--write-baseline` is for recording a shrink, or a measured one-off approved in the commit that causes it.',
    'The classifier must stay conservative about what counts as reporting — a name that merely contains "log" in user text is not a reporter — but it must never count a catch that only assigns a variable.',
    'Keep the gate in the `verify:gates` chain and CI together; `verify:sweep-parity` fails if only one lists it.',
    'Comment reasons belong inside the catch body. A comment above the `catch` keyword is not the body and does not satisfy the rule.',
  ],
};

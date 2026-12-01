/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-409, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one entry: `loadImprovementsProse()` dynamic-imports the generated
 * `./index.ts` beside this file, so the ledger renders exactly what this module holds without these
 * strings riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_409: ImprovementProse = {
  summary:
    'Also keeps a root `README.md` out of the prompt catalog — a readme is documentation, not a runnable prompt — after one landed beside the prompts and made the catalog test count 38. Adds `regression-check` to the preflight manifest: one `REUSABLE` Phase A step (`ai-studio | freebuff`) that asks whether behaviour changed, since every existing reusable audit asks only whether the code is well-shaped. It reports into `prompts/preflight/uni/reports/regression-audit.md` with a `BEHAVIOUR:` row (families verified, fixtures hashed) and an `UPGRADE:` row (schema before -> after), appends one `REGRESSION:` line to `_triage.md` carrying crit and high counts, and edits no source. Three tracks: **A** — expectation integrity over the diff (a changed or deleted test, a regenerated snapshot, a loosened assertion or a new type escape in a test is HIGH when the production hunk that justifies it is absent); **B** — one independent input->expected pair per domain family (genetics, pedigree lineage, dates/schedules, schema refusal, archived-row mapping, seeded data), where a value regenerated from the current build or a snapshot the run just wrote is `UNVERIFIED: derived`; **C** — upgrade from the last shipped version (schema facts read statically, a `schemaVersion` bump without its migration and migration test is CRIT, refusal in both directions must still refuse, and the rehearsal is `deferred_gates` for `backup-check` when no shell or previous build exists). Single-copy boundaries are named rather than restated: PII to `core-hygiene`, secrets/egress/advisories to `security-check`, allocation shape to `memory-audit`, licences to `audit.md`, version strings to `ver-update`/`verify:versions`, within-build round trips to `backup-check`. The prompts catalogue pins move with it (list entry plus 37/27/34), and `preflight:gen --write` renders the launcher line, the wiring table and the pristine template from the manifest. The two new prompt files are content, not runtime code, so `scripts/chunk-budget.json` is re-measured with `--write-budget` in the same commit: the growth is recorded against a number rather than left to drift.',
  userIntent:
    'The owner asked which general topic the preflight collection was missing. The evaluation found the collection thorough on structure, hygiene, security and publishing, and empty on behaviour: nothing verified that the app still computes the right coefficient or that an existing local database survives an upgrade, and `backup-check` round-trips a backup within one build rather than upgrading one. The owner said to proceed as judged best, with an explicit warning not to turn the launcher into spaghetti — so the gap landed as one reusable step with one report, three tracks and every rule it does not own pointed at its existing owner, instead of a family of overlapping audits.',
  restorePlaybook: [
    'Re-run `npm run preflight:lint` and `node prompts/preflight/uni/scripts/gen-preflight.mjs --check` after any edit: the launcher line, wiring table and pristine template are renders, and a hand edit is overwritten by the next `--write`.',
    'Keep the step read-only. It reports into `reports/regression-audit.md` and `_triage.md` only; a fix needs its own request, diff and gate run, exactly like `spaghetti-audit` and `memory-audit`.',
    'Keep the ownership boundary: if a rule starts being restated here (secrets, PII, licences, heap shape, version alignment), point at the owning step instead — two copies of a rule is the drift this ledger exists to prevent.',
    'If `origin/main` moves, regenerate the prompts catalogue pins from the merged tree (`npm test -- promptsCatalog`) rather than trusting the numbers in this entry.',
  ],
};

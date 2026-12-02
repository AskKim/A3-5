/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The preflight collection now fails when a track, a report or a triage
 * family stops being owned, instead of passing because the filenames still match.
 * PART 2 — FOR AI / DEVELOPERS: IMP-442, allocated from `claims/IMP-442.json` (claimToken below).
 *
 * The three missing steps are added (`release-recovery`, `platform-check`, `data-lifecycle`), the
 * perf re-check and the a11y baseline/re-check are folded into `ci-guide` and `a11y-check`, and
 * `security-check` takes the dependency-maintenance duty. `scripts/preflight-lint.mjs` reads the
 * manifest's root `coverage` block: a completed step with no report, a report with no completed
 * step, an orphan or stale triage family, and a gate no prompt can reach now fail the lint.
 */
import type { ImprovementEntry } from '../types';

export const IMP_442: ImprovementEntry = {
  id: 'IMP-442',
  claimToken: 'd2205905-c5b8-4074-9fae-b2eed0c88950',
  title: 'Preflight Coverage Fails When A Track, Report Or Gate Loses Its Owner',
  category: 'ci-tooling',
  release: 'alpha-3',
  source: 'session',
  decidedOn: '2026-12-02',
  status: 'active',
  files: [
    'prompts/preflight/uni/manifest/preflight.manifest.json',
    'prompts/preflight/uni/manifest/manifest.schema.json',
    'prompts/preflight/uni/scripts/preflight-lint.mjs',
    'prompts/preflight/uni/run/release-recovery.md',
    'prompts/preflight/uni/run/platform-check.md',
    'prompts/preflight/uni/run/data-lifecycle.md',
    'prompts/preflight/uni/run/read/release-recovery-readme.md',
    'prompts/preflight/uni/run/read/platform-check-readme.md',
    'prompts/preflight/uni/run/read/data-lifecycle-readme.md',
    'prompts/preflight/uni/reports/a11y-baseline.md',
    'prompts/preflight/uni/reports/a11y-check.md',
    'prompts/preflight/uni/reports/ci-health.md',
    'prompts/preflight/uni/reports/_triage.md',
    'src/domain/promptRegistry.ts',
    'src/domain/improvements/entries/imp-441.ts',
    'src/domain/improvements/prose/imp-441.ts',
    'src/domain/improvements/rationales.ts',
    'src/domain/improvements/claims/IMP-442.json',
    'PROMPT_CHANGES.md',
    'IMPROVEMENTS.md',
  ],
  invariants: [
    {
      filePath: 'prompts/preflight/uni/manifest/preflight.manifest.json',
      requiredSubstrings: [
        '"coverage": {',
        '"a11y-setup": ["reports/a11y-baseline.md"]',
        '"release-recovery"',
      ],
      rationale:
        'The coverage block is the register the new lint rules read. Without it the report and triage checks do not fail, they skip, which is the drift this fix exists to stop; the report pointer is what ties a completed step to a durable artifact, and `release-recovery` is the step that carries the one-way clock.',
    },
    {
      filePath: 'prompts/preflight/uni/scripts/preflight-lint.mjs',
      requiredSubstrings: [
        'coverage.reports',
        'coverage.triage',
        'coverage.excludedGates',
        'coverage.staleDays',
        'PREFLIGHT_LINT_FAILED',
      ],
      rationale:
        'These four fields are read by the report, triage and gate rules: renaming one without the other silences a rule while every filename still matches, and `PREFLIGHT_LINT_FAILED` is the verdict that keeps an unowned track from reading like a pass.',
    },
    {
      filePath: 'prompts/preflight/uni/reports/_triage.md',
      requiredSubstrings: ['A11Y:', 'CI:'],
      rationale:
        'The two families are the durable line a run verdict survives in; with them gone the report has no family and the a11y/CI track can vanish without breaking a structural check.',
    },
  ],
};

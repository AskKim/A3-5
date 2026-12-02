/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The Two Static Audits Are Preflight Steps, Not Pasted Text.
 * PART 2 — FOR AI / DEVELOPERS: IMP-308, retired verbatim from `registry-part-05.ts` into its own
 * module on 2026-12-02 (slice 4 of the file-size handoff). The object and its
 * `prose/imp-308.ts` are unchanged; `IMPROVEMENTS.md` must render identically, and
 * `npm run verify:improvements` is what proves the move was lossless.
 */
import type { ImprovementEntry } from '../types';

export const IMP_308: ImprovementEntry = {
  id: 'IMP-308',
  title: 'The Two Static Audits Are Preflight Steps, Not Pasted Text',
  category: 'workflow-polish',
  release: 'alpha-3',
  source: 'session',
  decidedOn: '2026-11-30',
  status: 'active',
  files: [
    'prompts/preflight/uni/run/spaghetti-audit.md',
    'prompts/preflight/uni/run/memory-audit.md',
    'prompts/preflight/uni/run/read/spaghetti-audit-readme.md',
    'prompts/preflight/uni/run/read/memory-audit-readme.md',
    'prompts/preflight/uni/manifest/preflight.manifest.json',
    'prompts/preflight/uni/pf-launcher-uni.md',
    'prompts/preflight/uni/pf-launcher-uni-wiring.md',
    'prompts/preflight/uni/pf-launcher-uni-readme.md',
    'src/domain/promptsCatalog.ts',
    'src/domain/__tests__/promptsCatalog.test.ts',
    'src/domain/improvements/registry-part-05.ts',
    'IMPROVEMENTS.md',
  ],
  invariants: [
    {
      filePath: 'prompts/preflight/uni/manifest/preflight.manifest.json',
      requiredSubstrings: ['"id": "spaghetti-audit"', '"id": "memory-audit"'],
      rationale:
        'The manifest is the single source of truth for the launcher: dropping either id removes the step from every generated file at once.',
    },
    {
      filePath: 'prompts/preflight/uni/run/spaghetti-audit.md',
      requiredSubstrings: ['Read-Only Lock', 'SPAGHETTI: FLAG', 'reports/spaghetti-audit.md'],
      rationale:
        'The lock line and the report path are the whole contract: without them the step starts editing source or writes nowhere reproducible.',
    },
    {
      filePath: 'prompts/preflight/uni/run/memory-audit.md',
      requiredSubstrings: ['Read-Only Lock', 'MEMORY: FLAG', 'reports/memory-audit.md'],
      rationale:
        'Same contract for the memory audit, plus its own triage wording so the two audits cannot overwrite each other\'s status line.',
    },
    {
      filePath: 'src/domain/promptsCatalog.ts',
      requiredSubstrings: ["'reports'"],
      rationale:
        'Audit output is not a prompt: without the exclusion the Prompts Directory lists reports as executable instructions and the inventory test fails.',
    },
  ],
};

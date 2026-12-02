/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Exempt the Identity the Repository Declares for Itself From the PII Scan.
 * PART 2 — FOR AI / DEVELOPERS: IMP-188, retired verbatim from `registry-part-05.ts` into its own
 * module on 2026-12-02 (slice 3 of the file-size handoff). The object and its
 * `prose/imp-188.ts` are unchanged; `IMPROVEMENTS.md` must render identically, and
 * `npm run verify:improvements` is what proves the move was lossless.
 */
import type { ImprovementEntry } from '../types';

export const IMP_188: ImprovementEntry = {
  id: 'IMP-188',
  title: 'Exempt the Identity the Repository Declares for Itself From the PII Scan',
  category: 'workflow-polish',
  release: 'alpha-3',
  source: 'session',
  decidedOn: '2026-11-28',
  status: 'active',
  files: [
    'package.json',
    'prompts/preflight/uni/run/core-hygiene.md',
    'prompts/preflight/uni/run/audit.md',
    'prompts/preflight/uni/run/release-check.md',
    'prompts/preflight/uni/human-review-needed.md',
    'src/domain/promptRegistry.ts',
    'PROMPT_CHANGES.md',
    'src/domain/improvements/registry-part-05.ts',
    'IMPROVEMENTS.md',
  ],
  invariants: [
    {
      filePath: 'package.json',
      requiredSubstrings: ['"author": "'],
      rationale:
        'The exemption resolves the maintainer from this field, so dropping it would leave the checks exempting nobody while every prompt still claimed to exempt someone.',
    },
    {
      filePath: 'prompts/preflight/uni/run/core-hygiene.md',
      requiredSubstrings: [
        'Declared Maintainer Identity (Exempt)',
        '`author` field in `package.json`',
        'Attribution is not a PII finding',
      ],
      rationale:
        'Track B keeps its shape only if all three survive: the heading that marks item 0, the field it resolves the identity from, and the line that forbids rewriting authorship. Without them the audit can scrub the maintainer out of the repository, or exempt whoever a stale literal happened to name.',
    },
  ],
};

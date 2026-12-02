/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Append-Only Ledgers Generated From Their Registries.
 * PART 2 — FOR AI / DEVELOPERS: IMP-122, retired verbatim from `registry-part-05.ts` into its own
 * module on 2026-12-02 (slice 2 of the file-size handoff). The object and its
 * `prose/imp-122.ts` are unchanged; `IMPROVEMENTS.md` must render identically, and
 * `npm run verify:improvements` is what proves the move was lossless.
 */
import type { ImprovementEntry } from '../types';

export const IMP_122: ImprovementEntry = {
  id: 'IMP-122',
  title: 'Append-Only Ledgers Generated From Their Registries',
  category: 'ci-tooling',
  release: 'alpha-3',
  source: 'session',
  decidedOn: '2026-11-28',
  status: 'active',
  rejected:
    'Keeping a hand-appended ledger tail that regeneration carries over. It lost because two writers had already drifted ten lines in PRM-003/PRM-004, and once appends moved to the registry the region logic rendered the new contract entry and then cut it back out of the file.',
  files: [
    'IMPROVEMENTS.md',
    'PROMPT_CHANGES.md',
    'src/domain/ledgerContract.ts',
    'src/domain/improvementRegistry.ts',
    'src/domain/promptRegistry.ts',
    'src/domain/improvements/types.ts',
    'src/domain/__tests__/ledgerContract.test.ts',
    'scripts/regen-ledgers.ts',
    'scripts/verify-improvements.ts',
    'scripts/verify-prompts.ts',
    'scripts/verify-site-identity.ts',
    'vite.config.ts',
    'package.json',
    'AGENTS.md',
    'GEMINI.md',
    'CLAUDE.md',
  ],
  invariants: [
    {
      filePath: 'src/domain/ledgerContract.ts',
      requiredSubstrings: [
        'export function formatLedgerHeader',
        'export function evaluateLedgerContract',
        'export function evaluateLedgerFreshness',
      ],
      rationale:
        'The header, the entry-shape gate and the freshness comparison must stay in one module, or the two ledgers drift apart again.',
    },
    {
      filePath: 'scripts/verify-improvements.ts',
      requiredSubstrings: ['evaluateLedgerFreshness'],
      rationale:
        'A ledger checked only for its header still drifts; the improvement verifier must compare the file with the registry render.',
    },
    {
      filePath: 'scripts/verify-prompts.ts',
      requiredSubstrings: ['evaluateLedgerFreshness'],
      rationale:
        'The prompt changelog is generated too — stale prose there is exactly the drift this gate exists to catch.',
    },
    {
      filePath: 'package.json',
      requiredSubstrings: ['regen:ledgers'],
      rationale:
        'Appending means registry plus regeneration; without the command the documented workflow cannot be followed.',
    },
  ],
};

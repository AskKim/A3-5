/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: A fix entry, in its own file.
 * PART 2 — FOR AI / DEVELOPERS: IMP-346 (S1 of handoff-registry-prose-split, the render seam).
 * Registered through `./index.ts`.
 */
import type { ImprovementEntry } from '../types';

export const IMP_346: ImprovementEntry = {
  id: 'IMP-346',
  title: 'The Ledger Render Takes Prose From a Resolved Map, Byte-Identical',
  category: 'ci-tooling',
  release: 'post-alpha.3',
  source: 'session',
  summary:
    'Adds the seam the lazy registry prose split needs, without moving any prose yet. `ImprovementProse` and `ImprovementProseMap` live in `improvements/types.ts`; `loadImprovementsProse()` resolves every entry\'s `summary`, `userIntent` and `restorePlaybook` asynchronously; and `formatImprovementsMarkdown` and `buildImprovementsRecoveryJson` accept that map as an optional third argument, reading prose from it instead of off the entry. The diagnostics panel\'s three ledger handlers (download Markdown, download recovery JSON, copy Markdown) now await the loader beside the existing rationale import. Scripts keep passing nothing, and a new test asserts the map renders a byte-identical ledger and recovery bundle, plus one prose record per entry — so S2 to S4 can move fields out of the entries and fail loudly if a single character changes.',
  userIntent:
    'The synchronous render was the blocker the previous handoff recorded: prose cannot move behind a dynamic import while the ledger renderer reads it off the entry. Establish the contract first, prove it changes nothing, then move data.',
  files: [
    'src/domain/improvements/types.ts',
    'src/domain/improvementRegistry.ts',
    'src/domain/__tests__/improvementRegistry.test.ts',
    'src/components/DiagnosticsAndSupportPanel.tsx',
    'docs/plans/handoff-registry-prose-split.yaml',
    'EXTRACTION_INVENTORY.md',
    'IMPROVEMENTS.md',
  ],
  invariants: [
    {
      filePath: 'src/domain/improvementRegistry.ts',
      requiredSubstrings: [
        'loadImprovementsProse',
        'prose?: ImprovementProseMap',
        'proseText.restorePlaybook',
      ],
      rationale:
        'The async loader, the optional map on the renderer and the playbook read are the three halves of the seam; without the last one the legacy branch silently keeps reading the entry field.',
    },
    {
      filePath: 'src/domain/__tests__/improvementRegistry.test.ts',
      requiredSubstrings: ['renders a byte-identical ledger from a separately resolved prose map'],
      rationale:
        'This is the proof that lets S2–S4 move prose: a render through the map must equal the inline render, character for character.',
    },
    {
      filePath: 'src/components/DiagnosticsAndSupportPanel.tsx',
      requiredSubstrings: ['loadImprovementsProse()', 'formatImprovementsMarkdown(undefined, rationales, prose)'],
      rationale:
        'The panel is the only in-app consumer; if it stops awaiting the loader its download silently falls back to the entry fields and the split would ship a stale copy.',
    },
  ],
  restorePlaybook: [
    'Keep the map optional: a synchronous Node caller (regen-ledgers, verify-improvements) passes nothing today, and S2 gives it a disk reader rather than making the renderer async.',
    'Any new ledger renderer takes the same `ImprovementProseMap`; never read `summary`, `userIntent` or `restorePlaybook` off an entry inside a render path again.',
    'The byte-identity test is the gate for every later prose move: run it first when a slice relocates fields, because a change in whitespace there is a change in the generated ledger.',
  ],
  decidedOn: '2026-11-30',
  claimToken: '92d4e8e6-d716-42c0-aefd-c7f87faa58ac',
};

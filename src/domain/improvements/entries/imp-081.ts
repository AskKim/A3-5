/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Prompt Changelog Registry, Core Hygiene/PII Prompt & Split Module Catalog System.
 * PART 2 — FOR AI / DEVELOPERS: IMP-081, retired verbatim from `registry-part-05.ts` into its own
 * module on 2026-12-02 (slice 2 of the file-size handoff). The object and its
 * `prose/imp-081.ts` are unchanged; `IMPROVEMENTS.md` must render identically, and
 * `npm run verify:improvements` is what proves the move was lossless.
 */
import type { ImprovementEntry } from '../types';

export const IMP_081: ImprovementEntry = {
  id: 'IMP-081',
  title: 'Prompt Changelog Registry, Core Hygiene/PII Prompt & Split Module Catalog System',
  category: 'ci-tooling',
  release: 'alpha-3',
  source: 'session',
  files: [
    'prompts/preflight/uni/run/core-hygiene.md',
    'PROMPT_CHANGES.md',
    'MODULES.md',
    'package.json',
    'src/domain/promptsCatalog.ts',
    'src/domain/promptRegistry.ts',
    'src/domain/moduleCatalog.ts',
    'scripts/verify-prompts.ts',
    'scripts/list-modules.ts',
    'src/domain/__tests__/promptsCatalog.test.ts',
    'src/domain/__tests__/promptRegistry.test.ts',
    'src/domain/__tests__/moduleCatalog.test.ts',
  ],
  invariants: [
    {
      filePath: 'prompts/preflight/uni/run/core-hygiene.md',
      requiredSubstrings: [
        '<!-- DO_NOT_REMOVE_WITHOUT_CONFIRMATION: true -->',
        '# Core Hygiene & PII Check',
        'Track B: Personal Identifiable Information (PII) & Human Contact Scan',
      ],
    },
    {
      filePath: 'src/domain/promptRegistry.ts',
      requiredSubstrings: [
        'export const PROMPT_CHANGES_REGISTRY',
        'export function evaluatePromptInvariants',
        'export function formatPromptChangelogMarkdown',
      ],
    },
    {
      filePath: 'src/domain/moduleCatalog.ts',
      requiredSubstrings: [
        'export function classifyModulePath',
        'export function buildModuleCatalog',
        'export function verifyNoContentNamesInReusableModules',
      ],
    },
    {
      filePath: 'package.json',
      requiredSubstrings: ['verify:prompts', 'list:modules', 'verify:modules'],
    },
  ],
};

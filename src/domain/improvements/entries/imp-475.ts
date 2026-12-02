/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The backup reader no longer parses a whole herd in one 995-line function;
 * it dispatches to one reader per entity family, and every parsed snapshot stayed byte-identical.
 * PART 2 — FOR AI / DEVELOPERS: IMP-475, row 3 of `handoff-component-decomposition` (the
 * `syncAndExports.ts:730` part; `useCollectionActions` remains open in that row). Allocated from
 * `claims/IMP-475.json` (claimToken below). Registered through the generated `./index.ts`; do not
 * move this entry into a `registry-0N.ts` part file.
 */

import type { ImprovementEntry } from '../types';

export const IMP_475: ImprovementEntry = {
  id: 'IMP-475',
  claimToken: '0c7cc6f2-dcbf-4a63-9d84-c4479ed7f482',
  title: 'One Backup Reader Per Entity Family',
  category: 'workflow-polish',
  release: 'post-alpha.3',
  source: 'session',
  decidedOn: '2026-12-02',
  status: 'active',
  files: [
    'src/domain/syncAndExports.ts',
    'src/domain/workspaceBackupParsing.ts',
    'src/domain/improvements/claims/IMP-475.json',
    'src/domain/improvements/entries/imp-475.ts',
    'src/domain/improvements/prose/imp-475.ts',
    'docs/plans/handoff-component-decomposition.yaml',
    'src/domain/README.md',
    'EXTRACTION_INVENTORY.md',
    'MODULES.md',
    'IMPROVEMENTS.md',
  ],
  invariants: [
    {
      filePath: 'src/domain/syncAndExports.ts',
      requiredSubstrings: [
        'parseWorkspaceBackupJsonWithStamp',
        'parseWorkspaceBackupHeader(',
        'parseWorkspaceBackupSettings(',
        'parseWorkspaceBackupSpeciesProfiles(',
        'parseWorkspaceBackupAnimals(',
        'parseWorkspaceBackupHerdRecords(',
        'parseWorkspaceBackupOperations(',
        'parseWorkspaceBackupClientRegisters(',
      ],
    },
    {
      filePath: 'src/domain/workspaceBackupParsing.ts',
      requiredSubstrings: [
        'export function parseWorkspaceBackupHeader',
        'export function parseWorkspaceBackupSettings',
        'export function parseWorkspaceBackupSpeciesProfiles',
        'export function parseWorkspaceBackupAnimals',
        'export function parseWorkspaceBackupHerdRecords',
        'export function parseWorkspaceBackupOperations',
        'export function parseWorkspaceBackupClientRegisters',
        "'This file is a vault backup envelope.",
      ],
    },
    {
      filePath: 'src/domain/__tests__/syncAndExports.test.ts',
      requiredSubstrings: ['parseWorkspaceBackupJson', 'exportWorkspaceBackupJson'],
    },
  ],
};

/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Load the SQLite WASM Build On First Storage Call, Not in the Boot Graph.
 * PART 2 — FOR AI / DEVELOPERS: IMP-161, retired verbatim from `registry-part-05.ts` into its own
 * module on 2026-12-02 (slice 3 of the file-size handoff). The object and its
 * `prose/imp-161.ts` are unchanged; `IMPROVEMENTS.md` must render identically, and
 * `npm run verify:improvements` is what proves the move was lossless.
 */
import type { ImprovementEntry } from '../types';

export const IMP_161: ImprovementEntry = {
  id: 'IMP-161',
  title: 'Load the SQLite WASM Build On First Storage Call, Not in the Boot Graph',
  category: 'stability-pwa',
  release: 'alpha-3',
  source: 'session',
  decidedOn: '2026-11-28',
  status: 'active',
  files: [
    'src/storage/webSqliteAdapter.ts',
    'src/domain/improvements/registry-part-05.ts',
    'IMPROVEMENTS.md',
  ],
  invariants: [
    {
      filePath: 'src/storage/webSqliteAdapter.ts',
      requiredSubstrings: ["import('sql.js')", "import('sql.js/dist/sql-wasm.wasm?url')", 'createSqlJsStatic()'],
      forbiddenSubstrings: ["import initSqlJs from 'sql.js';", "import sqlWasmUrl from 'sql.js/dist/sql-wasm.wasm?url';"],
      rationale:
        'A static import of sql.js or its WASM URL puts the 58 KB vendor-sql chunk back in the modulepreload graph and starts the WASM download with the boot shell; both must stay dynamic imports resolved on the first storage call.',
    },
  ],
};

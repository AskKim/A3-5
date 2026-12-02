/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The browser SQLite adapter is now its migrations, its lazy engine loader and its photo readers in three small modules, and every migration and every photo read it performs is byte-for-byte the same as before.
 * PART 2 — FOR AI / DEVELOPERS: IMP-552, the `src/storage/webSqliteAdapter.ts` slice of `handoff-component-decomposition`'s much-larger-than-1,000 cluster, allocated from `claims/IMP-552.json`.
 *
 * `webSqliteAdapter.ts` carried three regions that never needed the adapter's state: the lazy
 * `sql.js` loader, the forward-only schema ladder, and the six photo data-URL readers. Each is now
 * its own module — `webSqliteRuntime.ts` (64 lines), `webSqliteSchema.ts` (221 lines) and
 * `webSqlitePhotoReads.ts` (241 lines) — and the adapter went 2,473 → 2,070 lines as the class plus
 * imports and re-exports, so no call site moved. The schema module re-exports through the adapter,
 * which is why the migration matrix and the newer-schema hooks still import from the same path.
 */
import type { ImprovementEntry } from '../types';

export const IMP_552: ImprovementEntry = {
  id: 'IMP-552',
  claimToken: 'd1c4bfc9-e249-4883-a11b-780f8f3b77f1',
  title: 'The Web SQLite Adapter Is Its Migrations, Its Engine Loader And Its Photo Readers',
  category: 'stability-pwa',
  release: 'post-alpha.3',
  source: 'session',
  decidedOn: '2026-12-02',
  status: 'active',
  files: [
    'src/storage/webSqliteAdapter.ts',
    'src/storage/webSqliteRuntime.ts',
    'src/storage/webSqliteSchema.ts',
    'src/storage/webSqlitePhotoReads.ts',
    'src/storage/__tests__/webSqliteRuntime.test.ts',
    'src/storage/__tests__/webSqliteSchema.test.ts',
    'src/storage/__tests__/webSqlitePhotoReads.test.ts',
    'src/domain/improvements/entries/imp-552.ts',
    'src/domain/improvements/prose/imp-552.ts',
    'src/domain/improvements/claims/IMP-552.json',
  ],
  invariants: [
    {
      filePath: 'src/storage/webSqliteAdapter.ts',
      requiredSubstrings: [
        "from './webSqliteRuntime'",
        "from './webSqliteSchema'",
        "from './webSqlitePhotoReads'",
      ],
      forbiddenSubstrings: ['const SQLITE_SCHEMA_VERSION = '],
    },
    {
      filePath: 'src/storage/webSqliteRuntime.ts',
      requiredSubstrings: ["import('sql.js')", "import('sql.js/dist/sql-wasm.wasm?url')", 'export async function createSqlJsStatic('],
      forbiddenSubstrings: ["import initSqlJs from 'sql.js';"],
    },
    {
      filePath: 'src/storage/webSqliteSchema.ts',
      requiredSubstrings: [
        'export const SQLITE_SCHEMA_VERSION = 10',
        'export const SQLITE_SCHEMA_ALTER_COLUMNS',
        'export function applySchemaMigrations(',
        'export function readSqliteUserVersion(',
        'export function assertDatabaseNotFromFuture(',
      ],
    },
    {
      filePath: 'src/storage/webSqlitePhotoReads.ts',
      requiredSubstrings: [
        'export async function loadAnimalPhotoDataUrlFromDb(',
        'export async function loadLedgerEntryReceiptPhotoDataUrlsBatchFromDb(',
        'if (!photoIds || photoIds.length === 0) return out;',
      ],
      forbiddenSubstrings: ['this.db'],
    },
  ],
};

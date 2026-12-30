/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Shared database types and re-exported helpers for the SQLite row writers.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Re-exports the database type, domain helpers and `queryExistingImageColumnValue`.
 */

import type { Database as SqlDatabase } from 'sql.js';
import { sanitizeSafeRasterImageDataUrl as _sanitizeSafeRasterImageDataUrl } from '../../domain/inputSanitization';

function queryExistingImageColumnValue(
  db: SqlDatabase,
  table: string,
  column: string,
  id: string
): string {
  if (!id) return '';
  try {
    const stmt = db.prepare(`SELECT ${column} AS val FROM ${table} WHERE id = ? LIMIT 1`);
    try {
      stmt.bind([id]);
      if (!stmt.step()) return '';
      const row = stmt.getAsObject() as { val?: unknown };
      const raw = row.val ? String(row.val) : '';
      return raw ? _sanitizeSafeRasterImageDataUrl(raw) || '' : '';
    } finally {
      stmt.free();
    }
  } catch {
    // Absence is the answer: unserializable JSON column falls back to empty string.
    return '';
  }
}

export type { Database } from 'sql.js';
export * from '@askkim/pedigree-journal/journal';
export * from '../../domain/taskZoneFilter';
export * from '@askkim/pedigree-judge/judgeNotebook';
export * from '../../domain/inputSanitization';
export * from '../../domain/models';
export * from '../../domain/calendarImportSettings';
export * from '@askkim/pedigree-shows/showResults';
export * from '../../domain/speciesMemo';
export * from '@askkim/wool/woolFiber';
export { queryExistingImageColumnValue };

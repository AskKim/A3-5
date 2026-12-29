/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Small shared helpers for the database adapter: the newer-copy notice, a tagged error the keeper can read, and a schema repair step that logs one line.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Shared helpers for `WebSqliteAdapter`: `NEWER_COPY_IN_ANOTHER_TAB_SENTENCE`, `keeperMessageError` and `repairSchemaAndLog`.
 */
import type { Database } from 'sql.js';
import { logDiagnosticEvent } from '../crashLogger';
import { repairSchemaGaps } from '../webSqliteSchema';


/** A newer copy exists in another tab; this session must reload before it writes. */
export const NEWER_COPY_IN_ANOTHER_TAB_SENTENCE =
  'A newer copy of your records was saved in another tab but could not be read here. Reload this tab before editing.';

/** Marks an error whose own sentence the keeper should read instead of the generic save line. */
export function keeperMessageError(message: string): Error {
  const error = new Error(message);
  (error as Error & { keeperMessage?: boolean }).keeperMessage = true;
  return error;
}


/** Repairs a half-created current-version database on open and logs one line when it does. */
export function repairSchemaAndLog(db: Database): void {
  const repaired = repairSchemaGaps(db);
  if (repaired) {
    logDiagnosticEvent({
      level: 'warn',
      category: 'storage',
      message: `Repaired incomplete SQLite schema: missing ${repaired}`,
    });
  }
}

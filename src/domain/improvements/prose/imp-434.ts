/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-434, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one entry: `loadImprovementsProse()` dynamic-imports the generated
 * `./index.ts` beside this file, so the ledger renders exactly what this module holds without these
 * strings riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_434: ImprovementProse = {
  summary:
    'The diagnostics logger is the last resort, and its own storage failures ended in empty `catch` blocks: `persistEntryToIdb`, `listDiagnosticLogs`, `pruneExpiredDiagnosticLogs` and `clearAllDiagnosticLogs` either swallowed the error or resolved a transaction arm with no record, so a broken IndexedDB silently shortened the verbose history while the file never called `console.error` itself — it only intercepted it. Each arm now ends in `reportLoggerSelfFailure`, which writes through `fallbackConsoleError` (bound to `origConsoleError` immediately before the interceptor installs), is guarded by `reportingFallback` so a console that throws cannot recurse, reports each message at most once per session, and never writes to the ring buffer or IndexedDB.',
  userIntent:
    'A support bundle is only as honest as the logger behind it: when the logger cannot persist, prune or clear, the history it hands over is incomplete and nothing said which part was missing. Fixing that had to stay inside the logger’s own constraints — no re-entry through the console interceptor, no new throw on an error path, and no user data in the message.',
  restorePlaybook: [
    'Keep `reportLoggerSelfFailure` as the only channel for a failure inside this module: calling `console.error` there re-enters the interceptor, and calling `logDiagnosticEvent` retries the write that just failed.',
    'Keep `fallbackConsoleError = origConsoleError` before `console.error` is reassigned in `installGlobalCrashHandlers`; that ordering is what makes the fallback the pre-interception writer.',
    'Keep the per-message suppression and the `reportingFallback` flag — a permanently broken store must not flood the console, and a console that throws must not turn a lost log line into the crash.',
  ],
};

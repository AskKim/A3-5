/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Writes a last-resort notice when the crash log store itself cannot save.
 * PART 2 — FOR AI / DEVELOPERS: Last-resort writer for the crash log store's own storage failures.
 */

/**
 * Last-resort writer for this module's own storage failures.
 *
 * `installGlobalCrashHandlers` replaces `console.error` with an interceptor that writes back into
 * `logDiagnosticEvent`, so the persistence catches below cannot call `console.error` themselves: a
 * failing IndexedDB write would re-enter the path that just failed and, while the store stays
 * broken, loop. The fallback is therefore the binding captured immediately before that
 * interception installs (or whatever `console.error` is when handlers never install at all, as in
 * tests and non-DOM contexts), `reportingFallback` covers a console that itself throws, and each
 * message is reported at most once per session so a permanently broken store cannot flood the
 * console. It never writes to the ring buffer or to IndexedDB.
 */
let fallbackConsoleError: ((...args: unknown[]) => void) | null = null;
let reportingFallback = false;
const reportedSelfFailures = new Set<string>();

export function setFallbackConsoleError(fn: ((...args: unknown[]) => void) | null): void {
  fallbackConsoleError = fn;
}

export function reportLoggerSelfFailure(message: string, error?: unknown): void {
  if (reportingFallback || reportedSelfFailures.has(message)) return;
  reportedSelfFailures.add(message);
  reportingFallback = true;
  try {
    const write =
      fallbackConsoleError ??
      (typeof console !== 'undefined' && typeof console.error === 'function'
        ? console.error.bind(console)
        : null);
    if (!write) return;
    if (error === undefined) {
      write(`[crashLogger] ${message}`);
    } else {
      write(`[crashLogger] ${message}`, error);
    }
  } catch {
    // A console that throws leaves nowhere left to report; never let this become the crash.
  } finally {
    reportingFallback = false;
  }
}

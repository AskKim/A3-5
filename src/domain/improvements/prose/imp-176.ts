/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-176, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one frozen-part entry: `loadImprovementsProse()` dynamic-imports the
 * generated `./index.ts` beside this file, so the ledger renders the same words without them
 * riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_176: ImprovementProse = {
  summary: 'Adds `crashLoggerGlobals.test.ts`, which installs the real handlers and then drives the DOM: the install is idempotent and announces exactly one session start, an uncaught error is recorded as a fatal runtime entry with its source position, a failed `<img>` is reported as a resource error rather than a script crash, an unhandled rejection becomes a log entry plus a toast, `console.error`/`console.warn` are captured while the Vite websocket noise is dropped (and the originals still receive the call), `pagehide` marks the session clean and `resume` revives it with the current route, and the visibility flip freezes then revives the heartbeat. The sampler is exercised through `resume` with stubbed `performance.memory` and `navigator.storage`, walking critical heap, high heap, high storage quota, a 60 MB spike, the quiet verbose snapshot and a refusing storage manager. Crash logger coverage goes 68.3% → 87.0%; storage rises to 60.1/47.0/53.8/62.0, so storage floors move to 59/46/52/61. Totals 64.26/53.86/50.39/65.88 stay inside the global floors.',
  userIntent: 'IMP-174 covered everything the crash logger does once an entry exists, but the one call that starts it — `installGlobalCrashHandlers()` in `src/main.tsx` — and the heap sampler it schedules were never executed in CI, so a broken listener registration or a wrong threshold would only show up in a tab that was already crashing.',
  restorePlaybook: [
    '`handlersInstalled` is module state, so the install can only happen once per module instance: keep these tests in their own file (each file gets a fresh registry) and call `installGlobalCrashHandlers()` from `beforeEach` — every call after the first is the early return being asserted.',
    'Spy on `console.error`/`console.warn` before the first install: the logger binds the originals at install time, so a later spy is never called and the captured output lands in the test report.',
    'jsdom reports no `performance.memory` and no `navigator.storage`, so stub both with `Object.defineProperty`. The quiet verbose snapshot is throttled to five minutes, so advance `Date.now` between tests or only the first quiet sample is recorded.',
    'Clear the intervals with `markCleanSessionExit()` after the file; the heartbeat and memory watchdogs are real `setInterval` handles otherwise.',
  ],
};

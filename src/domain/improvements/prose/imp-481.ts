/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-481, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one entry: `loadImprovementsProse()` dynamic-imports the generated
 * `./index.ts` beside this file, so the ledger renders exactly what this module holds without these
 * strings riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_481: ImprovementProse = {
  summary:
    'Rows 5-8 of `handoff-error-logging`, landed together because they share one outcome: a failure that used to be invisible now leaves a record and a test that produces it. Row 5 drives `useWorkspaceStore.reportPersistenceFailure` — until now covered only by twelve suites that stub the port — to a real quota error and a real generic error, asserting the screen message and the diagnostics entry, and makes the background cloud scheduler throw to prove the post-outbox safeguard keeps the committed write. Row 6 gives `buildNormalizedTablesFromEntry` an `onParseError` collector, so a malformed HerdBoss JSON entry no longer reads as an empty table: the preview warns "N entries could not be read" and every other entry still imports. Row 7 makes lost reads distinguishable — sync checkpoints and saved folder handles log through `logDiagnosticEvent`, index-known OPFS vault and archive reads report, captured ideas report, and the `@engine` OPFS helpers take an `onReadError` hook the storage layer supplies, so the engine stays logger-free. Row 8 gives the modules with no channel one: `platformBridge` records its three behaviour-changing arms through its own `logDiagnostic`, `pedigreeBridge` records listener failures behind a re-entrancy guard, `reminderScheduler` records the arms where a reminder is lost, and the incoming-file port records a dropped file without changing its contract. `docs/agent/SILENT_CATCH_REASONS.md` then classifies the 494 catches that remain silent, with a reason for each file class and a standing rule for new ones.',
  userIntent:
    'The 2026-12-01 audit found 103 silent catches that no test executed, and these four slices were the ones where silence costs the user something they can see: a save that did not happen, animals missing after an import, a delta re-sent from the wrong position, a link or reminder that did nothing. Each fix is small and the test is the point — the failure is produced, not assumed.',
  restorePlaybook: [
    'Keep the messages static in anything that can ship in a support bundle; no filename, path, URL or record content in a diagnostic message.',
    '`@engine` never imports `crashLogger`: the OPFS helpers report through `onReadError`, and `platformBridge` uses its own `logDiagnostic`. Moving either to the domain logger breaks the layer gate.',
    'A reported catch still returns what it returned before — `null`, `false` or no rows. These reads must not start throwing at callers, and the listener loops must keep running.',
    'One malformed archive entry must never abort the rest of an import; the warning counts entries, it does not refuse the archive.',
  ],
};

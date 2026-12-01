/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-144, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one frozen-part entry: `loadImprovementsProse()` dynamic-imports the
 * generated `./index.ts` beside this file, so the ledger renders the same words without them
 * riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_144: ImprovementProse = {
  summary: '`refreshDiagnostics` performs two awaited reads and then sets four state slices with no mounted check, and it is started by the mount effect, the diagnostic-log subscription and the 15-second interval. When the panel unmounted while those reads were in flight, React scheduled the update against a torn-down jsdom document and the file reported an unhandled error after its tests finished. The panel now keeps an `isMountedRef` (the same pattern as `SuggestionsBacklogScreen`) and drops a refresh result when it is no longer mounted. This fixes the cause in the component: the test keeps unmounting through Testing Library `cleanup()` rather than being skipped, retried or wrapped. A regression test unmounts in the same tick as the mount refresh and asserts the guarded tail never runs; removing the guard makes it fail with the late applications counted.',
  userIntent: 'CI kept failing the render tests with `ReferenceError: window is not defined` from a state update dispatched by `DiagnosticsAndSupportPanel`, so a suite that passes locally would go red on an unrelated commit — the failure looked like the ledger work and was not.',
  restorePlaybook: [
    'Keep the `isMountedRef` check after the awaits in `refreshDiagnostics`, before any `setState` call.',
    'Treat a post-teardown state update as a component bug, not a test-ordering problem: fix the guard instead of skipping, retrying or serialising the test.',
    'New async handlers that set state after an await need the same check if they can outlive the panel.',
  ],
};

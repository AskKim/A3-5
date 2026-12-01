/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-245, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one frozen-part entry: `loadImprovementsProse()` dynamic-imports the
 * generated `./index.ts` beside this file, so the ledger renders the same words without them
 * riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_245: ImprovementProse = {
  summary: 'Adds developmentScreen.deep.render.test.tsx (13 renders) that stubs the app-layer ports at their boundary and drives every workspace. Covered: host telemetry and the quota probe verdict with its refresh; the OPFS namespace inventory including switching to an empty namespace and a directory entry; the export canary’s pass, skip and failure messages; the orphan sweep and the vault flush; the prior-use sentinel, the prune notice dismissal and both pre-upgrade backup tools (verified, manual and the unverifiable null result); the collection footprint table; the update policy switch, the release-gate check result, the apply action and the gate decision; manual offline, reachability probe, hardware re-probe and idle worker reclaim; the browser matrix; the paused freeze queue with its resume; the sync outbox reload and empty native-event state; the diagnostic trigger’s short-message rejection and a validated warn/storage event; sample seeding without arming the lab; the pre-reset JSON download with its export record; and the sync-outbox, wipe and factory resets behind their exact phrases, plus a thrown reset that leaves the phrase gate closed. DevelopmentScreen goes 44.9% to 87.1% statements (branches 75.1%, functions 80.3%, lines 88.2%); components rise to 60.96/52.35/51.27/62.71, so component floors move to 59/50/50/61. Totals 71.33/61.10/61.73/73.11 sit above the global floors. Not walked: the Tier 1 lightweight canary suffix, the offline, blocked and unavailable update-check messages, a rejected update-policy value, the sync-folder callback branch of the vault flush, and the conflict badge on the runtime tab.',
  userIntent: 'The developer console is the last line of defence when storage, sync or an update misbehaves, and every button on it talks to a port a real browser can refuse or throw from. Only a mount-and-tabs smoke existed, so a canary that claimed success when it skipped, a pre-upgrade verification that marked itself verified on a null result, a reset that ignored the confirmation phrase, or a thrown reset error swallowed into silence would all have shipped unnoticed.',
  restorePlaybook: [
    'The console renders every panel collapsed, so click Open All Sections once at the start of a test instead of opening a dozen headers; it also switches to the combined workspace where all four tabpanels exist.',
    'Mock the app-layer ports with importOriginal spread. Replacing getDiagnosticsPort wholesale breaks DiagnosticsAndSupportPanel, which needs getDiagnosticConfig from the real port.',
    'The OPFS namespace buttons sit beside a description paragraph that mentions the same paths, so find the button by role and text prefix rather than by text.',
    'Port mocks must be re-primed in beforeEach: clearAllMocks keeps implementations, but any mockResolvedValueOnce chain is consumed by the previous test.',
    'Async handlers are wrapped in useAsyncSubmitLock and awaited, so assert with waitFor or findBy; a synchronous check sees nothing.',
    'The destructive lab renders no phrase inputs until armed, and a failed reset deliberately keeps the typed phrase so the owner can retry.',
  ],
};

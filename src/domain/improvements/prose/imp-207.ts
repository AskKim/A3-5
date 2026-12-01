/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-207, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one frozen-part entry: `loadImprovementsProse()` dynamic-imports the
 * generated `./index.ts` beside this file, so the ledger renders the same words without them
 * riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_207: ImprovementProse = {
  summary: 'Adds `src/storage/__tests__/pwaUpdateManager.test.ts` (18 cases) as the governor state machine. Policy: defaults to auto, persists a choice, restores a persisted policy through a fresh module instance, falls back to auto for an unknown value and for blocked storage, keeps a dismissal only while pinned and clears it otherwise, and a pinned policy skips both the automatic check and a direct swap while `force` still checks. Gate: offline returns without a request, a paused status.json reports `blocked`/`blocked_paused`, a revoked installed version reports `blocked_revoked`, a captive HTML body and a 503 both degrade to no decision, the server Date header lands in the connectivity clock skew, and a two-version schema jump refuses to swap until `markPreUpgradeBackupVerified(true)` re-evaluates the stored manifests to `allowed`. Handshake: installing the controllerchange guard twice still adds one listener and reloads once, two racing `applyPwaUpdateNow` presses perform a single swap, a known waiting worker falls back to `SKIP_WAITING` when no reload handle exists and the no-worker case returns false with `applying` cleared, a rejecting trigger clears `applying`, the installing→installed statechange behind a controller surfaces the update, focus/visibility auto-checks only in auto policy while online and visible and the listeners come off with the teardown, and a second `initPwaUpdater` call cannot register a second worker hook. Measured over the two PWA suites, `pwaUpdateManager.ts` moved 50.3% → 87.27% statements, 42.74% → 85.48% branches, 48.38% → 74.19% functions and 52.66% → 89.33% lines.',
  userIntent: 'The update governor decides when a deployed release replaces the running app, but only the happy path was ever asserted: a waiting worker surfaced, one controllerchange reload, a pinned policy, a revoked release and a schema jump. Nothing proved the offline short-circuit, the paused status, a captive-portal response, the persisted policy, the waiting-worker fallback when no reload handle exists, or that two racing presses — the thing a second tab clicking at the same moment produces — cannot swap twice. A regression there either strands a breeder on an old shell or reloads them out of an open edit.',
  restorePlaybook: [
    'The fixture schema version must come from `CURRENT_BACKUP_SCHEMA_VERSION`, not a literal: a hardcoded 9 silently becomes a two-version jump when the backup schema moves, and every allowed-update case starts failing as `requires_verified_backup`.',
    'The governor keeps module-level state, so every case resets it and the connectivity state; the persisted-policy case re-imports the module with `vi.resetModules()` because the policy is read once at load.',
    '`initPwaUpdater` auto-checks inside `onRegisteredSW` when the policy is auto, so a lifecycle test sets notify before init or its request counters include that first check.',
    'A stubbed `navigator.serviceWorker` needs `addEventListener`, because init installs the controllerchange guard from it by default.',
    'Two tabs cannot be simulated in one module instance — the latches are per document. The suite asserts the two properties that keep a second tab from reloading twice (one listener per install, one swap under racing presses); a real two-tab check stays device-gated.',
  ],
};

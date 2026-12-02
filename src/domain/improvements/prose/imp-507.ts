/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-497, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one entry: `loadImprovementsProse()` dynamic-imports the generated
 * `./index.ts` beside this file, so the ledger renders exactly what this module holds without these
 * strings riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_507: ImprovementProse = {
  summary:
    'The audit joined a full coverage run to a catch scan and found 105 reporting catches whose bodies the suite never executed — 19 of them `reportPersistenceFailure` call sites, which is the single channel that tells a breeder a save did not happen. They were not missing tests: every affected module already had a harness with the reporter injected as a port, and the cases simply never made the dependency reject. Each arm now has a case that fails the write and asserts the exact action label reached the reporter, plus that the success path did not run (no toast, no reload, no outbox op). The arms span breeding, care log, chore completion and escalation, animal archive/restore/delete, conflict handling, photos, reservation sales, species data purge, species profile writes, and the pre-upgrade OPFS mirror. The harnesses are the existing ones, so the assertion is on behaviour the keeper would notice rather than a coverage line.',
  userIntent:
    'An untested failure path is a promise nobody checks. The toast, the diagnostic ring and the "your data is safe" language all depend on these arms running, and the only way to know they still run is a test that makes the write fail on purpose.',
  restorePlaybook: [
    'Assert the action label, not just "was called": the label is what the keeper sees, and a mislabelled failure is as bad as a missing one.',
    'Assert the absence of the success path too. A catch that reports but still toasts success is worse than one that stays quiet.',
    'Keep the failures at the dependency boundary (`saveAnimal`, `saveTasksBatch`, `recordOutboxOps`, the OPFS save) — mocking the reporter itself would test nothing.',
    'These are failure-arm cases, so they are cheap: if one starts needing a large fixture, the arm probably moved and the source should be read again rather than the test widened.',
  ],
};

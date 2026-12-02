/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-496, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one entry: `loadImprovementsProse()` dynamic-imports the generated
 * `./index.ts` beside this file, so the ledger renders exactly what this module holds without these
 * strings riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_506: ImprovementProse = {
  summary:
    'Two storage failures were invisible. `readVaultIndex` parsed the vault index in a comment-only catch: a corrupt index was rebuilt from the backups directory exactly as intended, but the diagnostic looked identical to a vault with no backups ever saved — every payload read already passes `reportLostOpfsRead`, this read did not. And `createAndVerifyPreUpgradeBackup` mirrored the freshly verified snapshot into OPFS with `saveOpfsVaultBackup(...).catch(() => null)`, so on the one path whose whole purpose is surviving a bad upgrade, a failed in-app mirror was dropped while the toast still said the backup was saved. The index parse now reports through the same reporter as the payload reads, and the mirror failure calls the injected `reportPersistenceFailure` with its own label before the flow carries on — the downloaded JSON is still the keeper\'s copy, so the action keeps succeeding, but the missing mirror is now recorded and said out loud.',
  userIntent:
    'The pre-upgrade backup is the action a breeder runs before trusting an update with a season of records. A mirror that silently did not happen means "restore from the in-app vault" would come back empty exactly when it is needed, and the breeder would have no way to know. The corrupt index is the same shape of problem in miniature: the self-heal is correct, but nothing distinguished repaired from never-existed.',
  restorePlaybook: [
    'Keep the OPFS mirror non-fatal: a failed mirror must not fail the export, because the downloaded file already exists.',
    'Report it through the injected `reportPersistenceFailure` rather than a bare console call — that is what reaches the diagnostic ring and the toast, and it is the port the tests can assert.',
    'Keep the index parse inside its own try: the rebuild below depends on falling through, so rethrowing would turn a self-heal into a lost backup list.',
    'Both arms have a test that forces the failure; do not delete the assertions when the surrounding tests are rewritten.',
  ],
};

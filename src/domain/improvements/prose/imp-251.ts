/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-251, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one frozen-part entry: `loadImprovementsProse()` dynamic-imports the
 * generated `./index.ts` beside this file, so the ledger renders the same words without them
 * riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_251: ImprovementProse = {
  summary: 'Adds two suites against the mounted store, both on the memory adapter. `platformImportApply.test.tsx` (7 cases) covers `applyPlatformImportPreview`: the write lands the animals, the litters and the care history while keeping the current barn; the receipt names every count (`HerdBoss import complete: 2 animals (3 parent links), 1 breedings, 1 logs.`); imported species are re-ordered in front of the existing ones and opened; a single detected species is opened even when nothing new arrived; several detected species leave the current one alone; the photo summary appears only with photos; and a refused `replaceSnapshot` reports `Could not import HerdBoss data: …`, rethrows for the panel, and leaves the barn untouched. `archivedHerdBundles.test.tsx` (9 cases) covers the archive actions with the OPFS archive layer mocked: restore merges animals, photos and logs, deletes the archive, clears the offloaded stub and reports `Restored N animal(s), N photo(s), and N care log(s) from OPFS /archives.`; a copy-restore keeps the archive; `restoreToActiveStatus` clears `archived` and the offload keys; an unreadable bundle leaves the stored snapshot byte-identical and says so; a corrupt bundle reports and rethrows; download uses the stored file name and reports it; a missing file says the bundle is gone; delete clears the `offloadedArchiveKey` / `offloadedAtIso` stubs and says the archive is gone; and a failed delete keeps the stub link and reports the reason. `useWorkspaceStore.ts` goes 39.33% to 42.60% statements (1,095 covered, 1,475 dark), 29.92% to 31.63% branches, 32.70% to 35.90% functions, 40.54% to 43.86% lines, and hooks rise to 56.79/44.14/51.14/57.90, so the hooks floors move to 55/43/50/56. Totals are 72.26/61.94/63.40/74.05 over 1,723 tests in 196 files. Two adapter facts the suites pin: the test memory adapter declares but does not implement its `read` / `writes` accessors, so state is compared through `loadSnapshot()`, and `applyPlatformImportPreview` writes once through `replaceSnapshot` rather than per-row saves, which is why the refusal case leaves the barn exactly as it was.',
  userIntent: 'Two store paths can silently lose a breeder record set. The external-import write is the only step between a reviewed preview and the barn, and the archived herd bundle actions hold the last copy of an offloaded herd — restoring, downloading or deleting one decides whether those animals come back.',
  restorePlaybook: [
    'The memory adapter declares `seed` / `read` / `writes` but does not implement them, so `adapter.read()` is a TypeError; compare state with `await adapter.loadSnapshot()`.',
    'applyPlatformImportPreview writes once through `replaceSnapshot`, so a spy on that method is how the refusal path is exercised without a real storage failure.',
    'The archive suite mocks only `loadOpfsHerdArchive`, `deleteOpfsHerdArchive` and `readOpfsHerdArchiveBlob`; the merge in `domain/backupVault` stays real, which is what makes the restored counts meaningful.',
    'Restore reloads a fresh base through `adapter.loadSnapshot` before merging, so a test that seeds the adapter after mount must wait for the reload or it will assert on the first base.',
  ],
};

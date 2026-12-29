/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The shared door to the app's private browser storage (OPFS): the lock that keeps writes in order, the backup vault list and cleanup, the quiet export check, emergency rescue dumps and a read-only storage report.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Public barrel for the OPFS namespace lock, vault index, export canary, rescue dump and inspection; callers import from here instead of the folder's internal files.
 * Concerns live under `src/storage/opfs/`; `src/storage/opfs/index.ts` re-exports exactly what this module exported before the split.
 */

export * from './opfs';

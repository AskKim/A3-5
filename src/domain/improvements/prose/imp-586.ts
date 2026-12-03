/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-586, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS: Lazily resolved prose for one entry.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_586: ImprovementProse = {
  summary:
    "`src/domain/dataHealthCheck.ts` — `repairWorkspaceDataHealth` normalises each animal's Cover Photo by sorting that animal's photos on `a.sortOrder - b.sortOrder || a.createdAt.localeCompare(b.createdAt)`. `analyzeWorkspaceDataHealth` only counts `isPrimary` flags, so a photo row that lost `createdAt` (older schema, hand-edited JSON import, a partially written IDB row) is reported as `PHOTO_PRIMARY_MISMATCH` with nothing wrong-looking, and the repair then throws `TypeError: Cannot read properties of undefined (reading 'localeCompare')` — the fix path failing on exactly the corrupt row it was opened for, with no repair applied and the dialog left dead. Reproduction with the real exports: a snapshot holding one animal, two photos both `isPrimary: true` and neither carrying `createdAt`, gives `analyzeWorkspaceDataHealth(...).issues` = `['PHOTO_PRIMARY_MISMATCH']` and then `repairWorkspaceDataHealth(snapshot)` throws before returning; the same snapshot with timestamps repairs cleanly and leaves one primary. The comparator now reads a missing `sortOrder` as 0 and a missing `createdAt` as the empty string through the file's own `safeStr`, so the order is deterministic and the repair completes. Regression: `src/domain/__tests__/healthRepairMissingPhotoTimestamp.test.ts` (2 tests, both failing with the comparator reverted — the `TypeError` on the first, and the post-repair `autoRepairableCount` of 1 on the second).",
  userIntent:
    'Repair is the button a person presses when their data looks broken. A crash there is the worst possible answer: it neither fixes the gallery nor explains it, and the same click worked for everyone whose photos happened to carry timestamps.',
  restorePlaybook: [
    'Reproduce: build a snapshot with one animal and two photos that are both `isPrimary: true` and carry no `createdAt`, then call `repairWorkspaceDataHealth`. Before the change it throws `TypeError ... localeCompare`; after it returns and the gallery has exactly one primary photo.',
    'Treat every field the repair reads as optional. The analyse pass is deliberately tolerant (it only counts flags), so any field it ignores is a field the repair must default rather than dereference.',
    'Do not fall back to `new Date()` for the missing timestamp: that would reorder a gallery by repair time instead of leaving the existing order alone. `safeStr` + a numeric `sortOrder` default keeps the previous tie-break stable.',
    'The second test is the wider promise: after one repair, `analyzeWorkspaceDataHealth(nextSnapshot).autoRepairableCount` is 0 for duplicate species, an orphaned species, a dangling parent link, a two-node parent cycle, negative weight and legs, a duplicated primary photo, and an invalid default species.',
  ],
};

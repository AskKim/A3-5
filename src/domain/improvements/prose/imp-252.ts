/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-252, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one frozen-part entry: `loadImprovementsProse()` dynamic-imports the
 * generated `./index.ts` beside this file, so the ledger renders the same words without them
 * riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_252: ImprovementProse = {
  summary: 'Adds `photoMaintenanceActions.test.tsx` (7 cases) against the mounted store, with the pure logic in `domain/photoMaintenance` left real so the counts and byte totals are the ones the app would produce. Measuring the barn lists the orphan photo whose animal is gone and leaves the kept photo alone; a barn with no photos still returns a report rather than null; the orphan check with nothing to remove writes nothing, leaves the stored snapshot identical and says `Photo check finished — zero orphan attachments found.`; an orphan that exists is removed and the message reports the reclaimed bytes; re-optimising photos that already fit the preset writes nothing and says they fit cleanly; a payload that is already thin is left alone with `No full-resolution photo payloads needed compacting.`; and a genuinely full-resolution payload is replaced by its thumbnail, with the stored photo carrying the thumbnail payload afterwards and the message naming the reclaim. `useWorkspaceStore.ts` goes 42.60% to 44.74% statements (1,150 covered, 1,420 dark), 31.63% to 33.09% branches, 37.40% functions, 46.17% lines, and hooks rise to 58.17/45.04/52.01/59.40, so the hooks floors move to 57/44/51/58. Totals are 72.39/62.02/63.48/74.19 over 1,730 tests in 197 files. Fixture facts worth keeping: the footprint uses the larger of `storedBytes` and the estimated data-URL size, the oversized threshold is 450 KB or any dimension past the preset, and a payload only counts as prunable above 20 KB and more than 8 KB above its thumbnail.',
  userIntent: 'Photos are the largest thing a barn stores, and the Recovery panel offers four actions against them: measure, drop the ones no animal owns, recompress the oversized ones, and swap full-resolution payloads for their thumbnails. Every one of them either reclaims space or quietly does nothing, and the breeder is told which.',
  restorePlaybook: [
    'Photo payloads are measured from the data URL when it is present, so a fixture that sets only `storedBytes` can disagree with the report; set both when the exact byte total matters.',
    'The cleanup actions run a pre-check on the in-memory snapshot before hydrating, which is why the nothing-to-do cases touch neither the adapter nor the safety backup. Assert equality on `loadSnapshot()` rather than on a writes list, which this adapter does not implement.',
  ],
};

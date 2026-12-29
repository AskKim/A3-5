/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Counts what one platform import added and writes the sentence a keeper reads.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Platform-import counts and messages moved verbatim out of `src/domain/syncAndExports.ts` (R10(a));
 * the barrel re-exports the three public functions at the same path.
 */

import { WorkspaceSnapshot } from '../models';

/** What one merge added to the herd, in the numbers the import toast is allowed to print. */
interface PlatformImportGained {
  readonly animals: number;
  readonly parentLinks: number;
  readonly weights: number;
  readonly breedings: number;
  readonly careJournalEntries: number;
}

/** Rows of one collection the write added: an id the workspace already held is not a new record. */
function countAddedRows(
  before: ReadonlyArray<{ id: string }>,
  after: ReadonlyArray<{ id: string }>
): number {
  const known = new Set(before.map((row) => row.id));
  let added = 0;
  for (const row of after) if (!known.has(row.id)) added += 1;
  return added;
}

/** Sire and dam links a snapshot holds, counting only parents it also holds. */
function countHeldParentLinks(
  animals: WorkspaceSnapshot['animals'],
  ids: ReadonlySet<string>
): number {
  let links = 0;
  for (const animal of animals) {
    if (animal.sireId && ids.has(animal.sireId)) links += 1;
    if (animal.damId && ids.has(animal.damId)) links += 1;
  }
  return links;
}

/**
 * What one merge added to the herd, counted from the two snapshots rather than from the file's
 * rows: a second import of the same file adds nothing and answers zero. A weight a spreadsheet
 * stores on the animal makes no care entry, so it gets its own number here; a weight the write did
 * not fill in or change adds none.
 *
 * It lives in this module, beside `mergeWorkspaceSnapshots`, because that is the chunk an import
 * already loads before it words its receipt: the sentence costs the entry chunk nothing, and the
 * toast never waits on a chunk load to show it.
 */
export function countPlatformImportGained(
  before: WorkspaceSnapshot,
  after: WorkspaceSnapshot
): PlatformImportGained {
  const weightBefore = new Map(before.animals.map((animal) => [animal.id, animal.weightGrams]));
  const idsAfter = new Set(after.animals.map((animal) => animal.id));
  let weights = 0;
  for (const animal of after.animals) {
    if (animal.weightGrams > 0 && weightBefore.get(animal.id) !== animal.weightGrams) weights += 1;
  }
  return {
    animals: countAddedRows(before.animals, after.animals),
    parentLinks: Math.max(
      0,
      countHeldParentLinks(after.animals, idsAfter) -
        countHeldParentLinks(before.animals, new Set(weightBefore.keys()))
    ),
    weights,
    breedings: countAddedRows(before.breedings, after.breedings),
    careJournalEntries: countAddedRows(before.careLogs, after.careLogs),
  };
}

/** Every collection the hub's merge button may add to; the preview names these as its records. */
export function countPlatformImportAddedRecords(
  before: WorkspaceSnapshot,
  after: WorkspaceSnapshot
): number {
  const pairs: Array<[ReadonlyArray<{ id: string }>, ReadonlyArray<{ id: string }>]> = [
    [before.breedings, after.breedings],
    [before.careLogs, after.careLogs],
    [before.tasks, after.tasks],
    [before.cages, after.cages],
    [before.shows, after.shows],
  ];
  return pairs.reduce((total, [b, a]) => total + countAddedRows(b, a), 0);
}

function countOf(count: number, one: string, many: string): string {
  return `${count} ${count === 1 ? one : many}`;
}

/**
 * The sentence a keeper reads after a merge. Every number is something the write added, and every
 * zero names what it is zero of in the words the screens use (`care journal`, not `logs`), so a
 * keeper is never told zero while the data moved.
 */
export function describePlatformImportComplete(
  platformName: string,
  gained: PlatformImportGained,
  matchedExisting = 0
): string {
  if (gained.animals === 0 && matchedExisting > 0) {
    const extra: string[] = [];
    if (gained.parentLinks > 0) {
      extra.push(countOf(gained.parentLinks, 'parent link', 'parent links'));
    }
    if (gained.weights > 0) {
      extra.push(`${countOf(gained.weights, 'weight', 'weights')} saved on the animals`);
    }
    if (gained.breedings > 0) extra.push(countOf(gained.breedings, 'breeding', 'breedings'));
    if (gained.careJournalEntries > 0) {
      extra.push(countOf(gained.careJournalEntries, 'care journal entry', 'care journal entries'));
    }
    return (
      `${platformName} import complete: ${countOf(matchedExisting, 'row', 'rows')} ` +
      `matched to animals already in your herd; no new animals added` +
      `${extra.length > 0 ? `; ${extra.join(', ')}` : ''}`
    );
  }
  return (
    `${platformName} import complete: ${countOf(gained.animals, 'new animal', 'new animals')} ` +
    `(${countOf(gained.parentLinks, 'parent link', 'parent links')}), ` +
    `${countOf(gained.weights, 'weight', 'weights')} saved on the animals, ` +
    `${countOf(gained.breedings, 'breeding', 'breedings')}, ` +
    `${countOf(gained.careJournalEntries, 'care journal entry', 'care journal entries')}`
  );
}

/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: A record arriving from a file has to say *who* the animal is before it can
 * join the herd. A bare `{ id, species }` used to install and then show up as "Unnamed", which no
 * breeder could ever match to a real animal.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Completeness gate for imported animals (`src/domain/importedAnimalCompleteness.ts`).
 *
 * An animal needs a name or a tattoo to be identifiably *that* animal. Sex, birth date, breed and
 * the rest are allowed to be blank — a draft record with a name is still a record the breeder can
 * open and fix — but a record with no name and no tattoo is anonymous, and installing it only
 * inflates the herd and the report counts. Pure TS with no DOM and no storage, so the same rule
 * runs in the importer, the archive inspector and the exported tests.
 *
 * It also words the import summary (`importMergeSummaryLines`) below: this is
 * the module an import already loads on demand to decide what it keeps, so the card the keeper
 * reads after a merge costs the boot chunk nothing.
 */
import type { Animal, WorkspaceSnapshot } from './models';
import { getAnimalOverwriteChangedFields } from './animalConflicts/concurrentEdit';

/** One line on the result card; a changed animal line carries the id its open button needs. */
export type ImportSummaryLine = string | { t: string; i: string };

/** The identity fields an imported record must carry at least one of. */
interface ImportedAnimalIdentity {
  name?: string | null;
  tattoo?: string | null;
}

/**
 * True when the record names its animal. A tattoo or ear tag is an identity a breeder uses on a
 * paper form, so either one is enough; whitespace alone is not.
 */
export function isIdentifiableImportedAnimal(animal: ImportedAnimalIdentity): boolean {
  const name = (animal.name ?? '').trim();
  const tattoo = (animal.tattoo ?? '').trim();
  return name.length > 0 || tattoo.length > 0;
}

/** Splits incoming records into the ones that may be installed and the ones to report back. */
export function partitionIdentifiableImportedAnimals<T extends ImportedAnimalIdentity>(
  animals: readonly T[]
): { kept: T[]; skipped: T[] } {
  const kept: T[] = [];
  const skipped: T[] = [];
  for (const animal of animals) {
    if (isIdentifiableImportedAnimal(animal)) kept.push(animal);
    else skipped.push(animal);
  }
  return { kept, skipped };
}

/** The one sentence both the importer and its toast use, so the count is never worded twice. */
export function describeSkippedImportedAnimals(count: number): string | null {
  if (count <= 0) return null;
  const noun = count === 1 ? 'record' : 'records';
  return `${count} imported ${noun} skipped: each needs a name or a tattoo before it can join the herd.`;
}

type TattooedAnimal = ImportedAnimalIdentity & { id: string; species: string };

function addedRows<T extends { id: string }>(before: readonly T[], after: readonly T[]): number {
  const known = new Set(before.map((row) => row.id));
  let added = 0;
  for (const row of after) if (!known.has(row.id)) added += 1;
  return added;
}

function tattooKey(animal: TattooedAnimal): string {
  return `${animal.species.trim().toLowerCase()}|${(animal.tattoo || '').trim().toLowerCase()}`;
}

/**
 * The sentences the import summary card shows after a merge: what landed — or that the file held
 * nothing new — then one line for each reason a row was skipped or flagged.
 *
 * It lives beside the completeness gate because this is the module an import already loads on
 * demand to decide what it keeps, so the wording and the duplicate-tattoo scan cost the boot chunk
 * nothing and the owner's bundle ceilings stay where they are.
 */
export function importMergeSummaryLines(
  before: WorkspaceSnapshot,
  merged: {
    snapshot: WorkspaceSnapshot;
    animalsUpdated: number;
    animalsKeptNewer: number;
    w: readonly string[];
  },
  incomingAnimals: readonly TattooedAnimal[],
  unreadableRows: number
): ImportSummaryLine[] {
  const after = merged.snapshot;
  const animalsAdded = addedRows(before.animals, after.animals);
  const breedingsAdded = addedRows(before.breedings, after.breedings);
  const tasksAdded = addedRows(before.tasks, after.tasks);
  // Photos are not records a breeder counts, so the summary leaves them out.
  const added =
    animalsAdded +
    breedingsAdded +
    tasksAdded +
    addedRows(before.cages, after.cages) +
    addedRows(before.careLogs, after.careLogs) +
    addedRows(before.shows, after.shows) +
    addedRows(before.feedBatches ?? [], after.feedBatches ?? []) +
    addedRows(before.feedAllocations ?? [], after.feedAllocations ?? []) +
    addedRows(before.ledgerEntries ?? [], after.ledgerEntries ?? []) +
    addedRows(before.processingLogs ?? [], after.processingLogs ?? []) +
    addedRows(before.youthProjectBooks ?? [], after.youthProjectBooks ?? []) +
    addedRows(before.clientContacts ?? [], after.clientContacts ?? []) +
    addedRows(before.waitlistEntries ?? [], after.waitlistEntries ?? []) +
    addedRows(before.animalReservations ?? [], after.animalReservations ?? []) +
    addedRows(before.woolHarvests ?? [], after.woolHarvests ?? []) +
    addedRows(before.mileageLogs ?? [], after.mileageLogs ?? []) +
    addedRows(before.journalEntries ?? [], after.journalEntries ?? []) +
    addedRows(before.judgeClubs ?? [], after.judgeClubs ?? []) +
    addedRows(before.judgeAssignments ?? [], after.judgeAssignments ?? []) +
    addedRows(before.judgeExpenses ?? [], after.judgeExpenses ?? []);

  const formatCountLabel = (n: number, one: string) => `${n} ${n === 1 ? one : `${one}s`}`;
  const lines: ImportSummaryLine[] = [];
  if (added > 0) {
    const parts: string[] = [];
    if (animalsAdded > 0) parts.push(formatCountLabel(animalsAdded, 'animal'));
    if (breedingsAdded > 0) parts.push(formatCountLabel(breedingsAdded, 'breeding'));
    if (tasksAdded > 0) parts.push(formatCountLabel(tasksAdded, 'task'));
    const other = added - animalsAdded - breedingsAdded - tasksAdded;
    if (other > 0) parts.push(formatCountLabel(other, 'other record'));
    lines.push(`Imported ${formatCountLabel(added, 'record')}${parts.length > 0 ? `: ${parts.join(', ')}` : ''}.`);
  } else {
    lines.push('No new records — these were already here.');
  }

  // Where the records went, in the words a keeper uses: the workspace she keeps, on this device.
  // A no-op file changed nothing, so it gets no destination line.
  if (added > 0) {
    const workspaceName = (after.settings?.workspaceName || '').trim() || 'this workspace';
    lines.push(`They are saved in ${workspaceName} on this device — open Herd to see them.`);
  }

  // A tattoo another animal here already wears is a clash the keeper must see; an animal whose id
  // already exists is the same animal, so it is not one of them.
  const localIds = new Set(before.animals.map((animal) => animal.id));
  const wornTattoos = new Set(
    before.animals.filter((animal) => (animal.tattoo || '').trim().length > 0).map(tattooKey)
  );
  const duplicateTattoos = incomingAnimals.filter(
    (animal) =>
      (animal.tattoo || '').trim().length > 0 &&
      !localIds.has(animal.id) &&
      wornTattoos.has(tattooKey(animal))
  ).length;

  const skipped: string[] = [];
  if (unreadableRows > 0) skipped.push(formatCountLabel(unreadableRows, 'unreadable row'));
  if (merged.animalsKeptNewer > 0) skipped.push(formatCountLabel(merged.animalsKeptNewer, 'duplicate id'));
  if (skipped.length > 0) {
    lines.push(`Skipped ${skipped.join(', ')}.`);
  }
  // These landed, so calling them skipped would be a lie: they are here and flagged instead.
  if (duplicateTattoos > 0) {
    lines.push(`${formatCountLabel(duplicateTattoos, 'duplicate tattoo')} imported and flagged for review.`);
  }
  if (merged.animalsUpdated > 0) {
    lines.push(
      `The file's copy was newer for ${formatCountLabel(merged.animalsUpdated, 'animal')}, so it replaced the copy here.`
    );
  }

  // Name the animal and the field for matched copies that differ; identical copies are not changes.
  let changed = 0;
  for (const incoming of incomingAnimals) {
    const local = before.animals.find((animal) => animal.id === incoming.id) as Animal | undefined;
    if (!local) continue;
    const fields = getAnimalOverwriteChangedFields(local, incoming as Animal).flatMap((entry) =>
      local[entry.field] || (incoming as Animal)[entry.field] ? entry.label : []
    );
    if (!fields.length || ++changed > 4) continue;
    const fileWon = merged.w.includes(incoming.id);
    const animal = fileWon ? incoming : local;
    const name = (animal.name || animal.tattoo || '').trim();
    lines.push({
      t: `${name} — ${fields.join(', ')} ${fileWon ? 'took the new value' : 'kept the local value'}.`,
      i: incoming.id,
    });
  }
  if (changed > 4) lines.push(`And ${changed - 4} more.`);
  if (!changed && !added) lines.push('No changes.');
  return lines;
}

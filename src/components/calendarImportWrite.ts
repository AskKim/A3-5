/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Saves what the keeper confirmed in the calendar review — the animal the title
 * names, when it is new, and then the breeding record itself.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * The one writer behind both doors into the calendar review (the Settings calendar section and the
 * Import / Export hub), so a confirmed row lands the same way from either.
 *
 * Per confirmed row:
 *
 * 1. Each side the keeper answered with `create` is saved as a herd animal with the name the title
 *    carried and the species the code resolved to. Creating it here rather than through the store's
 *    quick-parent path is deliberate: the quick path takes the workspace's active species, which is
 *    the wrong animal species when the calendar row came from another one.
 * 2. The breeding record is written by `logBreedingWithCascade`, so the due date stays the species
 *    profile's rule, the COI stays the calculator's, and the mating/gestation chores cascade as they
 *    do for a pairing typed by hand. That is what puts the record on the Breeding page's month grid.
 *
 * A row counts only when the store accepted the breeding; a refused write is reported by the store
 * and simply is not counted.
 */
import type { Animal, WorkspaceTask } from '../domain/models';
import { createEmptyAnimal, generateUuid } from '../domain/models';
import { normalizeAnimalQueryKey } from '../domain/calendarImportMatching';
import type { AnimalSaveDraft } from '../domain/animalConflicts';
import type { WorkspaceStore } from '../hooks/workspaceStore/storeFacades';
import type { CalendarImportApplyRow } from './CalendarImportModal';
import type { CalendarImportTaskApplyRow } from './calendarImport/shared';
export type { CalendarImportTaskApplyRow };

interface CalendarImportWritePorts {
  saveAnimal?: WorkspaceStore['saveAnimal'] | undefined;
  logBreedingWithCascade?: WorkspaceStore['logBreedingWithCascade'] | undefined;
}

type CalendarImportBreedingWriter = (rows: CalendarImportApplyRow[]) => Promise<number>;

/** Saves an animal the title named, or `null` when the store refused it. */
async function saveNamedAnimal(
  saveAnimal: NonNullable<WorkspaceStore['saveAnimal']>,
  name: string,
  species: string,
  sex: 'Male' | 'Female'
): Promise<Animal | null> {
  const cleanName = name.trim();
  if (!cleanName) return null;
  const draft: AnimalSaveDraft = {
    ...createEmptyAnimal({ id: generateUuid(), name: cleanName, species, sex }),
    needsAttention: true,
    notes: 'Added from a calendar entry — review and complete the record.',
  };
  const id = await saveAnimal(draft);
  if (!id) return null;
  return createEmptyAnimal({ id, name: cleanName, species, sex });
}

type CalendarImportTaskWriter = (rows: CalendarImportTaskApplyRow[]) => Promise<number>;

interface CalendarImportTaskWritePorts {
  saveTask?: WorkspaceStore['saveTask'] | undefined;
}

/**
 * Builds the task writer, or `undefined` when the store has no task door — the review then offers
 * no Create task button rather than one that cannot write.
 *
 * A task is written as the keeper's own: species, title, due date and the linked animal, with no
 * breeding link, because a dated chore is not a cascade of a pairing. Two rows that would make the
 * same task (same day, species and title) write once, and a row the review already found saved is
 * refused here too, so a repeat import never doubles a chore.
 */
export function buildCalendarImportTaskWriter(
  ports: CalendarImportTaskWritePorts
): CalendarImportTaskWriter | undefined {
  const { saveTask } = ports;
  if (!saveTask) return undefined;

  return async (rows) => {
    const now = new Date().toISOString();
    const seen = new Set<string>();
    let created = 0;
    for (const row of rows) {
      if (row.existingTaskId) continue;
      const title = row.title.trim();
      if (!title || !row.dueDateIso || !row.speciesName) continue;
      const key = `${row.dueDateIso}|${row.speciesName.trim().toLowerCase()}|${normalizeAnimalQueryKey(title)}`;
      if (seen.has(key)) continue;
      seen.add(key);
      const task: WorkspaceTask = {
        id: generateUuid(),
        species: row.speciesName,
        title,
        category: row.category ?? 'Care',
        priority: 'Normal',
        startDateIso: '',
        dueDateIso: row.dueDateIso,
        linkedAnimalId: row.linkedAnimalId,
        linkedAnimalName: row.linkedAnimalName,
        linkedBreedingId: '',
        completed: false,
        createdAt: now,
        updatedAt: now,
      };
      await saveTask(task);
      created += 1;
    }
    return created;
  };
}

/**
 * Builds the writer, or `undefined` when either store door is absent — the review then stays
 * read-only rather than offering a button that cannot write.
/**
 * Builds the writer, or `undefined` when either store door is absent — the review then stays
 * read-only rather than offering a button that cannot write.
 */
export function buildCalendarImportBreedingWriter(
  ports: CalendarImportWritePorts
): CalendarImportBreedingWriter | undefined {
  const { saveAnimal, logBreedingWithCascade } = ports;
  if (!saveAnimal || !logBreedingWithCascade) return undefined;

  return async (rows) => {
    let created = 0;
    // The same missing animal can appear in many calendar rows (one popular buck, for example).
    // Save it once for this import batch and link every pairing to that one record.
    const createdByName = new Map<string, Animal>();
    const ensureAnimal = async (
      existing: Animal | null,
      name: string,
      species: string,
      sex: 'Male' | 'Female'
    ): Promise<Animal | null> => {
      if (existing) return existing;
      const key = `${species.trim().toLowerCase()}|${normalizeAnimalQueryKey(name)}`;
      const cached = createdByName.get(key);
      if (cached) return cached;
      const saved = await saveNamedAnimal(saveAnimal, name, species, sex);
      if (saved) createdByName.set(key, saved);
      return saved;
    };
    for (const row of rows) {
      const sire = await ensureAnimal(row.sire, row.sireName, row.speciesName, 'Male');
      const dam = await ensureAnimal(row.dam, row.damName, row.speciesName, 'Female');
      if (!sire || !dam) continue;
      const ok = await logBreedingWithCascade({
        sire,
        dam,
        bredDateIso: row.bredDateIso,
        status: row.status,
        serviceFeeCents: 0,
        serviceFeeDirection: 'none',
        notes: `Imported from the calendar (${row.speciesName})`,
        autoScheduleChores: true,
        // A chore already on that animal and that day is linked by the review, so the cascade must
        // not write a second one.
        dedupeCascadedTasks: true,
      });
      if (ok) created += 1;
    }
    return created;
  };
}

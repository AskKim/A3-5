/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Species backup reasons and the transfer-file memo move helper.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * `SpeciesBackupReason` and `moveTransferSpeciesMemoToAnimalNote` moved verbatim out of
 * `src/domain/syncAndExports.ts` (R10(a)); the barrel re-exports the type at the same path.
 */

import { WorkspaceSnapshot } from '../models';
import { sanitizeSpeciesMemo } from '../speciesMemo';

/** Why a per-species backup is being written. */
export type SpeciesBackupReason =
  | 'manual'
  | 'pre-remove-species'
  | 'pre-remove-non-testing'
  | 'pre-delete-all';

/** The one plain line that says where a transfer file's species memo came from. */
const TRANSFER_MEMO_SOURCE_LINE = 'Species memo from the transfer file:';

/** The label on the imported animal's own notes when a transfer file adds a note beside them. */
const TRANSFER_ANIMAL_OWN_NOTES_LINE = "This animal's notes:";

/**
 * Moves an Animal Transfer File's species memo out of the species Memo Pad and onto the imported
 * animal's own notes, as a labeled note that says where it came from. The species Memo Pad is
 * the keeper's own list, so a transfer file never writes into it and never overwrites it. When
 * the animal already holds notes of its own, both stay, each labeled. Nothing is dropped.
 */
export function moveTransferSpeciesMemoToAnimalNote(
  snapshot: WorkspaceSnapshot
): WorkspaceSnapshot {
  const memoBySpecies = new Map<string, string>();
  for (const sp of snapshot.speciesProfiles) {
    const text = sanitizeSpeciesMemo(sp.memoText).trim();
    if (text) memoBySpecies.set(sp.name.trim().toLowerCase(), text);
  }
  if (memoBySpecies.size === 0) return snapshot;
  const speciesProfiles = snapshot.speciesProfiles.map((sp) =>
    sp.memoText || sp.memoUpdatedAt ? { ...sp, memoText: '', memoUpdatedAt: '' } : sp
  );
  const animals = snapshot.animals.map((animal) => {
    const memo = memoBySpecies.get(animal.species.trim().toLowerCase());
    if (!memo) return animal;
    const own = (animal.notes ?? '').trim();
    if (own.includes(TRANSFER_MEMO_SOURCE_LINE)) return animal;
    const noteBlock = `${TRANSFER_MEMO_SOURCE_LINE}\n${memo}`;
    const notes = own ? `${TRANSFER_ANIMAL_OWN_NOTES_LINE}\n${own}\n${noteBlock}` : noteBlock;
    return { ...animal, notes };
  });
  return { ...snapshot, speciesProfiles, animals };
}

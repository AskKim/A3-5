/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The screen shown before an animal is deleted. It says exactly where the animal
 * is used, offers Keep it and Archive it as the easy taps, and keeps Delete anyway small and last.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Presentational only (DEF-DEL-INUSE). The parent owns the write and the submit lock. Keep is the
 * first control and the recommended action is Archive; Delete anyway is the last, smallest control and
 * sits on its own line, so nothing on this screen nudges a keeper into deleting. The delete step asks
 * the keeper for their own backup and never mentions the internal safety copy, which is silent.
 */

import React from 'react';
import { EMPTY_ANIMAL_USAGE, countAnimalUsage, type AnimalUsage } from '../../domain/animalUsage';
import type { WorkspaceSnapshot } from '../../domain/models';

export interface DeleteAnimalDialogProps {
  animalName: string;
  animalId?: string | undefined;
  /** The live workspace; the dialog counts the uses itself so no count can be stale. */
  snapshot?: WorkspaceSnapshot | undefined;
  usage?: AnimalUsage | undefined;
  onKeep: () => void;
  onArchive?: (() => void) | undefined;
  onDeleteAnyway: () => void;
  busy?: boolean;
}

/** The rows every delete shows: the three the owner named first, then any real extra use. */
function usageRows(usage: AnimalUsage): Array<{ label: string; value: number }> {
  const rows = [
    { label: 'Breeding records', value: usage.breedingRecords },
    { label: 'Active pedigrees', value: usage.activePedigrees },
    { label: 'Archived pedigrees', value: usage.archivedPedigrees },
  ];
  const extras = [
    { label: 'Litters on the dam record', value: usage.litters },
    { label: 'Show records', value: usage.showRecords },
    { label: 'Show legs', value: usage.legs },
    { label: 'Care records', value: usage.careRecords },
    { label: 'Expense records', value: usage.ledgerEntries },
    { label: 'Photos', value: usage.photos },
    { label: 'Open tasks', value: usage.openTasks },
  ];
  return [...rows, ...extras.filter((row) => row.value > 0)];
}

export const DeleteAnimalDialog: React.FC<DeleteAnimalDialogProps> = ({
  animalName,
  animalId,
  snapshot,
  usage,
  onKeep,
  onArchive,
  onDeleteAnyway,
  busy = false,
}) => {
  const [confirming, setConfirming] = React.useState(false);

  if (confirming) {
    return (
      <div className="flex-1 min-w-0 space-y-2">
        <p role="alert" className="text-xs text-[var(--workspace-danger)] font-medium leading-relaxed">
          Delete {animalName}? Take your own backup now if you want the whole record back, from
          Hub → System Backup. Delete clears {animalName}'s details: its photos, care logs and wool
          harvests are removed; its weights, notes, cage, breeder, owner, genotype and legs are
          cleared. A deleted marker stays in Archived with the name, ID, tattoo, birth date,
          registration number, GC number, breed, colour, sex and parent links, so offspring and
          breeding rows still link to it. Restore to Active brings the marker back without the
          cleared details. Open tasks stay in Tasks, marked Archived.
        </p>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            autoFocus
            disabled={busy}
            onClick={onKeep}
            className="min-h-[38px] px-3 py-1.5 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-surface)] text-xs font-medium hover:bg-[var(--workspace-subtle)] disabled:opacity-55"
          >
            Keep it
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={onDeleteAnyway}
            className="min-h-[38px] px-3 py-1.5 rounded-lg border border-[var(--workspace-border)] text-xs font-medium text-[var(--workspace-danger)] hover:bg-[var(--workspace-subtle)] disabled:opacity-55"
          >
            {busy ? 'Deleting...' : 'Delete its details'}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 min-w-0 space-y-2">
      <p className="text-xs font-semibold text-[var(--workspace-ink)]">Delete {animalName}?</p>
      <p className="text-[11px] text-[var(--workspace-muted)] leading-relaxed">
        {animalName} is used in these records:
      </p>
      <ul className="text-[11px] text-[var(--workspace-ink)] space-y-0.5">
        {usageRows(usage ?? (snapshot && animalId ? countAnimalUsage(snapshot, animalId) : EMPTY_ANIMAL_USAGE)).map((row) => (
          <li key={row.label} className="tabular-nums">
            {`${row.label}: ${row.value}`}
          </li>
        ))}
      </ul>
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          autoFocus
          disabled={busy}
          onClick={onKeep}
          className="min-h-[40px] px-3.5 py-1.5 rounded-lg bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] text-xs font-semibold hover:opacity-95 disabled:opacity-55"
        >
          Keep it
        </button>
        {onArchive && (
          <button
            type="button"
            disabled={busy}
            onClick={onArchive}
            className="min-h-[40px] px-3.5 py-1.5 rounded-lg border border-[var(--workspace-sage)] text-xs font-semibold text-[var(--workspace-ink)] hover:bg-[var(--workspace-subtle)] disabled:opacity-55"
          >
            Archive it (recommended)
          </button>
        )}
      </div>
      <p className="text-[11px] text-[var(--workspace-muted)]">
        Archive keeps every record and every pedigree intact, and you can restore it from Archived.
        Open tasks stay in Tasks, marked Archived.
      </p>
      <div>
        <button
          type="button"
          disabled={busy}
          onClick={() => setConfirming(true)}
          className="min-h-[30px] px-1 py-0.5 text-[11px] font-medium text-[var(--workspace-danger)] underline disabled:opacity-55"
        >
          Delete its details
        </button>
      </div>
    </div>
  );
};

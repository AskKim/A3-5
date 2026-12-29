/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The parents and offspring lineage links.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Section of `src/components/herd/AnimalProfileView.tsx`, moved verbatim to
 * `src/components/herd/animalProfile/AnimalProfileLineage.tsx`.
 */
import React from 'react';
import { AlertTriangle } from 'lucide-react';
import { formatSexForSpecies, getSpeciesParentLabels, isAnimalArchived } from '../../../domain/models';
import type { AnimalProfileViewDeps } from './types';
import { CLASSES } from './classes';
import { BUTTON_PROPS, ICON_PROPS, hasUnlinkedMissingParentNote } from './helpers';

export function renderAnimalProfileLineage(
  deps: AnimalProfileViewDeps,
  activeAnimal: AnimalProfileViewDeps['activeAnimal'],
  store: AnimalProfileViewDeps['store'],
  speciesProfile: AnimalProfileViewDeps['speciesProfile'],
  offspring: AnimalProfileViewDeps['offspring'],
  conflictsByAnimalId: AnimalProfileViewDeps['conflictsByAnimalId']
) {
  const parentLabels = getSpeciesParentLabels(speciesProfile);
  return (
    /* Direct Lineage Links (Sire, Dam, Offspring) */
    <div className={CLASSES.h}>
      <h3 className="text-sm font-semibold">Parents and Offspring</h3>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
        {(['sireId', 'damId'] as const).map((field) => {
          const isSire = field === 'sireId';
          const parent = activeAnimal[field] ? deps.herdById.get(activeAnimal[field]) : null;
          const activeConflict = conflictsByAnimalId.get(activeAnimal.id);
          const sexMismatch = isSire
            ? activeConflict?.sireSexMismatch
            : activeConflict?.damSexMismatch;
          return (
            <div
              key={field}
              className={`p-3 rounded-xl border flex items-center justify-between gap-2 ${
                sexMismatch
                  ? 'bg-[var(--workspace-terracotta-tint)]/55 border-[var(--workspace-terracotta)]'
                  : 'bg-[var(--workspace-canvas)] border-[var(--workspace-border)]'
              }`}
            >
              <div className="min-w-0 flex-1">
                <div className={CLASSES.d}>
                  {isSire ? parentLabels.sire : parentLabels.dam}
                </div>
                {parent ? (
                  <>
                    <button
                      {...BUTTON_PROPS}
                      onClick={() => store.setSelectedAnimalId(parent.id)}
                      className="font-medium text-sm underline hover:text-[var(--workspace-sage)] break-words whitespace-normal text-left block w-full max-w-full mt-0.5"
                    >
                      {parent.name} ({parent.tattoo || 'No ID'})
                      {isAnimalArchived(parent) ? ' [Archived]' : ''}
                    </button>
                    {sexMismatch && (
                      <div className="text-[11px] font-medium text-[var(--workspace-terracotta)] mt-0.5 flex items-center gap-1">
                        <AlertTriangle className="w-3 h-3 shrink-0" {...ICON_PROPS} />
                        Sex mismatch: recorded as{' '}
                        {formatSexForSpecies(sexMismatch.actualSex, speciesProfile)}
                      </div>
                    )}
                  </>
                ) : (
                  <>
                    <div className="text-sm text-[var(--workspace-muted)] italic mt-0.5">
                      {isSire
                        ? 'No sire is recorded yet. One parent is missing — use Edit Details or Pedigree to add or link one.'
                        : 'No dam is recorded yet. One parent is missing — use Edit Details or Pedigree to add or link one.'}
                    </div>
                    {hasUnlinkedMissingParentNote(activeAnimal, isSire ? 'sire' : 'dam') && (
                      <div className="text-[11px] text-[var(--workspace-muted)] mt-1">
                        {isSire
                          ? 'The file named a sire that was not in the file. The sire is not linked, and the old ID is kept in Notes.'
                          : 'The file named a dam that was not in the file. The dam is not linked, and the old ID is kept in Notes.'}
                      </div>
                    )}
                  </>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {offspring.length > 0 && (
        <div className="text-xs text-[var(--workspace-muted)] pt-1">
          {speciesProfile.offspringLabel}s recorded ({offspring.length}):{' '}
          {offspring.map((kid, idx) => (
            <React.Fragment key={kid.id}>
              {idx > 0 && ' · '}
              <button
                {...BUTTON_PROPS}
                onClick={() => store.setSelectedAnimalId(kid.id)}
                className="underline text-[var(--workspace-ink)] hover:text-[var(--workspace-sage)]"
              >
                {kid.name} ({kid.tattoo})
              </button>
            </React.Fragment>
          ))}
        </div>
      )}
    </div>
  );
}

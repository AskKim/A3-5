/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The doe breeding and litter door.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Section of `src/components/herd/AnimalProfileView.tsx`, moved verbatim to
 * `src/components/herd/animalProfile/AnimalProfileBreeding.tsx`.
 */
import { Plus } from 'lucide-react';
import { isAppRouteEnabled } from '../../../app/ModuleHider';
import { formatKeeperBreedingStatus, formatPairingLabel } from '../../../domain/pairingLabel';
import { formatReadableDate } from '../../../domain/models';
import type { BreedingRecord } from '../../../domain/models';
import type { AnimalProfileViewDeps } from './types';
import { CLASSES } from './classes';
import { BUTTON_PROPS, ICON_PROPS } from './helpers';

export function renderAnimalProfileBreeding(
  deps: AnimalProfileViewDeps,
  doeBreedings: BreedingRecord[],
  activeAnimal: AnimalProfileViewDeps['activeAnimal'],
  onStartBreedingForAnimal: AnimalProfileViewDeps['onStartBreedingForAnimal'],
  offspring: AnimalProfileViewDeps['offspring'],
  speciesProfile: AnimalProfileViewDeps['speciesProfile']
) {
  return (
    /* The doe's own door to her breeding and litters: no trip away to pick her again. */
    activeAnimal.sex === 'Female' && (
      <div className={CLASSES.h}>
        <div className={CLASSES.g}>
          <h3 className="text-sm font-semibold">Breeding</h3>
          {isAppRouteEnabled('breeding') && onStartBreedingForAnimal && (
            <button
              {...BUTTON_PROPS}
              onClick={() => onStartBreedingForAnimal?.(activeAnimal.id)}
              className="min-h-[40px] px-3.5 py-1.5 rounded-lg bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" {...ICON_PROPS} />
              Start a breeding
            </button>
          )}
        </div>
        {doeBreedings.length === 0 ? (
          <p className="text-xs text-[var(--workspace-muted)] break-words">
            {offspring.length > 0
              ? `No breeding event for ${activeAnimal.name}; ${offspring.length} linked by parent fields.`
              : `No breeding recorded for ${activeAnimal.name} yet. Use Start a breeding to log a pairing.`}
          </p>
        ) : (
          <div className="space-y-2">
            {doeBreedings.map((breed) => (
              <div
                key={breed.id}
                className="p-3 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-xs space-y-1.5"
              >
                <div className={CLASSES.g}>
                  <span className={CLASSES.i}>
                    {formatPairingLabel(breed.damName, breed.sireName)}
                  </span>
                  <span className="px-2 py-0.5 rounded-lg bg-[var(--workspace-sage-tint)] text-[var(--workspace-sage)] font-semibold">
                    {formatKeeperBreedingStatus(breed.status, speciesProfile)}
                  </span>
                </div>
                <div className={CLASSES.o}>
                  Bred {formatReadableDate(breed.bredDateIso)} · Due{' '}
                  {formatReadableDate(breed.expectedDueDateIso)} · Kindling:{' '}
                  {breed.actualBirthDateIso
                    ? formatReadableDate(breed.actualBirthDateIso)
                    : 'not yet'}
                </div>
                {(Boolean(breed.actualBirthDateIso) ||
                  breed.liveCount > 0 ||
                  breed.stillbornCount > 0 ||
                  breed.weanedCount > 0 ||
                  Boolean(breed.weanedDateIso)) && (
                  <div className={CLASSES.o}>
                    {breed.liveCount} live / {breed.stillbornCount} stillborn /{' '}
                    {breed.weanedCount} weaned
                  </div>
                )}
                {isAppRouteEnabled('breeding') && onStartBreedingForAnimal && (
                  <button
                    {...BUTTON_PROPS}
                    onClick={() => onStartBreedingForAnimal?.(activeAnimal.id)}
                    className="min-h-[36px] px-3 py-1 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-surface)] text-xs font-medium hover:bg-[var(--workspace-subtle)] whitespace-nowrap"
                  >
                    Open breeding
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    )
  );
}

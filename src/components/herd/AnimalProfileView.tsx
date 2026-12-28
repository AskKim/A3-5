/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The full animal profile page — header and actions, vital cards, genetics and
 * clearance proofs, pedigree and showcase actions, photos, the care journal, shows and sales panels.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Section extracted verbatim from `HerdScreen.tsx` on 2026-12-02 (IMP-559). The screen owns every
 * handler, lock and piece of state; this module renders the same element tree in the same order, and
 * keeps the same guards, thresholds and formatting.
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import { getCullKind } from '../../domain/models';
import { hasVeryLongWord } from '../../utils/browserUiHelpers';
import type { AnimalProfileViewDeps, AnimalProfileViewProps } from './animalProfile/types';
import { renderAnimalProfileTop } from './animalProfile/AnimalProfileTop';
import { renderAnimalProfileHeader } from './animalProfile/AnimalProfileHeader';
import { renderAnimalProfileGallery } from './animalProfile/AnimalProfileGallery';
import { renderAnimalProfileLineage } from './animalProfile/AnimalProfileLineage';
import { renderAnimalProfileBreeding } from './animalProfile/AnimalProfileBreeding';
import { renderAnimalProfileShows } from './animalProfile/AnimalProfileShows';
import { renderAnimalProfileGenetics } from './animalProfile/AnimalProfileGenetics';
import { renderAnimalProfileCare } from './animalProfile/AnimalProfileCare';

export type { AnimalProfileViewDeps, AnimalProfileViewProps };

// Owner-register evidence anchors still scan this host file; the moved profile sections hold the JSX:
// "Registration / GC", "One parent is missing — use Edit Details or Pedigree to add or link one.",
// "Wright COI", "Print or save PDF", "Start a breeding".
export function AnimalProfileView({ deps }: { deps: AnimalProfileViewDeps }) {
  const { activeAnimal, activeAnimalShowSummary, conflictsByAnimalId, effectiveWeightUnit, inlineAnimalLock, offspring, onSaveAnimal, setEditingAnimal, setShowAnimalModal, speciesProfile, store } = deps;
  const breedings = deps.breedings ?? [];
  const cullKind = getCullKind(activeAnimal);
  // Two-press arm for the terminal cull: the first press asks, the second archives for good.
  const [confirmFinishHardCull, setConfirmFinishHardCull] = useState(false);
  // The gallery sits below the metrics: at 390 wide its own Inspect button was 1,142 px down, off
  // the first screen. This door in the header opens the same full-size viewer on the primary photo.
  const [inspectPhotoRequest, setInspectPhotoRequest] = useState<{ photoId: string; token: number } | null>(null);
  const detailHeadingRef = useRef<HTMLHeadingElement | null>(null);
  // Opening an animal announces it: focus lands on its name heading, not on <body>.
  useEffect(() => {
    detailHeadingRef.current?.focus({ preventScroll: true });
  }, [activeAnimal.id]);
  const doeBreedings = useMemo(
    () =>
      activeAnimal.sex === 'Female'
        ? breedings.filter((b) => b.damId === activeAnimal.id)
        : [],
    [activeAnimal.sex, activeAnimal.id, breedings]
  );
  return (
    <>
<div className="space-y-2 sm:space-y-4">
  {renderAnimalProfileTop(deps, cullKind, activeAnimal, store, speciesProfile, conflictsByAnimalId, inlineAnimalLock, onSaveAnimal, setEditingAnimal, setShowAnimalModal)}

  <div className={`hd bg-[var(--workspace-surface)] border border-[var(--workspace-border)] rounded-2xl p-4 pt-3 sm:p-6 space-y-4 sm:space-y-6${hasVeryLongWord(activeAnimal.name) ? ' hhlong' : ''}`}>
    {renderAnimalProfileHeader(deps, cullKind, detailHeadingRef, confirmFinishHardCull, setConfirmFinishHardCull, setInspectPhotoRequest, activeAnimal, activeAnimalShowSummary, effectiveWeightUnit, setEditingAnimal, setShowAnimalModal, speciesProfile, store)}

    {renderAnimalProfileGallery(deps, inspectPhotoRequest, activeAnimal, store)}

    {renderAnimalProfileLineage(deps, activeAnimal, store, speciesProfile, offspring, conflictsByAnimalId)}

    {renderAnimalProfileBreeding(deps, doeBreedings, activeAnimal, deps.onStartBreedingForAnimal, offspring, speciesProfile)}

    {renderAnimalProfileShows(deps, activeAnimal, activeAnimalShowSummary)}

    {renderAnimalProfileGenetics(deps, activeAnimal, inlineAnimalLock, onSaveAnimal)}

    {renderAnimalProfileCare(deps, activeAnimal, activeAnimalShowSummary, effectiveWeightUnit, speciesProfile, store)}
  </div>
</div>
    </>
  );
}

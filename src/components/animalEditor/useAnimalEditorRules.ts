/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The animal editor's rules and derived values: cage warnings, parent candidates, sex and ear-number checks, genetics and carrier lists.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Moved verbatim out of `AnimalEditorModal`; the modal keeps the save path and passes the form values this hook derives from.
 */

import { useMemo } from 'react';
import type { useAnimalEditorForm } from './useAnimalEditorForm';
import {
  Animal,
  CageLocation,
  getSpeciesParentLabels,
  isAnimalArchived,
  isSameSpecies,
  normalizeEarNumberUniqueness,
  SpeciesProfile,
} from '../../domain/models';
import {
  evaluateCageAssignmentCapacityWarning,
  evaluateSpeciesCagesOccupancy,
  isCageOccupyingAnimal,
  normalizeCageLabelKey,
} from '../../domain/alerts';
import {
  findAllSpeciesDuplicateTattooPeers,
  findEarNumberCollisions,
  findOffspringRequiringParentSex,
} from '../../domain/animalConflicts';
import { suggestHerdBreedForTypedVariety } from '../../domain/breedSpelling';
import {
  buildSpeciesHerdMap,
  calculatePairingCoi,
  wouldCreateCycle,
} from '../../domain/pedigreeCalculator';
import { isAppRouteEnabled } from '../../app/ModuleHider';
import { useAnimalEditorGeneticsRules } from './useAnimalEditorGeneticsRules';

type AnimalEditorForm = ReturnType<typeof useAnimalEditorForm>;

// Short option keys keep the bundle budget; the hook destructures them back to the full names.
interface AnimalEditorRulesOptions {
  a: AnimalEditorForm;
  b: Animal | null;
  c: SpeciesProfile;
  d: Animal[];
  e: CageLocation[];
  f: boolean;
}

export function useAnimalEditorRules({
  a: form,
  b: initialAnimal,
  c: speciesProfile,
  d: speciesAnimals,
  e: speciesCages,
  f: isEditing,
}: AnimalEditorRulesOptions) {
  const {
    cageLocation, status, archived, name, includeArchivedParents, sireId, damId, sex, tattoo,
    breed, variety,
  } = form;
  const genetics = useAnimalEditorGeneticsRules({
    form,
    speciesProfileName: speciesProfile.name,
    speciesAnimals,
  });
  const herdById = useMemo(
    () => buildSpeciesHerdMap(speciesAnimals, speciesProfile.name),
    [speciesAnimals, speciesProfile.name]
  );

  const cagesEnabled = isAppRouteEnabled('cages');
  const cagesOccupancySummary = useMemo(
    () => evaluateSpeciesCagesOccupancy(speciesCages, speciesAnimals, speciesProfile.name),
    [speciesCages, speciesAnimals, speciesProfile.name]
  );

  const matchedCageEval = useMemo(() => {
    const key = normalizeCageLabelKey(cageLocation);
    return key ? cagesOccupancySummary.byLabelKey.get(key) ?? null : null;
  }, [cagesOccupancySummary, cageLocation]);

  const wasAlreadyOccupyingTargetCage = useMemo(() => {
    if (!initialAnimal) return false;
    if (!isCageOccupyingAnimal(initialAnimal)) return false;
    const initialKey = normalizeCageLabelKey(initialAnimal.cageLocation);
    const targetKey = normalizeCageLabelKey(cageLocation);
    return Boolean(initialKey && targetKey && initialKey === targetKey);
  }, [initialAnimal, cageLocation]);

  const willOccupyAfterSave = isCageOccupyingAnimal({
    status,
    archived,
    offloadedColdKey: initialAnimal?.offloadedColdKey,
  });

  const liveCageCapacityWarning = useMemo(
    () =>
      cagesEnabled
        ? evaluateCageAssignmentCapacityWarning({
            targetCageLabel: cageLocation,
            cages: speciesCages,
            animals: speciesAnimals,
            speciesName: speciesProfile.name,
            animalId: initialAnimal?.id,
            animalName: name,
            wasAlreadyOccupyingTargetCage,
            willOccupyAfterSave,
          })
        : null,
    [
      cagesEnabled,
      cageLocation,
      speciesCages,
      speciesAnimals,
      speciesProfile.name,
      initialAnimal?.id,
      name,
      wasAlreadyOccupyingTargetCage,
      willOccupyAfterSave,
    ]
  );

  const archivedParentCount = useMemo(
    () =>
      speciesAnimals.filter(
        (c) =>
          isSameSpecies(c.species, speciesProfile.name) &&
          c.id !== initialAnimal?.id &&
          isAnimalArchived(c)
      ).length,
    [speciesAnimals, speciesProfile.name, initialAnimal?.id]
  );

  // Strictly species-isolated, sex-appropriate, cycle-safe parent options (Male only for Sire, Female only for Dam)
  const sireCandidates = useMemo(
    () =>
      speciesAnimals.filter(
        (c) =>
          isSameSpecies(c.species, speciesProfile.name) &&
          c.sex === 'Male' &&
          c.id !== initialAnimal?.id &&
          (!isAnimalArchived(c) || includeArchivedParents || c.id === sireId) &&
          (!initialAnimal?.id || !wouldCreateCycle(initialAnimal.id, c.id, herdById))
      ),
    [speciesAnimals, speciesProfile.name, initialAnimal?.id, includeArchivedParents, sireId, herdById]
  );

  const damCandidates = useMemo(
    () =>
      speciesAnimals.filter(
        (c) =>
          isSameSpecies(c.species, speciesProfile.name) &&
          c.sex === 'Female' &&
          c.id !== initialAnimal?.id &&
          (!isAnimalArchived(c) || includeArchivedParents || c.id === damId) &&
          (!initialAnimal?.id || !wouldCreateCycle(initialAnimal.id, c.id, herdById))
      ),
    [speciesAnimals, speciesProfile.name, initialAnimal?.id, includeArchivedParents, damId, herdById]
  );

  const currentSireObj = useMemo(
    () => (sireId ? speciesAnimals.find((a) => a.id === sireId) : undefined),
    [sireId, speciesAnimals]
  );
  const currentDamObj = useMemo(
    () => (damId ? speciesAnimals.find((a) => a.id === damId) : undefined),
    [damId, speciesAnimals]
  );
  const hasMismatchedCurrentSire = Boolean(currentSireObj && currentSireObj.sex !== 'Male');
  const hasMismatchedCurrentDam = Boolean(currentDamObj && currentDamObj.sex !== 'Female');

  // The Add form only: warn before saving when the typed breed is a variety of a herd breed.
  // The keeper can still save what they typed; resolveHerdBreedSpelling below keeps that text.
  const breedSpellingSuggestion = isEditing
    ? null
    : suggestHerdBreedForTypedVariety(speciesAnimals, breed);

  const offspringParentConstraints = useMemo(
    () =>
      initialAnimal?.id
        ? findOffspringRequiringParentSex(initialAnimal.id, speciesProfile.name, speciesAnimals)
        : { asSireOf: [], asDamOf: [] },
    [initialAnimal?.id, speciesProfile.name, speciesAnimals]
  );

  const sexChangeMismatchError = useMemo(() => {
    const parentLabels = getSpeciesParentLabels(speciesProfile);
    if (offspringParentConstraints.asSireOf.length > 0 && sex !== 'Male') {
      const sample = offspringParentConstraints.asSireOf
        .slice(0, 3)
        .map((k) => k.name)
        .join(', ');
      return `Cannot change sex to ${sex}: ${offspringParentConstraints.asSireOf.length} offspring (${sample}${
        offspringParentConstraints.asSireOf.length > 3 ? ', ...' : ''
      }) link this animal as ${parentLabels.sire}. Unlink them first or keep Male.`;
    }
    if (offspringParentConstraints.asDamOf.length > 0 && sex !== 'Female') {
      const sample = offspringParentConstraints.asDamOf
        .slice(0, 3)
        .map((k) => k.name)
        .join(', ');
      return `Cannot change sex to ${sex}: ${offspringParentConstraints.asDamOf.length} offspring (${sample}${
        offspringParentConstraints.asDamOf.length > 3 ? ', ...' : ''
      }) link this animal as ${parentLabels.dam}. Unlink them first or keep Female.`;
    }
    return null;
  }, [offspringParentConstraints, sex, speciesProfile]);

  const excludeSelfIds = useMemo(
    () => (initialAnimal?.id ? [initialAnimal.id] : []),
    [initialAnimal?.id]
  );

  const earNumberLevel = useMemo(
    () => normalizeEarNumberUniqueness(speciesProfile.earNumberUniqueness),
    [speciesProfile.earNumberUniqueness]
  );

  const earNumberCollisions = useMemo(
    () =>
      findEarNumberCollisions({
        tattoo,
        sex,
        breed,
        variety,
        species: speciesProfile.name,
        level: earNumberLevel,
        animals: speciesAnimals,
        excludeAnimalIds: excludeSelfIds,
      }),
    [tattoo, sex, breed, variety, speciesProfile.name, earNumberLevel, speciesAnimals, excludeSelfIds]
  );

  const allSameSpeciesTattooPeers = useMemo(
    () =>
      findAllSpeciesDuplicateTattooPeers({
        tattoo,
        species: speciesProfile.name,
        animals: speciesAnimals,
        excludeAnimalIds: excludeSelfIds,
      }),
    [tattoo, speciesProfile.name, speciesAnimals, excludeSelfIds]
  );

  const projectedCoi = useMemo(() => {
    if (!sireId || !damId) return null;
    return calculatePairingCoi(sireId, damId, herdById);
  }, [sireId, damId, herdById]);

  // Short keys keep the bundle budget: every caller aliases them back to the full names.
  return {
    a: herdById,
    b: cagesEnabled,
    c: cagesOccupancySummary,
    d: matchedCageEval,
    e: wasAlreadyOccupyingTargetCage,
    f: willOccupyAfterSave,
    g: liveCageCapacityWarning,
    h: archivedParentCount,
    i: sireCandidates,
    j: damCandidates,
    k: currentSireObj,
    l: currentDamObj,
    m: hasMismatchedCurrentSire,
    n: hasMismatchedCurrentDam,
    o: breedSpellingSuggestion,
    p: offspringParentConstraints,
    q: sexChangeMismatchError,
    r: excludeSelfIds,
    s: earNumberLevel,
    t: earNumberCollisions,
    u: allSameSpeciesTattooPeers,
    v: projectedCoi,
    w: genetics.speciesGeneticsSpec,
    x: genetics.speciesVarietyPresets,
    y: genetics.parsedLocusPairsByCode,
    z: genetics.liveHomozygousClearances,
    A: genetics.carrierTraitSuggestions,
    B: genetics.handleSelectVarietyPreset,
    C: genetics.applyAnimalEditorPreset,
    D: genetics.handleClearedTraitsChange,
    E: genetics.updateClearedProof,
  };
}

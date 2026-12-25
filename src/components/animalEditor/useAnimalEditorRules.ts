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
  AnimalStatus,
  BiologicalSex,
  CageLocation,
  ClearedCarrierRecord,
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
  extractHomozygousCoatClearances,
  getCarrierTraitSuggestionsForSpecies,
  normalizeCarrierTraitList,
  reconcileCarrierTraitLists,
} from '../../domain/carrierGenetics';
import {
  buildPresetGenotypeWithConfirmations,
  getGeneticsSpecForSpecies,
  getSpeciesVarietyPresets,
  parseGenotypeString,
} from '../../domain/geneticsEngine';
import {
  buildSpeciesHerdMap,
  calculatePairingCoi,
  wouldCreateCycle,
} from '../../domain/pedigreeCalculator';
import { isAppRouteEnabled } from '../../app/ModuleHider';

type AnimalEditorForm = ReturnType<typeof useAnimalEditorForm>;

export interface AnimalEditorRulesOptions {
  initialAnimal: Animal | null;
  speciesProfile: SpeciesProfile;
  speciesAnimals: Animal[];
  speciesCages: CageLocation[];
  cageLocation: string;
  status: AnimalStatus;
  archived: boolean;
  name: string;
  isEditing: boolean;
  includeArchivedParents: boolean;
  sireId: string;
  damId: string;
  sex: BiologicalSex;
  tattoo: string;
  breed: string;
  variety: string;
  genotypeRaw: string;
  confirmedCarrierOf: string[];
  suspectedCarrierOf: string[];
  clearedCarrierOf: ClearedCarrierRecord[];
  stagedPreset: AnimalEditorForm['stagedPreset'];
  setStagedPreset: AnimalEditorForm['setStagedPreset'];
  stagedPresetChecks: AnimalEditorForm['stagedPresetChecks'];
  setStagedPresetChecks: AnimalEditorForm['setStagedPresetChecks'];
  setGenotypeRaw: AnimalEditorForm['setGenotypeRaw'];
  setClearedCarrierOf: AnimalEditorForm['setClearedCarrierOf'];
  setConfirmedCarrierOf: AnimalEditorForm['setConfirmedCarrierOf'];
  setSuspectedCarrierOf: AnimalEditorForm['setSuspectedCarrierOf'];
}

export function useAnimalEditorRules({
  initialAnimal,
  speciesProfile,
  speciesAnimals,
  speciesCages,
  cageLocation,
  status,
  archived,
  name,
  isEditing,
  includeArchivedParents,
  sireId,
  damId,
  sex,
  tattoo,
  breed,
  variety,
  genotypeRaw,
  confirmedCarrierOf,
  suspectedCarrierOf,
  clearedCarrierOf,
  stagedPreset,
  setStagedPreset,
  stagedPresetChecks,
  setStagedPresetChecks,
  setGenotypeRaw,
  setClearedCarrierOf,
  setConfirmedCarrierOf,
  setSuspectedCarrierOf,
}: AnimalEditorRulesOptions) {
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

  const speciesGeneticsSpec = useMemo(
    () => getGeneticsSpecForSpecies(speciesProfile.name),
    [speciesProfile.name]
  );

  const speciesVarietyPresets = useMemo(
    () => getSpeciesVarietyPresets(speciesProfile.name),
    [speciesProfile.name]
  );

  const parsedLocusPairsByCode = useMemo(() => {
    const map = new Map<string, { allele1: string; allele2: string }>();
    if (!speciesGeneticsSpec) return map;
    for (const pair of parseGenotypeString(genotypeRaw, speciesProfile.name)) {
      map.set(pair.locus, { allele1: pair.allele1 || '_', allele2: pair.allele2 || '_' });
    }
    return map;
  }, [speciesGeneticsSpec, genotypeRaw, speciesProfile.name]);

  const liveHomozygousClearances = useMemo(
    () =>
      extractHomozygousCoatClearances({
        species: speciesProfile.name,
        genotypeRaw,
        confirmedCarrierOf,
        suspectedCarrierOf,
        clearedCarrierOf,
      }),
    [speciesProfile.name, genotypeRaw, confirmedCarrierOf, suspectedCarrierOf, clearedCarrierOf]
  );

  const carrierTraitSuggestions = useMemo(() => {
    const presetList = getCarrierTraitSuggestionsForSpecies(speciesProfile.name);
    const herdCustom: string[] = [];
    for (const a of speciesAnimals) {
      if (a.suspectedCarrierOf) herdCustom.push(...a.suspectedCarrierOf);
      if (a.confirmedCarrierOf) herdCustom.push(...a.confirmedCarrierOf);
      if (a.clearedCarrierOf) herdCustom.push(...a.clearedCarrierOf.map((c) => c.trait));
    }
    return normalizeCarrierTraitList([...presetList, ...herdCustom]);
  }, [speciesProfile.name, speciesAnimals]);

  const handleSelectVarietyPreset = (varietyName: string) => {
    if (!varietyName) return;
    const preset = speciesVarietyPresets.find((p) => p.variety === varietyName);
    if (!preset) return;
    if (preset.optionalConfirmations && preset.optionalConfirmations.length > 0) {
      setStagedPreset(preset);
      setStagedPresetChecks({});
    } else {
      setStagedPreset(null);
      setStagedPresetChecks({});
      setGenotypeRaw(preset.conservativeGenotype);
    }
  };

  const applyAnimalEditorPreset = () => {
    if (!stagedPreset) return;
    const checkedLoci = Object.entries(stagedPresetChecks)
      .filter(([, checked]) => checked)
      .map(([locus]) => locus);
    const built = buildPresetGenotypeWithConfirmations(
      stagedPreset,
      checkedLoci,
      speciesProfile.name
    );
    setGenotypeRaw(built);
    setStagedPreset(null);
    setStagedPresetChecks({});
  };

  const handleClearedTraitsChange = (nextTraits: string[]) => {
    const existingByKey = new Map(
      clearedCarrierOf.map((c) => [c.trait.trim().toLowerCase(), c])
    );
    const nextRecords: ClearedCarrierRecord[] = nextTraits.map((trait) => {
      const prev = existingByKey.get(trait.trim().toLowerCase());
      return (
        prev || {
          trait,
          proofType: 'test_bred',
          testBreedingCount: 2,
        }
      );
    });
    const reconciled = reconcileCarrierTraitLists(
      suspectedCarrierOf,
      confirmedCarrierOf,
      nextRecords,
      'cleared'
    );
    setClearedCarrierOf(reconciled.clearedCarrierOf);
    setConfirmedCarrierOf(reconciled.confirmedCarrierOf);
    setSuspectedCarrierOf(reconciled.suspectedCarrierOf);
  };

  const updateClearedProof = (
    trait: string,
    patch: Partial<Pick<ClearedCarrierRecord, 'proofType' | 'testBreedingCount'>>
  ) => {
    const lower = trait.trim().toLowerCase();
    setClearedCarrierOf((prev) =>
      prev.map((rec) =>
        rec.trait.trim().toLowerCase() === lower ? { ...rec, ...patch } : rec
      )
    );
  };

  return {
    herdById,
    cagesEnabled,
    cagesOccupancySummary,
    matchedCageEval,
    wasAlreadyOccupyingTargetCage,
    willOccupyAfterSave,
    liveCageCapacityWarning,
    archivedParentCount,
    sireCandidates,
    damCandidates,
    currentSireObj,
    currentDamObj,
    hasMismatchedCurrentSire,
    hasMismatchedCurrentDam,
    breedSpellingSuggestion,
    offspringParentConstraints,
    sexChangeMismatchError,
    excludeSelfIds,
    earNumberLevel,
    earNumberCollisions,
    allSameSpeciesTattooPeers,
    projectedCoi,
    speciesGeneticsSpec,
    speciesVarietyPresets,
    parsedLocusPairsByCode,
    liveHomozygousClearances,
    carrierTraitSuggestions,
    handleSelectVarietyPreset,
    applyAnimalEditorPreset,
    handleClearedTraitsChange,
    updateClearedProof,
  };
}

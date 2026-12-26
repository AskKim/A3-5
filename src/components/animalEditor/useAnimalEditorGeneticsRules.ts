/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The animal editor's genetics and carrier rules: genotype parsing, variety presets and carrier-trait helpers.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Split out of `useAnimalEditorRules` so the modal's main rules hook does not pull the genetics and carrier modules in.
 * The values, memorisation and handlers are unchanged; the caller maps them back to the same short keys.
 */

import { useMemo } from 'react';
import type { useAnimalEditorForm } from './useAnimalEditorForm';
import { Animal, ClearedCarrierRecord } from '../../domain/models';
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

type AnimalEditorForm = ReturnType<typeof useAnimalEditorForm>;

export interface AnimalEditorGeneticsRulesInput {
  form: AnimalEditorForm;
  speciesProfileName: string;
  speciesAnimals: Animal[];
}

export function useAnimalEditorGeneticsRules({
  form,
  speciesProfileName,
  speciesAnimals,
}: AnimalEditorGeneticsRulesInput) {
  const {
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
  } = form;

  const speciesGeneticsSpec = useMemo(
    () => getGeneticsSpecForSpecies(speciesProfileName),
    [speciesProfileName]
  );

  const speciesVarietyPresets = useMemo(
    () => getSpeciesVarietyPresets(speciesProfileName),
    [speciesProfileName]
  );

  const parsedLocusPairsByCode = useMemo(() => {
    const map = new Map<string, { allele1: string; allele2: string }>();
    if (!speciesGeneticsSpec) return map;
    for (const pair of parseGenotypeString(genotypeRaw, speciesProfileName)) {
      map.set(pair.locus, { allele1: pair.allele1 || '_', allele2: pair.allele2 || '_' });
    }
    return map;
  }, [speciesGeneticsSpec, genotypeRaw, speciesProfileName]);

  const liveHomozygousClearances = useMemo(
    () =>
      extractHomozygousCoatClearances({
        species: speciesProfileName,
        genotypeRaw,
        confirmedCarrierOf,
        suspectedCarrierOf,
        clearedCarrierOf,
      }),
    [speciesProfileName, genotypeRaw, confirmedCarrierOf, suspectedCarrierOf, clearedCarrierOf]
  );

  const carrierTraitSuggestions = useMemo(() => {
    const presetList = getCarrierTraitSuggestionsForSpecies(speciesProfileName);
    const herdCustom: string[] = [];
    for (const a of speciesAnimals) {
      if (a.suspectedCarrierOf) herdCustom.push(...a.suspectedCarrierOf);
      if (a.confirmedCarrierOf) herdCustom.push(...a.confirmedCarrierOf);
      if (a.clearedCarrierOf) herdCustom.push(...a.clearedCarrierOf.map((c) => c.trait));
    }
    return normalizeCarrierTraitList([...presetList, ...herdCustom]);
  }, [speciesProfileName, speciesAnimals]);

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
      speciesProfileName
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

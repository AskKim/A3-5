/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The animal editor's form state in one reducer — the 41 fields the form edits,
 * with the same initial values and the same setters the modal always had.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * IMP-525. The reducer is action-typed per field, so a setter still takes a plain value or an
 * updater, and every identifier keeps the name and meaning it had as `useState`. Prompt/photo state
 * and the submit lock stay in the modal: they are not form fields.
 */

import { useMemo, useReducer } from 'react';
import { getAnimalCarrierDisclosures } from '../../domain/carrierGenetics';
import { VarietyPresetDefinition } from '../../domain/geneticsEngine';
import {
  Animal,
  AnimalStatus,
  BiologicalSex,
  ClearedCarrierRecord,
  CullKind,
  doesAnimalNeedAttention,
  formatWeightInputValue,
  isAnimalArchived,
  isSameSpecies,
  normalizeCullKind,
  normalizeOwnershipType,
  normalizeRufusLevel,
  OwnershipType,
  RufusLevel,
  SpeciesProfile,
  WeightUnit,
} from '../../domain/models';

export interface AnimalEditorFormState {
  tattoo: string;
  name: string;
  breed: string;
  variety: string;
  sex: BiologicalSex;
  status: AnimalStatus;
  archived: boolean;
  needsAttention: boolean;
  includeArchivedParents: boolean;
  birthDateIso: string;
  weightInput: string;
  genotypeRaw: string;
  showLocusBuilder: boolean;
  rufusLevel: RufusLevel;
  stagedPreset: VarietyPresetDefinition | null;
  stagedPresetChecks: Record<string, boolean>;
  suspectedCarrierOf: string[];
  confirmedCarrierOf: string[];
  clearedCarrierOf: ClearedCarrierRecord[];
  registrationNumber: string;
  grandChampionNumber: string;
  legsCount: string;
  cageLocation: string;
  breederName: string;
  ownerName: string;
  ownershipType: OwnershipType;
  culled: boolean;
  cullKind: CullKind;
  cullDateIso: string;
  cullReason: string;
  deceasedDateIso: string;
  deathCause: string;
  soldDateIso: string;
  salePriceInput: string;
  purchaseCostInput: string;
  buyerName: string;
  forSale: boolean;
  askingPriceInput: string;
  saleNotes: string;
  sireId: string;
  damId: string;
  notes: string;
}

export interface AnimalEditorFormInit {
  initialAnimal: Animal | null;
  speciesProfile: SpeciesProfile;
  speciesAnimals: Animal[];
  forcedSex?: BiologicalSex;
  defaultPrefix: string;
  defaultBreederName: string;
  defaultOwnerName: string;
  preferredUnit: WeightUnit;
}

function buildIncludeArchivedParents(
  initialAnimal: Animal | null,
  speciesAnimals: Animal[]
): boolean {
  if (!initialAnimal) return false;
  const sireArch = initialAnimal.sireId
    ? isAnimalArchived(speciesAnimals.find((a) => a.id === initialAnimal.sireId))
    : false;
  const damArch = initialAnimal.damId
    ? isAnimalArchived(speciesAnimals.find((a) => a.id === initialAnimal.damId))
    : false;
  return sireArch || damArch;
}

export function buildAnimalEditorFormState(init: AnimalEditorFormInit): AnimalEditorFormState {
  const {
    initialAnimal,
    speciesProfile,
    speciesAnimals,
    forcedSex,
    defaultPrefix,
    defaultBreederName,
    defaultOwnerName,
    preferredUnit,
  } = init;
  return {
    tattoo: initialAnimal?.tattoo || '',
    name: initialAnimal?.name || (defaultPrefix ? `${defaultPrefix} ` : ''),
    breed: initialAnimal?.breed || (isSameSpecies(speciesProfile.name, 'Rabbit') ? 'New Zealand' : speciesProfile.exampleBreeds[0] || ''),
    variety: initialAnimal?.variety || '',
    sex: forcedSex || initialAnimal?.sex || 'Female',
    status: initialAnimal?.status || 'Active',
    archived: initialAnimal ? isAnimalArchived(initialAnimal) : false,
    needsAttention: initialAnimal ? doesAnimalNeedAttention(initialAnimal) : false,
    includeArchivedParents: buildIncludeArchivedParents(initialAnimal, speciesAnimals),
    birthDateIso: initialAnimal?.birthDateIso || '',
    weightInput: formatWeightInputValue(initialAnimal?.weightGrams || 0, preferredUnit),
    genotypeRaw: initialAnimal?.genotypeRaw || '',
    showLocusBuilder: false,
    rufusLevel: normalizeRufusLevel(initialAnimal?.rufusLevel),
    stagedPreset: null,
    stagedPresetChecks: {},
    suspectedCarrierOf: getAnimalCarrierDisclosures(initialAnimal).suspected,
    confirmedCarrierOf: getAnimalCarrierDisclosures(initialAnimal).confirmed,
    clearedCarrierOf: getAnimalCarrierDisclosures(initialAnimal).cleared,
    registrationNumber: initialAnimal?.registrationNumber || '',
    grandChampionNumber: initialAnimal?.grandChampionNumber || '',
    legsCount: String(initialAnimal?.legsCount || 0),
    cageLocation: initialAnimal?.cageLocation || '',
    breederName: initialAnimal?.breederName ?? defaultBreederName,
    ownerName: initialAnimal?.ownerName ?? defaultOwnerName,
    ownershipType: normalizeOwnershipType(initialAnimal?.ownershipType, 'Owned'),
    culled: Boolean(initialAnimal?.culled),
    cullKind: normalizeCullKind(initialAnimal?.cullKind),
    cullDateIso: initialAnimal?.cullDateIso || '',
    cullReason: initialAnimal?.cullReason || '',
    deceasedDateIso: initialAnimal?.deceasedDateIso || '',
    deathCause: initialAnimal?.deathCause || '',
    soldDateIso: initialAnimal?.soldDateIso || '',
    salePriceInput: initialAnimal?.salePriceCents && initialAnimal.salePriceCents > 0 ? (initialAnimal.salePriceCents / 100).toFixed(2) : '',
    purchaseCostInput: initialAnimal?.purchaseCostCents && initialAnimal.purchaseCostCents > 0 ? (initialAnimal.purchaseCostCents / 100).toFixed(2) : '',
    buyerName: initialAnimal?.buyerName || '',
    forSale: Boolean(initialAnimal?.forSale && initialAnimal.status !== 'Sold' && initialAnimal.status !== 'Deceased' && initialAnimal.status !== 'Archived' && !initialAnimal.archived),
    askingPriceInput: initialAnimal?.askingPriceCents && initialAnimal.askingPriceCents > 0 ? (initialAnimal.askingPriceCents / 100).toFixed(2) : '',
    saleNotes: initialAnimal?.saleNotes || '',
    sireId: initialAnimal?.sireId || '',
    damId: initialAnimal?.damId || '',
    notes: initialAnimal?.notes || '',
  };
}

type Setter<T> = (value: T | ((prev: T) => T)) => void;

export type AnimalEditorFormSetters = {
  setTattoo: Setter<AnimalEditorFormState['tattoo']>;
  setName: Setter<AnimalEditorFormState['name']>;
  setBreed: Setter<AnimalEditorFormState['breed']>;
  setVariety: Setter<AnimalEditorFormState['variety']>;
  setSex: Setter<AnimalEditorFormState['sex']>;
  setStatus: Setter<AnimalEditorFormState['status']>;
  setArchived: Setter<AnimalEditorFormState['archived']>;
  setNeedsAttention: Setter<AnimalEditorFormState['needsAttention']>;
  setIncludeArchivedParents: Setter<AnimalEditorFormState['includeArchivedParents']>;
  setBirthDateIso: Setter<AnimalEditorFormState['birthDateIso']>;
  setWeightInput: Setter<AnimalEditorFormState['weightInput']>;
  setGenotypeRaw: Setter<AnimalEditorFormState['genotypeRaw']>;
  setShowLocusBuilder: Setter<AnimalEditorFormState['showLocusBuilder']>;
  setRufusLevel: Setter<AnimalEditorFormState['rufusLevel']>;
  setStagedPreset: Setter<AnimalEditorFormState['stagedPreset']>;
  setStagedPresetChecks: Setter<AnimalEditorFormState['stagedPresetChecks']>;
  setSuspectedCarrierOf: Setter<AnimalEditorFormState['suspectedCarrierOf']>;
  setConfirmedCarrierOf: Setter<AnimalEditorFormState['confirmedCarrierOf']>;
  setClearedCarrierOf: Setter<AnimalEditorFormState['clearedCarrierOf']>;
  setRegistrationNumber: Setter<AnimalEditorFormState['registrationNumber']>;
  setGrandChampionNumber: Setter<AnimalEditorFormState['grandChampionNumber']>;
  setLegsCount: Setter<AnimalEditorFormState['legsCount']>;
  setCageLocation: Setter<AnimalEditorFormState['cageLocation']>;
  setBreederName: Setter<AnimalEditorFormState['breederName']>;
  setOwnerName: Setter<AnimalEditorFormState['ownerName']>;
  setOwnershipType: Setter<AnimalEditorFormState['ownershipType']>;
  setCulled: Setter<AnimalEditorFormState['culled']>;
  setCullKind: Setter<AnimalEditorFormState['cullKind']>;
  setCullDateIso: Setter<AnimalEditorFormState['cullDateIso']>;
  setCullReason: Setter<AnimalEditorFormState['cullReason']>;
  setDeceasedDateIso: Setter<AnimalEditorFormState['deceasedDateIso']>;
  setDeathCause: Setter<AnimalEditorFormState['deathCause']>;
  setSoldDateIso: Setter<AnimalEditorFormState['soldDateIso']>;
  setSalePriceInput: Setter<AnimalEditorFormState['salePriceInput']>;
  setPurchaseCostInput: Setter<AnimalEditorFormState['purchaseCostInput']>;
  setBuyerName: Setter<AnimalEditorFormState['buyerName']>;
  setForSale: Setter<AnimalEditorFormState['forSale']>;
  setAskingPriceInput: Setter<AnimalEditorFormState['askingPriceInput']>;
  setSaleNotes: Setter<AnimalEditorFormState['saleNotes']>;
  setSireId: Setter<AnimalEditorFormState['sireId']>;
  setDamId: Setter<AnimalEditorFormState['damId']>;
  setNotes: Setter<AnimalEditorFormState['notes']>;
};

type AnimalEditorFormAction = {
  [K in keyof AnimalEditorFormState]: {
    type: K;
    value: AnimalEditorFormState[K] | ((prev: AnimalEditorFormState[K]) => AnimalEditorFormState[K]);
  };
}[keyof AnimalEditorFormState];

function resolve<T>(prev: T, value: T | ((p: T) => T)): T {
  return typeof value === 'function' ? (value as (p: T) => T)(prev) : value;
}

function animalEditorFormReducer(
  state: AnimalEditorFormState,
  action: AnimalEditorFormAction
): AnimalEditorFormState {
  switch (action.type) {
    case 'tattoo':
      return { ...state, tattoo: resolve(state.tattoo, action.value) };
    case 'name':
      return { ...state, name: resolve(state.name, action.value) };
    case 'breed':
      return { ...state, breed: resolve(state.breed, action.value) };
    case 'variety':
      return { ...state, variety: resolve(state.variety, action.value) };
    case 'sex':
      return { ...state, sex: resolve(state.sex, action.value) };
    case 'status':
      return { ...state, status: resolve(state.status, action.value) };
    case 'archived':
      return { ...state, archived: resolve(state.archived, action.value) };
    case 'needsAttention':
      return { ...state, needsAttention: resolve(state.needsAttention, action.value) };
    case 'includeArchivedParents':
      return { ...state, includeArchivedParents: resolve(state.includeArchivedParents, action.value) };
    case 'birthDateIso':
      return { ...state, birthDateIso: resolve(state.birthDateIso, action.value) };
    case 'weightInput':
      return { ...state, weightInput: resolve(state.weightInput, action.value) };
    case 'genotypeRaw':
      return { ...state, genotypeRaw: resolve(state.genotypeRaw, action.value) };
    case 'showLocusBuilder':
      return { ...state, showLocusBuilder: resolve(state.showLocusBuilder, action.value) };
    case 'rufusLevel':
      return { ...state, rufusLevel: resolve(state.rufusLevel, action.value) };
    case 'stagedPreset':
      return { ...state, stagedPreset: resolve(state.stagedPreset, action.value) };
    case 'stagedPresetChecks':
      return { ...state, stagedPresetChecks: resolve(state.stagedPresetChecks, action.value) };
    case 'suspectedCarrierOf':
      return { ...state, suspectedCarrierOf: resolve(state.suspectedCarrierOf, action.value) };
    case 'confirmedCarrierOf':
      return { ...state, confirmedCarrierOf: resolve(state.confirmedCarrierOf, action.value) };
    case 'clearedCarrierOf':
      return { ...state, clearedCarrierOf: resolve(state.clearedCarrierOf, action.value) };
    case 'registrationNumber':
      return { ...state, registrationNumber: resolve(state.registrationNumber, action.value) };
    case 'grandChampionNumber':
      return { ...state, grandChampionNumber: resolve(state.grandChampionNumber, action.value) };
    case 'legsCount':
      return { ...state, legsCount: resolve(state.legsCount, action.value) };
    case 'cageLocation':
      return { ...state, cageLocation: resolve(state.cageLocation, action.value) };
    case 'breederName':
      return { ...state, breederName: resolve(state.breederName, action.value) };
    case 'ownerName':
      return { ...state, ownerName: resolve(state.ownerName, action.value) };
    case 'ownershipType':
      return { ...state, ownershipType: resolve(state.ownershipType, action.value) };
    case 'culled':
      return { ...state, culled: resolve(state.culled, action.value) };
    case 'cullKind':
      return { ...state, cullKind: resolve(state.cullKind, action.value) };
    case 'cullDateIso':
      return { ...state, cullDateIso: resolve(state.cullDateIso, action.value) };
    case 'cullReason':
      return { ...state, cullReason: resolve(state.cullReason, action.value) };
    case 'deceasedDateIso':
      return { ...state, deceasedDateIso: resolve(state.deceasedDateIso, action.value) };
    case 'deathCause':
      return { ...state, deathCause: resolve(state.deathCause, action.value) };
    case 'soldDateIso':
      return { ...state, soldDateIso: resolve(state.soldDateIso, action.value) };
    case 'salePriceInput':
      return { ...state, salePriceInput: resolve(state.salePriceInput, action.value) };
    case 'purchaseCostInput':
      return { ...state, purchaseCostInput: resolve(state.purchaseCostInput, action.value) };
    case 'buyerName':
      return { ...state, buyerName: resolve(state.buyerName, action.value) };
    case 'forSale':
      return { ...state, forSale: resolve(state.forSale, action.value) };
    case 'askingPriceInput':
      return { ...state, askingPriceInput: resolve(state.askingPriceInput, action.value) };
    case 'saleNotes':
      return { ...state, saleNotes: resolve(state.saleNotes, action.value) };
    case 'sireId':
      return { ...state, sireId: resolve(state.sireId, action.value) };
    case 'damId':
      return { ...state, damId: resolve(state.damId, action.value) };
    case 'notes':
      return { ...state, notes: resolve(state.notes, action.value) };
  }
}

export function useAnimalEditorForm(init: AnimalEditorFormInit): AnimalEditorFormState & AnimalEditorFormSetters {
  const [state, dispatch] = useReducer(
    animalEditorFormReducer,
    init,
    buildAnimalEditorFormState
  );
  const setters = useMemo<AnimalEditorFormSetters>(
    () => ({
    setTattoo: (value) => dispatch({ type: 'tattoo', value }),
    setName: (value) => dispatch({ type: 'name', value }),
    setBreed: (value) => dispatch({ type: 'breed', value }),
    setVariety: (value) => dispatch({ type: 'variety', value }),
    setSex: (value) => dispatch({ type: 'sex', value }),
    setStatus: (value) => dispatch({ type: 'status', value }),
    setArchived: (value) => dispatch({ type: 'archived', value }),
    setNeedsAttention: (value) => dispatch({ type: 'needsAttention', value }),
    setIncludeArchivedParents: (value) => dispatch({ type: 'includeArchivedParents', value }),
    setBirthDateIso: (value) => dispatch({ type: 'birthDateIso', value }),
    setWeightInput: (value) => dispatch({ type: 'weightInput', value }),
    setGenotypeRaw: (value) => dispatch({ type: 'genotypeRaw', value }),
    setShowLocusBuilder: (value) => dispatch({ type: 'showLocusBuilder', value }),
    setRufusLevel: (value) => dispatch({ type: 'rufusLevel', value }),
    setStagedPreset: (value) => dispatch({ type: 'stagedPreset', value }),
    setStagedPresetChecks: (value) => dispatch({ type: 'stagedPresetChecks', value }),
    setSuspectedCarrierOf: (value) => dispatch({ type: 'suspectedCarrierOf', value }),
    setConfirmedCarrierOf: (value) => dispatch({ type: 'confirmedCarrierOf', value }),
    setClearedCarrierOf: (value) => dispatch({ type: 'clearedCarrierOf', value }),
    setRegistrationNumber: (value) => dispatch({ type: 'registrationNumber', value }),
    setGrandChampionNumber: (value) => dispatch({ type: 'grandChampionNumber', value }),
    setLegsCount: (value) => dispatch({ type: 'legsCount', value }),
    setCageLocation: (value) => dispatch({ type: 'cageLocation', value }),
    setBreederName: (value) => dispatch({ type: 'breederName', value }),
    setOwnerName: (value) => dispatch({ type: 'ownerName', value }),
    setOwnershipType: (value) => dispatch({ type: 'ownershipType', value }),
    setCulled: (value) => dispatch({ type: 'culled', value }),
    setCullKind: (value) => dispatch({ type: 'cullKind', value }),
    setCullDateIso: (value) => dispatch({ type: 'cullDateIso', value }),
    setCullReason: (value) => dispatch({ type: 'cullReason', value }),
    setDeceasedDateIso: (value) => dispatch({ type: 'deceasedDateIso', value }),
    setDeathCause: (value) => dispatch({ type: 'deathCause', value }),
    setSoldDateIso: (value) => dispatch({ type: 'soldDateIso', value }),
    setSalePriceInput: (value) => dispatch({ type: 'salePriceInput', value }),
    setPurchaseCostInput: (value) => dispatch({ type: 'purchaseCostInput', value }),
    setBuyerName: (value) => dispatch({ type: 'buyerName', value }),
    setForSale: (value) => dispatch({ type: 'forSale', value }),
    setAskingPriceInput: (value) => dispatch({ type: 'askingPriceInput', value }),
    setSaleNotes: (value) => dispatch({ type: 'saleNotes', value }),
    setSireId: (value) => dispatch({ type: 'sireId', value }),
    setDamId: (value) => dispatch({ type: 'damId', value }),
    setNotes: (value) => dispatch({ type: 'notes', value }),
    }),
    [dispatch]
  );
  return { ...state, ...setters };
}


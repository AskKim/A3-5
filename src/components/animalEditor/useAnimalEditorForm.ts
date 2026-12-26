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
import { resolveStateUpdate as resolve } from '@utils/browserUiHelpers';
import { getAnimalCarrierDisclosures } from '../../domain/carrierGenetics';
import { VarietyPresetDefinition } from '../../domain/geneticsEngine';
import {
  Animal,
  AnimalStatus,
  BiologicalSex,
  ClearedCarrierRecord,
  CullKind,
  doesAnimalNeedAttention,
  isAnimalArchived,
  normalizeCullKind,
  normalizeOwnershipType,
  normalizeRufusLevel,
  OwnershipType,
  RufusLevel,
  SpeciesProfile,
  WeightUnit,
} from '../../domain/models';
import { formatWeightInputValue } from '../../domain/models/weightInput';

interface AnimalEditorFormState {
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

interface AnimalEditorFormInit {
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
    breed: initialAnimal?.breed || '',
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

type AnimalEditorFormSetters = {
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

type AnimalEditorFormFieldValue<K extends keyof AnimalEditorFormState> = Extract<
  AnimalEditorFormAction,
  { type: K }
>['value'];

type AnimalEditorFormHandlerMap = {
  [K in keyof AnimalEditorFormState]: (
    state: AnimalEditorFormState,
    value: AnimalEditorFormFieldValue<K>
  ) => AnimalEditorFormState;
};

function applyTattoo(state: AnimalEditorFormState, value: AnimalEditorFormFieldValue<'tattoo'>): AnimalEditorFormState {
  return { ...state, tattoo: resolve(state.tattoo, value) };
}
function applyName(state: AnimalEditorFormState, value: AnimalEditorFormFieldValue<'name'>): AnimalEditorFormState {
  return { ...state, name: resolve(state.name, value) };
}
function applyBreed(state: AnimalEditorFormState, value: AnimalEditorFormFieldValue<'breed'>): AnimalEditorFormState {
  return { ...state, breed: resolve(state.breed, value) };
}
function applyVariety(state: AnimalEditorFormState, value: AnimalEditorFormFieldValue<'variety'>): AnimalEditorFormState {
  return { ...state, variety: resolve(state.variety, value) };
}
function applySex(state: AnimalEditorFormState, value: AnimalEditorFormFieldValue<'sex'>): AnimalEditorFormState {
  return { ...state, sex: resolve(state.sex, value) };
}
function applyStatus(state: AnimalEditorFormState, value: AnimalEditorFormFieldValue<'status'>): AnimalEditorFormState {
  return { ...state, status: resolve(state.status, value) };
}
function applyArchived(state: AnimalEditorFormState, value: AnimalEditorFormFieldValue<'archived'>): AnimalEditorFormState {
  return { ...state, archived: resolve(state.archived, value) };
}
function applyNeedsAttention(state: AnimalEditorFormState, value: AnimalEditorFormFieldValue<'needsAttention'>): AnimalEditorFormState {
  return { ...state, needsAttention: resolve(state.needsAttention, value) };
}
function applyIncludeArchivedParents(state: AnimalEditorFormState, value: AnimalEditorFormFieldValue<'includeArchivedParents'>): AnimalEditorFormState {
  return { ...state, includeArchivedParents: resolve(state.includeArchivedParents, value) };
}
function applyBirthDateIso(state: AnimalEditorFormState, value: AnimalEditorFormFieldValue<'birthDateIso'>): AnimalEditorFormState {
  return { ...state, birthDateIso: resolve(state.birthDateIso, value) };
}
function applyWeightInput(state: AnimalEditorFormState, value: AnimalEditorFormFieldValue<'weightInput'>): AnimalEditorFormState {
  return { ...state, weightInput: resolve(state.weightInput, value) };
}
function applyGenotypeRaw(state: AnimalEditorFormState, value: AnimalEditorFormFieldValue<'genotypeRaw'>): AnimalEditorFormState {
  return { ...state, genotypeRaw: resolve(state.genotypeRaw, value) };
}
function applyShowLocusBuilder(state: AnimalEditorFormState, value: AnimalEditorFormFieldValue<'showLocusBuilder'>): AnimalEditorFormState {
  return { ...state, showLocusBuilder: resolve(state.showLocusBuilder, value) };
}
function applyRufusLevel(state: AnimalEditorFormState, value: AnimalEditorFormFieldValue<'rufusLevel'>): AnimalEditorFormState {
  return { ...state, rufusLevel: resolve(state.rufusLevel, value) };
}
function applyStagedPreset(state: AnimalEditorFormState, value: AnimalEditorFormFieldValue<'stagedPreset'>): AnimalEditorFormState {
  return { ...state, stagedPreset: resolve(state.stagedPreset, value) };
}
function applyStagedPresetChecks(state: AnimalEditorFormState, value: AnimalEditorFormFieldValue<'stagedPresetChecks'>): AnimalEditorFormState {
  return { ...state, stagedPresetChecks: resolve(state.stagedPresetChecks, value) };
}
function applySuspectedCarrierOf(state: AnimalEditorFormState, value: AnimalEditorFormFieldValue<'suspectedCarrierOf'>): AnimalEditorFormState {
  return { ...state, suspectedCarrierOf: resolve(state.suspectedCarrierOf, value) };
}
function applyConfirmedCarrierOf(state: AnimalEditorFormState, value: AnimalEditorFormFieldValue<'confirmedCarrierOf'>): AnimalEditorFormState {
  return { ...state, confirmedCarrierOf: resolve(state.confirmedCarrierOf, value) };
}
function applyClearedCarrierOf(state: AnimalEditorFormState, value: AnimalEditorFormFieldValue<'clearedCarrierOf'>): AnimalEditorFormState {
  return { ...state, clearedCarrierOf: resolve(state.clearedCarrierOf, value) };
}
function applyRegistrationNumber(state: AnimalEditorFormState, value: AnimalEditorFormFieldValue<'registrationNumber'>): AnimalEditorFormState {
  return { ...state, registrationNumber: resolve(state.registrationNumber, value) };
}
function applyGrandChampionNumber(state: AnimalEditorFormState, value: AnimalEditorFormFieldValue<'grandChampionNumber'>): AnimalEditorFormState {
  return { ...state, grandChampionNumber: resolve(state.grandChampionNumber, value) };
}
function applyLegsCount(state: AnimalEditorFormState, value: AnimalEditorFormFieldValue<'legsCount'>): AnimalEditorFormState {
  return { ...state, legsCount: resolve(state.legsCount, value) };
}
function applyCageLocation(state: AnimalEditorFormState, value: AnimalEditorFormFieldValue<'cageLocation'>): AnimalEditorFormState {
  return { ...state, cageLocation: resolve(state.cageLocation, value) };
}
function applyBreederName(state: AnimalEditorFormState, value: AnimalEditorFormFieldValue<'breederName'>): AnimalEditorFormState {
  return { ...state, breederName: resolve(state.breederName, value) };
}
function applyOwnerName(state: AnimalEditorFormState, value: AnimalEditorFormFieldValue<'ownerName'>): AnimalEditorFormState {
  return { ...state, ownerName: resolve(state.ownerName, value) };
}
function applyOwnershipType(state: AnimalEditorFormState, value: AnimalEditorFormFieldValue<'ownershipType'>): AnimalEditorFormState {
  return { ...state, ownershipType: resolve(state.ownershipType, value) };
}
function applyCulled(state: AnimalEditorFormState, value: AnimalEditorFormFieldValue<'culled'>): AnimalEditorFormState {
  return { ...state, culled: resolve(state.culled, value) };
}
function applyCullKind(state: AnimalEditorFormState, value: AnimalEditorFormFieldValue<'cullKind'>): AnimalEditorFormState {
  return { ...state, cullKind: resolve(state.cullKind, value) };
}
function applyCullDateIso(state: AnimalEditorFormState, value: AnimalEditorFormFieldValue<'cullDateIso'>): AnimalEditorFormState {
  return { ...state, cullDateIso: resolve(state.cullDateIso, value) };
}
function applyCullReason(state: AnimalEditorFormState, value: AnimalEditorFormFieldValue<'cullReason'>): AnimalEditorFormState {
  return { ...state, cullReason: resolve(state.cullReason, value) };
}
function applyDeceasedDateIso(state: AnimalEditorFormState, value: AnimalEditorFormFieldValue<'deceasedDateIso'>): AnimalEditorFormState {
  return { ...state, deceasedDateIso: resolve(state.deceasedDateIso, value) };
}
function applyDeathCause(state: AnimalEditorFormState, value: AnimalEditorFormFieldValue<'deathCause'>): AnimalEditorFormState {
  return { ...state, deathCause: resolve(state.deathCause, value) };
}
function applySoldDateIso(state: AnimalEditorFormState, value: AnimalEditorFormFieldValue<'soldDateIso'>): AnimalEditorFormState {
  return { ...state, soldDateIso: resolve(state.soldDateIso, value) };
}
function applySalePriceInput(state: AnimalEditorFormState, value: AnimalEditorFormFieldValue<'salePriceInput'>): AnimalEditorFormState {
  return { ...state, salePriceInput: resolve(state.salePriceInput, value) };
}
function applyPurchaseCostInput(state: AnimalEditorFormState, value: AnimalEditorFormFieldValue<'purchaseCostInput'>): AnimalEditorFormState {
  return { ...state, purchaseCostInput: resolve(state.purchaseCostInput, value) };
}
function applyBuyerName(state: AnimalEditorFormState, value: AnimalEditorFormFieldValue<'buyerName'>): AnimalEditorFormState {
  return { ...state, buyerName: resolve(state.buyerName, value) };
}
function applyForSale(state: AnimalEditorFormState, value: AnimalEditorFormFieldValue<'forSale'>): AnimalEditorFormState {
  return { ...state, forSale: resolve(state.forSale, value) };
}
function applyAskingPriceInput(state: AnimalEditorFormState, value: AnimalEditorFormFieldValue<'askingPriceInput'>): AnimalEditorFormState {
  return { ...state, askingPriceInput: resolve(state.askingPriceInput, value) };
}
function applySaleNotes(state: AnimalEditorFormState, value: AnimalEditorFormFieldValue<'saleNotes'>): AnimalEditorFormState {
  return { ...state, saleNotes: resolve(state.saleNotes, value) };
}
function applySireId(state: AnimalEditorFormState, value: AnimalEditorFormFieldValue<'sireId'>): AnimalEditorFormState {
  return { ...state, sireId: resolve(state.sireId, value) };
}
function applyDamId(state: AnimalEditorFormState, value: AnimalEditorFormFieldValue<'damId'>): AnimalEditorFormState {
  return { ...state, damId: resolve(state.damId, value) };
}
function applyNotes(state: AnimalEditorFormState, value: AnimalEditorFormFieldValue<'notes'>): AnimalEditorFormState {
  return { ...state, notes: resolve(state.notes, value) };
}

const animalEditorFormHandlers: AnimalEditorFormHandlerMap = {
  tattoo: applyTattoo,
  name: applyName,
  breed: applyBreed,
  variety: applyVariety,
  sex: applySex,
  status: applyStatus,
  archived: applyArchived,
  needsAttention: applyNeedsAttention,
  includeArchivedParents: applyIncludeArchivedParents,
  birthDateIso: applyBirthDateIso,
  weightInput: applyWeightInput,
  genotypeRaw: applyGenotypeRaw,
  showLocusBuilder: applyShowLocusBuilder,
  rufusLevel: applyRufusLevel,
  stagedPreset: applyStagedPreset,
  stagedPresetChecks: applyStagedPresetChecks,
  suspectedCarrierOf: applySuspectedCarrierOf,
  confirmedCarrierOf: applyConfirmedCarrierOf,
  clearedCarrierOf: applyClearedCarrierOf,
  registrationNumber: applyRegistrationNumber,
  grandChampionNumber: applyGrandChampionNumber,
  legsCount: applyLegsCount,
  cageLocation: applyCageLocation,
  breederName: applyBreederName,
  ownerName: applyOwnerName,
  ownershipType: applyOwnershipType,
  culled: applyCulled,
  cullKind: applyCullKind,
  cullDateIso: applyCullDateIso,
  cullReason: applyCullReason,
  deceasedDateIso: applyDeceasedDateIso,
  deathCause: applyDeathCause,
  soldDateIso: applySoldDateIso,
  salePriceInput: applySalePriceInput,
  purchaseCostInput: applyPurchaseCostInput,
  buyerName: applyBuyerName,
  forSale: applyForSale,
  askingPriceInput: applyAskingPriceInput,
  saleNotes: applySaleNotes,
  sireId: applySireId,
  damId: applyDamId,
  notes: applyNotes,
};

function animalEditorFormReducer(
  state: AnimalEditorFormState,
  action: AnimalEditorFormAction
): AnimalEditorFormState {
  const handler = animalEditorFormHandlers[action.type] as (
    state: AnimalEditorFormState,
    value: AnimalEditorFormAction['value']
  ) => AnimalEditorFormState;
  return handler(state, action.value);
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


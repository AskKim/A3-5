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

type AnimalEditorFormHandler<K extends keyof AnimalEditorFormState> = (
  state: AnimalEditorFormState,
  action: Extract<AnimalEditorFormAction, { type: K }>
) => AnimalEditorFormState;

function applyAnimalEditorFormTattoo(
  state: AnimalEditorFormState,
  action: Extract<AnimalEditorFormAction, { type: 'tattoo' }>
): AnimalEditorFormState {
  return { ...state, tattoo: resolve(state.tattoo, action.value) };
}

function applyAnimalEditorFormName(
  state: AnimalEditorFormState,
  action: Extract<AnimalEditorFormAction, { type: 'name' }>
): AnimalEditorFormState {
  return { ...state, name: resolve(state.name, action.value) };
}

function applyAnimalEditorFormBreed(
  state: AnimalEditorFormState,
  action: Extract<AnimalEditorFormAction, { type: 'breed' }>
): AnimalEditorFormState {
  return { ...state, breed: resolve(state.breed, action.value) };
}

function applyAnimalEditorFormVariety(
  state: AnimalEditorFormState,
  action: Extract<AnimalEditorFormAction, { type: 'variety' }>
): AnimalEditorFormState {
  return { ...state, variety: resolve(state.variety, action.value) };
}

function applyAnimalEditorFormSex(
  state: AnimalEditorFormState,
  action: Extract<AnimalEditorFormAction, { type: 'sex' }>
): AnimalEditorFormState {
  return { ...state, sex: resolve(state.sex, action.value) };
}

function applyAnimalEditorFormStatus(
  state: AnimalEditorFormState,
  action: Extract<AnimalEditorFormAction, { type: 'status' }>
): AnimalEditorFormState {
  return { ...state, status: resolve(state.status, action.value) };
}

function applyAnimalEditorFormArchived(
  state: AnimalEditorFormState,
  action: Extract<AnimalEditorFormAction, { type: 'archived' }>
): AnimalEditorFormState {
  return { ...state, archived: resolve(state.archived, action.value) };
}

function applyAnimalEditorFormNeedsAttention(
  state: AnimalEditorFormState,
  action: Extract<AnimalEditorFormAction, { type: 'needsAttention' }>
): AnimalEditorFormState {
  return { ...state, needsAttention: resolve(state.needsAttention, action.value) };
}

function applyAnimalEditorFormIncludeArchivedParents(
  state: AnimalEditorFormState,
  action: Extract<AnimalEditorFormAction, { type: 'includeArchivedParents' }>
): AnimalEditorFormState {
  return { ...state, includeArchivedParents: resolve(state.includeArchivedParents, action.value) };
}

function applyAnimalEditorFormBirthDateIso(
  state: AnimalEditorFormState,
  action: Extract<AnimalEditorFormAction, { type: 'birthDateIso' }>
): AnimalEditorFormState {
  return { ...state, birthDateIso: resolve(state.birthDateIso, action.value) };
}

function applyAnimalEditorFormWeightInput(
  state: AnimalEditorFormState,
  action: Extract<AnimalEditorFormAction, { type: 'weightInput' }>
): AnimalEditorFormState {
  return { ...state, weightInput: resolve(state.weightInput, action.value) };
}

function applyAnimalEditorFormGenotypeRaw(
  state: AnimalEditorFormState,
  action: Extract<AnimalEditorFormAction, { type: 'genotypeRaw' }>
): AnimalEditorFormState {
  return { ...state, genotypeRaw: resolve(state.genotypeRaw, action.value) };
}

function applyAnimalEditorFormShowLocusBuilder(
  state: AnimalEditorFormState,
  action: Extract<AnimalEditorFormAction, { type: 'showLocusBuilder' }>
): AnimalEditorFormState {
  return { ...state, showLocusBuilder: resolve(state.showLocusBuilder, action.value) };
}

function applyAnimalEditorFormRufusLevel(
  state: AnimalEditorFormState,
  action: Extract<AnimalEditorFormAction, { type: 'rufusLevel' }>
): AnimalEditorFormState {
  return { ...state, rufusLevel: resolve(state.rufusLevel, action.value) };
}

function applyAnimalEditorFormStagedPreset(
  state: AnimalEditorFormState,
  action: Extract<AnimalEditorFormAction, { type: 'stagedPreset' }>
): AnimalEditorFormState {
  return { ...state, stagedPreset: resolve(state.stagedPreset, action.value) };
}

function applyAnimalEditorFormStagedPresetChecks(
  state: AnimalEditorFormState,
  action: Extract<AnimalEditorFormAction, { type: 'stagedPresetChecks' }>
): AnimalEditorFormState {
  return { ...state, stagedPresetChecks: resolve(state.stagedPresetChecks, action.value) };
}

function applyAnimalEditorFormSuspectedCarrierOf(
  state: AnimalEditorFormState,
  action: Extract<AnimalEditorFormAction, { type: 'suspectedCarrierOf' }>
): AnimalEditorFormState {
  return { ...state, suspectedCarrierOf: resolve(state.suspectedCarrierOf, action.value) };
}

function applyAnimalEditorFormConfirmedCarrierOf(
  state: AnimalEditorFormState,
  action: Extract<AnimalEditorFormAction, { type: 'confirmedCarrierOf' }>
): AnimalEditorFormState {
  return { ...state, confirmedCarrierOf: resolve(state.confirmedCarrierOf, action.value) };
}

function applyAnimalEditorFormClearedCarrierOf(
  state: AnimalEditorFormState,
  action: Extract<AnimalEditorFormAction, { type: 'clearedCarrierOf' }>
): AnimalEditorFormState {
  return { ...state, clearedCarrierOf: resolve(state.clearedCarrierOf, action.value) };
}

function applyAnimalEditorFormRegistrationNumber(
  state: AnimalEditorFormState,
  action: Extract<AnimalEditorFormAction, { type: 'registrationNumber' }>
): AnimalEditorFormState {
  return { ...state, registrationNumber: resolve(state.registrationNumber, action.value) };
}

function applyAnimalEditorFormGrandChampionNumber(
  state: AnimalEditorFormState,
  action: Extract<AnimalEditorFormAction, { type: 'grandChampionNumber' }>
): AnimalEditorFormState {
  return { ...state, grandChampionNumber: resolve(state.grandChampionNumber, action.value) };
}

function applyAnimalEditorFormLegsCount(
  state: AnimalEditorFormState,
  action: Extract<AnimalEditorFormAction, { type: 'legsCount' }>
): AnimalEditorFormState {
  return { ...state, legsCount: resolve(state.legsCount, action.value) };
}

function applyAnimalEditorFormCageLocation(
  state: AnimalEditorFormState,
  action: Extract<AnimalEditorFormAction, { type: 'cageLocation' }>
): AnimalEditorFormState {
  return { ...state, cageLocation: resolve(state.cageLocation, action.value) };
}

function applyAnimalEditorFormBreederName(
  state: AnimalEditorFormState,
  action: Extract<AnimalEditorFormAction, { type: 'breederName' }>
): AnimalEditorFormState {
  return { ...state, breederName: resolve(state.breederName, action.value) };
}

function applyAnimalEditorFormOwnerName(
  state: AnimalEditorFormState,
  action: Extract<AnimalEditorFormAction, { type: 'ownerName' }>
): AnimalEditorFormState {
  return { ...state, ownerName: resolve(state.ownerName, action.value) };
}

function applyAnimalEditorFormOwnershipType(
  state: AnimalEditorFormState,
  action: Extract<AnimalEditorFormAction, { type: 'ownershipType' }>
): AnimalEditorFormState {
  return { ...state, ownershipType: resolve(state.ownershipType, action.value) };
}

function applyAnimalEditorFormCulled(
  state: AnimalEditorFormState,
  action: Extract<AnimalEditorFormAction, { type: 'culled' }>
): AnimalEditorFormState {
  return { ...state, culled: resolve(state.culled, action.value) };
}

function applyAnimalEditorFormCullKind(
  state: AnimalEditorFormState,
  action: Extract<AnimalEditorFormAction, { type: 'cullKind' }>
): AnimalEditorFormState {
  return { ...state, cullKind: resolve(state.cullKind, action.value) };
}

function applyAnimalEditorFormCullDateIso(
  state: AnimalEditorFormState,
  action: Extract<AnimalEditorFormAction, { type: 'cullDateIso' }>
): AnimalEditorFormState {
  return { ...state, cullDateIso: resolve(state.cullDateIso, action.value) };
}

function applyAnimalEditorFormCullReason(
  state: AnimalEditorFormState,
  action: Extract<AnimalEditorFormAction, { type: 'cullReason' }>
): AnimalEditorFormState {
  return { ...state, cullReason: resolve(state.cullReason, action.value) };
}

function applyAnimalEditorFormDeceasedDateIso(
  state: AnimalEditorFormState,
  action: Extract<AnimalEditorFormAction, { type: 'deceasedDateIso' }>
): AnimalEditorFormState {
  return { ...state, deceasedDateIso: resolve(state.deceasedDateIso, action.value) };
}

function applyAnimalEditorFormDeathCause(
  state: AnimalEditorFormState,
  action: Extract<AnimalEditorFormAction, { type: 'deathCause' }>
): AnimalEditorFormState {
  return { ...state, deathCause: resolve(state.deathCause, action.value) };
}

function applyAnimalEditorFormSoldDateIso(
  state: AnimalEditorFormState,
  action: Extract<AnimalEditorFormAction, { type: 'soldDateIso' }>
): AnimalEditorFormState {
  return { ...state, soldDateIso: resolve(state.soldDateIso, action.value) };
}

function applyAnimalEditorFormSalePriceInput(
  state: AnimalEditorFormState,
  action: Extract<AnimalEditorFormAction, { type: 'salePriceInput' }>
): AnimalEditorFormState {
  return { ...state, salePriceInput: resolve(state.salePriceInput, action.value) };
}

function applyAnimalEditorFormPurchaseCostInput(
  state: AnimalEditorFormState,
  action: Extract<AnimalEditorFormAction, { type: 'purchaseCostInput' }>
): AnimalEditorFormState {
  return { ...state, purchaseCostInput: resolve(state.purchaseCostInput, action.value) };
}

function applyAnimalEditorFormBuyerName(
  state: AnimalEditorFormState,
  action: Extract<AnimalEditorFormAction, { type: 'buyerName' }>
): AnimalEditorFormState {
  return { ...state, buyerName: resolve(state.buyerName, action.value) };
}

function applyAnimalEditorFormForSale(
  state: AnimalEditorFormState,
  action: Extract<AnimalEditorFormAction, { type: 'forSale' }>
): AnimalEditorFormState {
  return { ...state, forSale: resolve(state.forSale, action.value) };
}

function applyAnimalEditorFormAskingPriceInput(
  state: AnimalEditorFormState,
  action: Extract<AnimalEditorFormAction, { type: 'askingPriceInput' }>
): AnimalEditorFormState {
  return { ...state, askingPriceInput: resolve(state.askingPriceInput, action.value) };
}

function applyAnimalEditorFormSaleNotes(
  state: AnimalEditorFormState,
  action: Extract<AnimalEditorFormAction, { type: 'saleNotes' }>
): AnimalEditorFormState {
  return { ...state, saleNotes: resolve(state.saleNotes, action.value) };
}

function applyAnimalEditorFormSireId(
  state: AnimalEditorFormState,
  action: Extract<AnimalEditorFormAction, { type: 'sireId' }>
): AnimalEditorFormState {
  return { ...state, sireId: resolve(state.sireId, action.value) };
}

function applyAnimalEditorFormDamId(
  state: AnimalEditorFormState,
  action: Extract<AnimalEditorFormAction, { type: 'damId' }>
): AnimalEditorFormState {
  return { ...state, damId: resolve(state.damId, action.value) };
}

function applyAnimalEditorFormNotes(
  state: AnimalEditorFormState,
  action: Extract<AnimalEditorFormAction, { type: 'notes' }>
): AnimalEditorFormState {
  return { ...state, notes: resolve(state.notes, action.value) };
}

const ANIMAL_EDITOR_FORM_HANDLERS: {
  [K in keyof AnimalEditorFormState]: AnimalEditorFormHandler<K>;
} = {
  tattoo: applyAnimalEditorFormTattoo,
  name: applyAnimalEditorFormName,
  breed: applyAnimalEditorFormBreed,
  variety: applyAnimalEditorFormVariety,
  sex: applyAnimalEditorFormSex,
  status: applyAnimalEditorFormStatus,
  archived: applyAnimalEditorFormArchived,
  needsAttention: applyAnimalEditorFormNeedsAttention,
  includeArchivedParents: applyAnimalEditorFormIncludeArchivedParents,
  birthDateIso: applyAnimalEditorFormBirthDateIso,
  weightInput: applyAnimalEditorFormWeightInput,
  genotypeRaw: applyAnimalEditorFormGenotypeRaw,
  showLocusBuilder: applyAnimalEditorFormShowLocusBuilder,
  rufusLevel: applyAnimalEditorFormRufusLevel,
  stagedPreset: applyAnimalEditorFormStagedPreset,
  stagedPresetChecks: applyAnimalEditorFormStagedPresetChecks,
  suspectedCarrierOf: applyAnimalEditorFormSuspectedCarrierOf,
  confirmedCarrierOf: applyAnimalEditorFormConfirmedCarrierOf,
  clearedCarrierOf: applyAnimalEditorFormClearedCarrierOf,
  registrationNumber: applyAnimalEditorFormRegistrationNumber,
  grandChampionNumber: applyAnimalEditorFormGrandChampionNumber,
  legsCount: applyAnimalEditorFormLegsCount,
  cageLocation: applyAnimalEditorFormCageLocation,
  breederName: applyAnimalEditorFormBreederName,
  ownerName: applyAnimalEditorFormOwnerName,
  ownershipType: applyAnimalEditorFormOwnershipType,
  culled: applyAnimalEditorFormCulled,
  cullKind: applyAnimalEditorFormCullKind,
  cullDateIso: applyAnimalEditorFormCullDateIso,
  cullReason: applyAnimalEditorFormCullReason,
  deceasedDateIso: applyAnimalEditorFormDeceasedDateIso,
  deathCause: applyAnimalEditorFormDeathCause,
  soldDateIso: applyAnimalEditorFormSoldDateIso,
  salePriceInput: applyAnimalEditorFormSalePriceInput,
  purchaseCostInput: applyAnimalEditorFormPurchaseCostInput,
  buyerName: applyAnimalEditorFormBuyerName,
  forSale: applyAnimalEditorFormForSale,
  askingPriceInput: applyAnimalEditorFormAskingPriceInput,
  saleNotes: applyAnimalEditorFormSaleNotes,
  sireId: applyAnimalEditorFormSireId,
  damId: applyAnimalEditorFormDamId,
  notes: applyAnimalEditorFormNotes,
};

function runAnimalEditorFormHandler<K extends keyof AnimalEditorFormState>(
  state: AnimalEditorFormState,
  action: Extract<AnimalEditorFormAction, { type: K }>
): AnimalEditorFormState {
  const handler: AnimalEditorFormHandler<K> = ANIMAL_EDITOR_FORM_HANDLERS[action.type];
  return handler(state, action);
}

function animalEditorFormReducer(
  state: AnimalEditorFormState,
  action: AnimalEditorFormAction
): AnimalEditorFormState {
  return runAnimalEditorFormHandler(state, action);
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


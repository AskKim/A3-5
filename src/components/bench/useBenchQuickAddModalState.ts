
import React, { useDeferredValue, useEffect, useId, useMemo, useRef, useState } from 'react';
import { Check, Plus, Sparkles, X } from 'lucide-react';
import type { AnimalSaveDraft } from '../../domain/animalConflicts';
import {
  formatReadableDate,
  formatSexForSpecies,
  getSpeciesIdentifierLabels,
  getSpeciesParentLabels,
  isSameSpecies,
  YMD_DATE,
  collectSampleManagedAnimalIds,
  type Animal,
  type BiologicalSex,
  type BreedingRecord,
  type CageLocation,
  type SpeciesProfile,
  type WeightUnit,
} from '../../domain/models';
import { buildLittermateDraft } from '../../domain/cloneLittermateDraft';
import {
  getWeightInputError,
  getWeightInputMeta,
  parseWeightInputToGrams,
} from '../../domain/models/weightInput';
import { WeightField } from '../WeightUnitSelect';
import { useAsyncSubmitLock } from '@utils/useAsyncSubmitLock';
import { useAccessibleDialog } from '@utils/useAccessibleDialog';
import { breedSuggestionsForSpecies } from '../../domain/arbaBreeds';
import { BreedPicker } from '../BreedPicker';
import { NextTattooChip } from '../common/NextTattooChip';
import { DuplicateAnimalHint } from '../common/DuplicateAnimalHint';
import { findSimilarExistingAnimals } from '../../domain/duplicateAnimalHint';
import { SampleParentWarning, isSampleParentId } from '../SampleParentWarning';

const FIELD_LABEL_CLASS = 'block text-xs font-medium text-[var(--workspace-muted)] mb-1';
const FIELD_INPUT_CLASS = 'w-full min-h-[48px] px-3 py-2 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-sm';
const FIELD_INPUT_MONO_CLASS = 'w-full min-h-[48px] px-3 py-2 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-sm font-mono';
const FIELD_GRID_CLASS = 'grid grid-cols-1 sm:grid-cols-2 gap-3';
/** Last unit picked in Quick Add this session; cleared when the page reloads. */
export let quickAddSessionWeightUnit: WeightUnit | null = null;

function parentBirthError(
  birthDateIso: string,
  animals: readonly Animal[],
  sireId: string,
  damId: string
): string | null {
  if (!YMD_DATE.test(birthDateIso)) return null;
  const late = (
    [
      ['Sire', sireId],
      ['Dam', damId],
    ] as const
  ).flatMap(([role, id]) => {
    const parent = id ? animals.find((a) => a.id === id) : undefined;
    return parent?.birthDateIso &&
      YMD_DATE.test(parent.birthDateIso) &&
      parent.birthDateIso > birthDateIso
      ? [`${role}${parent.name.trim() ? ` ${parent.name.trim()}` : ''} (born ${parent.birthDateIso})`]
      : [];
  });
  return late.length > 0
    ? `Birth date ${birthDateIso} is before its ${late.join(' and ')}. Fix the birth date or choose another parent.`
    : null;
}

export interface BenchQuickAddModalProps {
  open: boolean;
  onClose: () => void;
  speciesProfile: SpeciesProfile;
  animals: readonly Animal[];
  breedings: readonly BreedingRecord[];
  cages: readonly CageLocation[];
  weightUnit: WeightUnit;
  onSaveAnimal: (draft: AnimalSaveDraft) => Promise<string | null>;
  onCreated: (animalId: string) => void;
  onOpenExistingAnimal?: (animalId: string) => void;
}

export function useBenchQuickAddModalState(props: BenchQuickAddModalProps) {
  const { open, onClose, speciesProfile, animals, breedings, cages, weightUnit, onSaveAnimal, onCreated, onOpenExistingAnimal } = props;
  const baseId = useId();
  const submitLock = useAsyncSubmitLock();
  const parentLabels = getSpeciesParentLabels(speciesProfile);
  const nameInputRef = useRef<HTMLInputElement | null>(null);
  const dialogRef = useAccessibleDialog<HTMLDivElement>({
    isOpen: open,
    onClose,
    initialFocusRef: nameInputRef,
  });

  const [name, setName] = useState('');
  const [tattoo, setTattoo] = useState('');
  const [breed, setBreed] = useState('');
  const [sex, setSex] = useState<BiologicalSex>('Female');
  const [birthDateIso, setBirthDateIso] = useState('');
  const [damId, setDamId] = useState('');
  const [sireId, setSireId] = useState('');
  const [selectedLitterId, setSelectedLitterId] = useState('');
  const [weightInput, setWeightInput] = useState('');
  const [entryWeightUnit, setEntryWeightUnit] = useState<WeightUnit>(
    quickAddSessionWeightUnit ?? weightUnit
  );
  const [cageLocation, setCageLocation] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [cloneStatusMessage, setCloneStatusMessage] = useState('');
  const cloneAfterSaveRef = useRef(false);
  const formRef = useRef<HTMLFormElement | null>(null);

  useEffect(() => {
    if (!open) return;
    setEntryWeightUnit(quickAddSessionWeightUnit ?? weightUnit);
    setName('');
    setTattoo('');
    setBreed('');
    setSex('Female');
    setBirthDateIso('');
    setDamId('');
    setSireId('');
    setSelectedLitterId('');
    setWeightInput('');
    setCageLocation('');
    setErrorMessage('');
    setCloneStatusMessage('');
    cloneAfterSaveRef.current = false;
  }, [open, weightUnit]);

  const idLabels = useMemo(
    () => getSpeciesIdentifierLabels(speciesProfile.name),
    [speciesProfile.name]
  );
  const weightMeta = getWeightInputMeta(entryWeightUnit);
  const breedSuggestions = useMemo(
    () => breedSuggestionsForSpecies(speciesProfile.name, speciesProfile.exampleBreeds),
    [speciesProfile.name, speciesProfile.exampleBreeds]
  );

  const speciesAnimals = useMemo(
    () =>
      animals
        .filter((a) => !a.archived && !a.offloadedColdKey && isSameSpecies(a.species, speciesProfile.name))
        .sort((a, b) => a.name.localeCompare(b.name)),
    [animals, speciesProfile.name]
  );

  const damCandidates = useMemo(
    () => speciesAnimals.filter((a) => a.sex === 'Female'),
    [speciesAnimals]
  );
  const sireCandidates = useMemo(
    () => speciesAnimals.filter((a) => a.sex === 'Male'),
    [speciesAnimals]
  );
  const sampleManagedIds = useMemo(
    () => collectSampleManagedAnimalIds(animals),
    [animals]
  );
  const deferredName = useDeferredValue(name);
  const deferredTattoo = useDeferredValue(tattoo);
  const duplicateSuggestions = useMemo(
    () =>
      findSimilarExistingAnimals(
        { name: deferredName, tattoo: deferredTattoo, species: speciesProfile.name },
        animals,
        { sampleManagedIds }
      ),
    [deferredName, deferredTattoo, speciesProfile.name, animals, sampleManagedIds]
  );
  const sampleParentSelected =
    isSampleParentId(damId, sampleManagedIds) || isSampleParentId(sireId, sampleManagedIds);

  const recentDamLitters = useMemo(() => {
    if (!damId) return [];
    return breedings
      .filter((b) => b.damId === damId && isSameSpecies(b.species, speciesProfile.name))
      .sort((a, b) => {
        const dateA = a.actualBirthDateIso || a.expectedDueDateIso || a.bredDateIso || '';
        const dateB = b.actualBirthDateIso || b.expectedDueDateIso || b.bredDateIso || '';
        return dateB.localeCompare(dateA);
      })
      .slice(0, 6);
  }, [breedings, damId, speciesProfile.name]);

  const animalNameById = useMemo(() => {
    const map = new Map<string, string>();
    for (const a of speciesAnimals) map.set(a.id, a.name);
    return map;
  }, [speciesAnimals]);

  const parsedWeightGrams = parseWeightInputToGrams(weightInput, entryWeightUnit);
  const weightError = getWeightInputError(weightInput, entryWeightUnit);

  const handleSelectLitter = (litter: BreedingRecord) => {
    setSelectedLitterId(litter.id);
    if (litter.sireId) setSireId(litter.sireId);
    const litterDate = litter.actualBirthDateIso || litter.expectedDueDateIso;
    if (litterDate) setBirthDateIso(litterDate);
  };

  const submitBenchQuickAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    const shouldClone = cloneAfterSaveRef.current;
    cloneAfterSaveRef.current = false;
    const cleanName = name.trim();
    const cleanTattoo = tattoo.trim();
    if (!cleanName && !cleanTattoo) {
      setErrorMessage('Enter a name or ID/tattoo.');
      return;
    }
    if (weightError) {
      setErrorMessage(weightError);
      return;
    }
    const parentOrderError = parentBirthError(birthDateIso, animals, sireId, damId);
    if (parentOrderError) {
      setErrorMessage(parentOrderError);
      return;
    }
    setErrorMessage('');
    const draft: AnimalSaveDraft = {
      species: speciesProfile.name,
      name: cleanName || cleanTattoo,
      tattoo: cleanTattoo,
      breed: breed.trim(),
      variety: '',
      sex,
      status: 'Active',
      birthDateIso: birthDateIso.trim(),
      weightGrams: parsedWeightGrams > 0 ? parsedWeightGrams : 0,
      genotype: [],
      genotypeRaw: '',
      registrationNumber: '',
      grandChampionNumber: '',
      legsCount: 0,
      cageLocation: cageLocation.trim(),
      breederName: '',
      ownerName: '',
      sireId,
      damId,
      notes: '',
    };
    const result = await submitLock.runLocked(() => onSaveAnimal(draft));
    if (result.skipped) return;
    if (!result.value) {
      setErrorMessage('Could not save animal. Please try again.');
      return;
    }
    if (shouldClone) {
      const cloned = buildLittermateDraft({
        species: speciesProfile.name,
        breed: draft.breed,
        variety: draft.variety,
        birthDateIso: draft.birthDateIso,
        sireId: draft.sireId,
        damId: draft.damId,
        cageLocation: draft.cageLocation,
        breederName: draft.breederName,
      });
      setName(cloned.name);
      setTattoo(cloned.tattoo);
      setBreed(cloned.breed);
      setSex('Unknown');
      setBirthDateIso(cloned.birthDateIso);
      setSireId(cloned.sireId);
      setDamId(cloned.damId);
      setCageLocation(cloned.cageLocation);
      setWeightInput('');
      setErrorMessage('');
      setCloneStatusMessage(`Saved ${draft.name}. Ready to add littermate.`);
      requestAnimationFrame(() => nameInputRef.current?.focus());
      return;
    }
    onCreated(result.value);
    onClose();
  };

  return {
    baseId, submitLock, parentLabels, nameInputRef, dialogRef,
    name, setName, tattoo, setTattoo, breed, setBreed, sex, setSex,
    birthDateIso, setBirthDateIso, damId, setDamId, sireId, setSireId,
    selectedLitterId, setSelectedLitterId, weightInput, setWeightInput,
    entryWeightUnit, setEntryWeightUnit, cageLocation, setCageLocation,
    errorMessage, setErrorMessage, cloneStatusMessage, setCloneStatusMessage,
    cloneAfterSaveRef, formRef,
    idLabels, weightMeta, breedSuggestions, speciesAnimals, damCandidates,
    sireCandidates, sampleManagedIds, deferredName, deferredTattoo,
    duplicateSuggestions, sampleParentSelected, recentDamLitters, animalNameById,
    parsedWeightGrams, weightError, handleSelectLitter, submitBenchQuickAdd,
    open, onClose, speciesProfile, animals, breedings, cages, weightUnit,
    onSaveAnimal, onCreated, onOpenExistingAnimal,
    FIELD_LABEL_CLASS, FIELD_INPUT_CLASS, FIELD_INPUT_MONO_CLASS, FIELD_GRID_CLASS,
    formatReadableDate, formatSexForSpecies, getSpeciesIdentifierLabels, getSpeciesParentLabels,
    isSameSpecies, YMD_DATE, collectSampleManagedAnimalIds, breedSuggestionsForSpecies,
    findSimilarExistingAnimals, isSampleParentId, buildLittermateDraft, getWeightInputError,
    getWeightInputMeta, parseWeightInputToGrams,
  };
}
export function setQuickAddSessionWeightUnit(unit: WeightUnit | null) { quickAddSessionWeightUnit = unit; }

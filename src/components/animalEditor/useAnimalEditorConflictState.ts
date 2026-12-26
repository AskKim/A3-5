/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The animal editor modal's warning prompts and remote-sync state — offload, withdrawal and capacity prompts, the concurrent-conflict banner, and applying a newer copy of the animal to the form.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Split out of `useAnimalEditorModalState.ts` so the prompt and remote-update concern owns its
 * own imports. Behaviour and messages are unchanged.
 */
import { useMemo, useRef, useState } from 'react';
import {
  Animal,
  AnimalStatus,
  BiologicalSex,
  CareLog,
  WeightUnit,
  doesAnimalNeedAttention,
  isAnimalArchived,
  normalizeCullKind,
  normalizeOwnershipType,
  normalizeRufusLevel,
} from '../../domain/models';
import { AnimalConcurrentConflictField, AnimalSaveDraft } from '../../domain/animalConflicts';
import { getAnimalCarrierDisclosures } from '../../domain/carrierGenetics';
import { formatWeightInputValue } from '../../domain/models/weightInput';
import {
  evaluateAnimalActiveWithdrawal,
  CageAssignmentCapacityWarning,
  WithdrawalDispositionWarning,
} from '../../domain/alerts';
import { collectSampleManagedAnimalIds } from '../../domain/models/helpers';
import { useAsyncSubmitLock } from '@utils/useAsyncSubmitLock';
import type { useAnimalEditorForm } from './useAnimalEditorForm';

export interface AnimalEditorConflictStateParams {
  initialAnimal: Animal | null;
  workspaceRestoreAtIso?: string;
  animalCareLogs?: CareLog[];
  speciesAnimals: Animal[];
  forcedSex?: BiologicalSex;
  preferredUnit: WeightUnit;
  defaultBreederName: string;
  defaultOwnerName: string;
  form: ReturnType<typeof useAnimalEditorForm>;
  clearSubmitGuardError: () => void;
}

export function useAnimalEditorConflictState(
  initialAnimal: Animal | null,
  workspaceRestoreAtIso: string | undefined,
  animalCareLogs: CareLog[] | undefined,
  speciesAnimals: Animal[],
  forcedSex: BiologicalSex | undefined,
  preferredUnit: WeightUnit,
  defaultBreederName: string,
  defaultOwnerName: string,
  form: ReturnType<typeof useAnimalEditorForm>,
  clearSubmitGuardError: () => void
) {
  const [pendingOffloadPrompt, setPendingOffloadPrompt] = useState<{
    animalId: string;
    animalName: string;
    status: AnimalStatus;
  } | null>(null);
  const [pendingWithdrawalWarning, setPendingWithdrawalWarning] =
    useState<WithdrawalDispositionWarning | null>(null);
  const [pendingCapacityWarning, setPendingCapacityWarning] =
    useState<CageAssignmentCapacityWarning | null>(null);
  const [rememberAutoOffload, setRememberAutoOffload] = useState(false);
  const [offloadingNow, setOffloadingNow] = useState(false);
  const submitLock = useAsyncSubmitLock({ postSettleCooldownMs: 250 });

  const activeWithdrawal = useMemo(
    () =>
      initialAnimal?.id && animalCareLogs && animalCareLogs.length > 0
        ? evaluateAnimalActiveWithdrawal(animalCareLogs, initialAnimal.id)
        : null,
    [initialAnimal?.id, animalCareLogs]
  );

  const [concurrentConflict, setConcurrentConflict] = useState<{
    conflictingFields: AnimalConcurrentConflictField[];
    mergedRemoteFields: AnimalConcurrentConflictField[];
    overwriteFields: AnimalConcurrentConflictField[];
    remoteAnimal: Animal | null;
    message: string;
    reloadOnly: boolean;
  } | null>(null);

  const openedAnimalBaseRef = useRef<Animal | null>(initialAnimal);
  const openedRestoreAtIsoRef = useRef<string | undefined>(workspaceRestoreAtIso);
  const prevInitialAnimalIdRef = useRef<string | undefined>(initialAnimal?.id);
  if (prevInitialAnimalIdRef.current !== initialAnimal?.id) {
    prevInitialAnimalIdRef.current = initialAnimal?.id;
    openedAnimalBaseRef.current = initialAnimal;
    openedRestoreAtIsoRef.current = workspaceRestoreAtIso;
  }
  const openedAnimalBaseForSave = (): AnimalSaveDraft['_concurrentBase'] => {
    const base = openedAnimalBaseRef.current;
    return base
      ? { ...base, _openedAtRestoreIso: openedRestoreAtIsoRef.current }
      : undefined;
  };

  const remoteUpdatedWhileOpen = useMemo(() => {
    const base = openedAnimalBaseRef.current;
    if (!base || !initialAnimal || base.id !== initialAnimal.id) return false;
    return (
      initialAnimal.updatedAt !== base.updatedAt ||
      (typeof base._rev === 'number' &&
        typeof initialAnimal._rev === 'number' &&
        initialAnimal._rev !== base._rev)
    );
  }, [initialAnimal]);

  const sampleManagedIds = useMemo(
    () => collectSampleManagedAnimalIds(speciesAnimals),
    [speciesAnimals]
  );

  const applyLatestRemoteAnimalToForm = (remote: Animal) => {
    openedAnimalBaseRef.current = remote;
    openedRestoreAtIsoRef.current = workspaceRestoreAtIso;
    form.setTattoo(remote.tattoo || '');
    form.setName(remote.name || '');
    form.setBreed(remote.breed || '');
    form.setVariety(remote.variety || '');
    form.setSex(forcedSex || remote.sex || 'Female');
    form.setStatus(remote.status || 'Active');
    form.setArchived(isAnimalArchived(remote));
    form.setNeedsAttention(doesAnimalNeedAttention(remote));
    form.setBirthDateIso(remote.birthDateIso || '');
    form.setWeightInput(formatWeightInputValue(remote.weightGrams || 0, preferredUnit));
    form.setGenotypeRaw(remote.genotypeRaw || '');
    form.setRufusLevel(normalizeRufusLevel(remote.rufusLevel));
    const latestCarriers = getAnimalCarrierDisclosures(remote);
    form.setSuspectedCarrierOf(latestCarriers.suspected);
    form.setConfirmedCarrierOf(latestCarriers.confirmed);
    form.setClearedCarrierOf(latestCarriers.cleared);
    form.setRegistrationNumber(remote.registrationNumber || '');
    form.setGrandChampionNumber(remote.grandChampionNumber || '');
    form.setLegsCount(String(remote.legsCount || 0));
    form.setCageLocation(remote.cageLocation || '');
    form.setBreederName(remote.breederName ?? defaultBreederName);
    form.setOwnerName(remote.ownerName ?? defaultOwnerName);
    form.setOwnershipType(normalizeOwnershipType(remote.ownershipType, 'Owned'));
    form.setCulled(Boolean(remote.culled));
    form.setCullKind(normalizeCullKind(remote.cullKind));
    form.setCullDateIso(remote.cullDateIso || '');
    form.setCullReason(remote.cullReason || '');
    form.setDeceasedDateIso(remote.deceasedDateIso || '');
    form.setDeathCause(remote.deathCause || '');
    form.setSoldDateIso(remote.soldDateIso || '');
    form.setSalePriceInput(
      remote.salePriceCents && remote.salePriceCents > 0
        ? (remote.salePriceCents / 100).toFixed(2)
        : ''
    );
    form.setPurchaseCostInput(
      remote.purchaseCostCents && remote.purchaseCostCents > 0
        ? (remote.purchaseCostCents / 100).toFixed(2)
        : ''
    );
    form.setBuyerName(remote.buyerName || '');
    form.setForSale(
      Boolean(
        remote.forSale &&
          remote.status !== 'Sold' &&
          remote.status !== 'Deceased' &&
          remote.status !== 'Archived' &&
          !remote.archived
      )
    );
    form.setAskingPriceInput(
      remote.askingPriceCents && remote.askingPriceCents > 0
        ? (remote.askingPriceCents / 100).toFixed(2)
        : ''
    );
    form.setSaleNotes(remote.saleNotes || '');
    form.setSireId(remote.sireId || '');
    form.setDamId(remote.damId || '');
    form.setNotes(remote.notes || '');
    setConcurrentConflict(null);
    clearSubmitGuardError();
  };

  return [
    pendingOffloadPrompt,
    setPendingOffloadPrompt,
    pendingWithdrawalWarning,
    setPendingWithdrawalWarning,
    pendingCapacityWarning,
    setPendingCapacityWarning,
    rememberAutoOffload,
    setRememberAutoOffload,
    offloadingNow,
    setOffloadingNow,
    submitLock,
    activeWithdrawal,
    concurrentConflict,
    setConcurrentConflict,
    openedAnimalBaseRef,
    openedRestoreAtIsoRef,
    openedAnimalBaseForSave,
    remoteUpdatedWhileOpen,
    sampleManagedIds,
    applyLatestRemoteAnimalToForm,
  ] as const;
}

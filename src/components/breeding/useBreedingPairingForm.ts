/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The pairing logger's parent pickers and form state.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Moved verbatim out of `useBreedingBindings.tsx` as the pairing form bindings job. The load and
 * cancel handlers live in `useBreedingPairingEdit.ts` and the submit lock in
 * `useBreedingPairingSubmit.ts`; this hook keeps the state, the candidate filters and the effects
 * in their original order.
 */

import { useCallback, useEffect, useMemo, useState } from 'react';

import {
  Animal,
  BreedingRecord,
  BreedingStatus,
  createEmptyAnimal,
  isAnimalArchived,
  isAnimalNonAdult,
  normalizeCurrencyCode,
  ServiceFeeDirection,
  todayDateIso,
  WorkspaceSettings,
} from '../../domain/models';
import type { ActiveSpeciesData } from '../../hooks/workspaceStore/storeFacades';
import { useSpeciesReset } from '../../hooks/useSpeciesReset';

interface BreedingPairingFormArgs {
  speciesProfile: ActiveSpeciesData['speciesProfile'];
  animals: ActiveSpeciesData['animals'];
  herdById: ActiveSpeciesData['herdById'];
  breedings: ActiveSpeciesData['breedings'];
  settings?: WorkspaceSettings;
  preselectedGrowthAnimalIds?: string[] | null;
  onConsumePreselectedGrowthAnimalIds?: () => void;
  loggerSectionRef: { current: HTMLElement | null };
  onResetLedger: () => void;
}

export function useBreedingPairingForm({
  speciesProfile,
  animals,
  herdById,
  breedings,
  settings,
  preselectedGrowthAnimalIds,
  onConsumePreselectedGrowthAnimalIds,
  loggerSectionRef,
  onResetLedger,
}: BreedingPairingFormArgs) {
  const [editingPairingId, setEditingPairingId] = useState<string | null>(null);
  const editingPairing = useMemo(
    () => (editingPairingId ? breedings.find((b) => b.id === editingPairingId) ?? null : null),
    [breedings, editingPairingId]
  );
  const [includeArchivedParents, setIncludeArchivedParents] = useState(false);

  // Only a retired animal is out of breeding, and only an archived one is out of the herd. A cull
  // flag alone keeps the animal in the pool until the cull is done: breeders keep using an animal
  // they have flagged for sale, and sometimes one flagged for a terminal cull. A per-user setting
  // for whether cull-flagged animals are offered may come later; today they always are.
  // An animal too young to breed is not offered at all (DEFECT "A KIT COULD BE A PARENT", keeper
  // walk 2026-12-13): a kit from the last litter was listed as a buck and as a doe, so a keeper could
  // record a litter's own sibling as its parent. This is a picker filter, not a submit block: an
  // early breeding that a keeper types in around the app still only warns.
  const isParentCandidate = useCallback(
    (a: (typeof animals)[number]) =>
      a.status !== 'Retired' &&
      (!isAnimalArchived(a) || includeArchivedParents) &&
      !isAnimalNonAdult(a, speciesProfile),
    [includeArchivedParents, speciesProfile]
  );

  const males = useMemo(
    () => animals.filter((a) => a.sex === 'Male' && isParentCandidate(a)),
    [animals, isParentCandidate]
  );
  const females = useMemo(
    () => animals.filter((a) => a.sex === 'Female' && isParentCandidate(a)),
    [animals, isParentCandidate]
  );

  // No silent default: a blank pair is the honest first-run state, because a wrong sire writes the
  // wrong father into the record and its chores. `canSubmitBreeding` keeps the submit button
  // disabled until the user picks both parents.
  const [sireId, setSireId] = useState<string>('');
  const [damId, setDamId] = useState<string>('');
  const [quickAddSire, setQuickAddSire] = useState<boolean>(males.length === 0);
  const [quickSireName, setQuickSireName] = useState<string>('');
  const [quickAddDam, setQuickAddDam] = useState<boolean>(females.length === 0);
  const [quickDamName, setQuickDamName] = useState<string>('');
  const [bredDateIso, setBredDateIso] = useState<string>(todayDateIso());
  const [status, setStatus] = useState<BreedingStatus>('Bred');
  const [serviceFeeDirection, setServiceFeeDirection] = useState<ServiceFeeDirection>('none');
  const [serviceFeeInput, setServiceFeeInput] = useState<string>('');
  const [autoCascade, setAutoCascade] = useState<boolean>(true);
  const [notes, setNotes] = useState<string>('');
  const resolvedCurrency = normalizeCurrencyCode(settings?.currencyCode, 'USD');

  // A parent picked while "Include Archived" was on stays selected (and labelled) after the
  // toggle goes off. Dropping it would silently re-point the form at a different animal.
  const archivedSireSelection = useMemo(
    () =>
      animals.find(
        (a) => a.id === sireId && a.sex === 'Male' && !males.some((m) => m.id === a.id)
      ) ?? null,
    [animals, males, sireId]
  );
  const archivedDamSelection = useMemo(
    () =>
      animals.find(
        (a) => a.id === damId && a.sex === 'Female' && !females.some((f) => f.id === a.id)
      ) ?? null,
    [animals, females, damId]
  );

  // Clear a parent that left the candidate list (species switch, Include Archived off) instead of
  // re-pointing the form at the first animal: only a choice the user made may fill a select.
  useEffect(() => {
    if (sireId && !males.some((m) => m.id === sireId) && !archivedSireSelection) {
      setSireId('');
    }
    if (males.length === 0 && !sireId) {
      setQuickAddSire(true);
    }
    if (damId && !females.some((f) => f.id === damId) && !archivedDamSelection) {
      setDamId('');
    }
    if (females.length === 0 && !damId) {
      setQuickAddDam(true);
    }
  }, [males, females, sireId, damId, archivedSireSelection, archivedDamSelection]);

  useSpeciesReset(speciesProfile.name, () => {
    setEditingPairingId(null);
    setSireId('');
    setDamId('');
    setQuickAddSire(males.length === 0);
    setQuickSireName('');
    setQuickAddDam(females.length === 0);
    setQuickDamName('');
    onResetLedger();
  });

  // A doe's record hands her here so the keeper does not pick her again from the dropdown.
  useEffect(() => {
    if (!preselectedGrowthAnimalIds || preselectedGrowthAnimalIds.length !== 1) return;
    const target = herdById.get(preselectedGrowthAnimalIds[0]);
    if (target && target.sex === 'Female') {
      if (!females.some((f) => f.id === target.id)) setIncludeArchivedParents(true);
      setQuickAddDam(false);
      setDamId(target.id);
      if (
        loggerSectionRef.current &&
        typeof loggerSectionRef.current.scrollIntoView === 'function'
      ) {
        loggerSectionRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }
    onConsumePreselectedGrowthAnimalIds?.();
  }, [preselectedGrowthAnimalIds, herdById, females, onConsumePreselectedGrowthAnimalIds]);

  const usingQuickSire = quickAddSire || (males.length === 0 && !sireId);
  const usingQuickDam = quickAddDam || (females.length === 0 && !damId);

  const selectedSire = !usingQuickSire && sireId ? herdById.get(sireId) : undefined;
  const selectedDam = !usingQuickDam && damId ? herdById.get(damId) : undefined;

  const effectiveSire = useMemo<Animal | undefined>(() => {
    if (!usingQuickSire) return selectedSire;
    const trimmed = quickSireName.trim();
    if (!trimmed) return undefined;
    return createEmptyAnimal({
      id: '__quick_sire__',
      name: trimmed,
      species: speciesProfile.name,
      sex: 'Male',
      needsAttention: true,
    });
  }, [usingQuickSire, selectedSire, quickSireName, speciesProfile.name]);

  const effectiveDam = useMemo<Animal | undefined>(() => {
    if (!usingQuickDam) return selectedDam;
    const trimmed = quickDamName.trim();
    if (!trimmed) return undefined;
    return createEmptyAnimal({
      id: '__quick_dam__',
      name: trimmed,
      species: speciesProfile.name,
      sex: 'Female',
      needsAttention: true,
    });
  }, [usingQuickDam, selectedDam, quickDamName, speciesProfile.name]);

  const canSubmitBreeding =
    (usingQuickSire ? Boolean(quickSireName.trim()) : Boolean(selectedSire)) &&
    (usingQuickDam ? Boolean(quickDamName.trim()) : Boolean(selectedDam)) &&
    Boolean(bredDateIso);

  const handleLoadPairingFromMatrix = useCallback(
    (nextSireId: string, nextDamId: string) => {
      setQuickAddSire(false);
      setQuickAddDam(false);
      setSireId(nextSireId);
      setDamId(nextDamId);
      if (loggerSectionRef.current && typeof loggerSectionRef.current.scrollIntoView === 'function') {
        loggerSectionRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    },
    []
  );

  return {
    setEditingPairingId,
    bindings: {
      autoCascade,
      bredDateIso,
      canSubmitBreeding,
      damId,
      editingPairing,
      editingPairingId,
      effectiveDam,
      effectiveSire,
      females,
      handleLoadPairingFromMatrix,
      includeArchivedParents,
      males,
      notes,
      quickDamName,
      quickSireName,
      resolvedCurrency,
      selectedDam,
      selectedSire,
      serviceFeeDirection,
      serviceFeeInput,
      setAutoCascade,
      setBredDateIso,
      setDamId,
      setIncludeArchivedParents,
      setNotes,
      setQuickAddDam,
      setQuickAddSire,
      setQuickDamName,
      setQuickSireName,
      setServiceFeeDirection,
      setServiceFeeInput,
      setSireId,
      setStatus,
      sireId,
      status,
      usingQuickDam,
      usingQuickSire,
      archivedSireSelection,
      archivedDamSelection,
    },
  };
}

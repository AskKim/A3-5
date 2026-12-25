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

  const parentCandidates = (sex: 'Male' | 'Female') =>
    animals.filter((a) => a.sex === sex && isParentCandidate(a));

  const males = useMemo(() => parentCandidates('Male'), [animals, isParentCandidate]);
  const females = useMemo(() => parentCandidates('Female'), [animals, isParentCandidate]);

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

  // A parent picked while "Include Archived" was on stays selected (and labeled) after the
  // toggle goes off. Dropping it would silently re-point the form at a different animal.
  const archivedSelection = (id: string, sex: 'Male' | 'Female', candidates: Animal[]): Animal | null =>
    animals.find((a) => a.id === id && a.sex === sex && !candidates.some((c) => c.id === a.id)) ?? null;

  const archivedSireSelection = useMemo(
    () => archivedSelection(sireId, 'Male', males),
    [animals, males, sireId]
  );
  const archivedDamSelection = useMemo(
    () => archivedSelection(damId, 'Female', females),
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

  const clearParentSelection = (clearQuickSire: boolean, clearQuickDam: boolean) => {
    setSireId('');
    setDamId('');
    setQuickAddSire(males.length === 0);
    if (clearQuickSire) setQuickSireName('');
    setQuickAddDam(females.length === 0);
    if (clearQuickDam) setQuickDamName('');
  };

  useSpeciesReset(speciesProfile.name, () => {
    setEditingPairingId(null);
    clearParentSelection(true, true);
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

  const quickParent = (
    usingQuick: boolean, selected: Animal | undefined, rawName: string, id: string, sex: 'Male' | 'Female'
  ): Animal | undefined => {
    if (!usingQuick) return selected;
    const trimmed = rawName.trim();
    if (!trimmed) return undefined;
    return createEmptyAnimal({
      id,
      name: trimmed,
      species: speciesProfile.name,
      sex,
      needsAttention: true,
    });
  };

  const effectiveSire = useMemo<Animal | undefined>(
    () => quickParent(usingQuickSire, selectedSire, quickSireName, '__quick_sire__', 'Male'),
    [usingQuickSire, selectedSire, quickSireName, speciesProfile.name]
  );
  const effectiveDam = useMemo<Animal | undefined>(
    () => quickParent(usingQuickDam, selectedDam, quickDamName, '__quick_dam__', 'Female'),
    [usingQuickDam, selectedDam, quickDamName, speciesProfile.name]
  );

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
      clearParentSelection,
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

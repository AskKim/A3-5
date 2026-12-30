/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The derived pairing view for the breeding workspace: parent choices,
 * inheritance preview, COI, carrier risks, schedule preview tasks and stale post-birth counts.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Extracted verbatim from `useBreedingBindings` so the screen hook imports fewer concern modules.
 * Takes the pairing form state and species data, returns the computed preview values as a tuple.
 */

import { useMemo } from 'react';
import {
  addDaysIso,
  createEmptyAnimal,
  getSpeciesIdentifierLabels,
  resolveSpeciesWeightUnit,
  type Animal,
  type BreedingRecord,
  type BreedingStatus,
  type SpeciesProfile,
  type WorkspaceSettings,
} from '../../domain/models';
import { getWeightInputMeta } from '../../domain/models/weightInput';
import { calculatePairingCoi } from '../../domain/pedigreeCalculator';
import { analyzeAlleleProvenance, analyzePairingCarrierRisks } from '../../domain/carrierGenetics';
import { simulatePairingGenetics } from '../../domain/genetics/pairingSimulation';
import {
  evaluateStalePostBirthTasksForBreeding,
  generateCascadedTasksForBreeding,
  resolveEffectiveSpeciesProfileForBreeding,
} from '../../domain/taskMaster';
import { formatSystemTaskTitle } from '@askkim/pedigree-calendar/calendarExport';
import type { ActiveSpeciesData } from '../../hooks/workspaceStore/storeFacades';

export function useBreedingPairingPreview(
  speciesProfile: SpeciesProfile,
  settings: WorkspaceSettings | undefined,
  animals: Animal[],
  herdById: Map<string, Animal>,
  breedings: BreedingRecord[],
  tasks: ActiveSpeciesData['tasks'],
  males: Animal[],
  females: Animal[],
  sireId: string,
  damId: string,
  quickAddSire: boolean,
  quickSireName: string,
  quickAddDam: boolean,
  quickDamName: string,
  bredDateIso: string,
  status: BreedingStatus,
  editingPairing: BreedingRecord | null
) {

  const breedingProfileFor = (dam: Animal | undefined, sire: Animal | undefined) =>
    resolveEffectiveSpeciesProfileForBreeding(speciesProfile, dam, sire).profile;

  const effectiveWeightUnit = useMemo(
    () =>
      resolveSpeciesWeightUnit(
        speciesProfile,
        settings ?? { preferredUnit: speciesProfile.preferredUnit || 'lbs_oz' }
      ),
    [speciesProfile, settings]
  );
  const weightInputMeta = useMemo(
    () => getWeightInputMeta(effectiveWeightUnit),
    [effectiveWeightUnit]
  );

  const idLabels = useMemo(
    () => getSpeciesIdentifierLabels(speciesProfile.name),
    [speciesProfile.name]
  );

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

  const coiAnalysis = useMemo(() => {
    if (!selectedSire || !selectedDam) return null;
    return calculatePairingCoi(selectedSire.id, selectedDam.id, herdById);
  }, [selectedSire, selectedDam, herdById]);

  const geneticsPreview = useMemo(() => {
    if (!selectedSire || !selectedDam) return null;
    return simulatePairingGenetics(selectedSire, selectedDam, speciesProfile.name);
  }, [selectedSire, selectedDam, speciesProfile.name]);

  const provenanceFor = (animal: Animal | undefined) =>
    animal ? analyzeAlleleProvenance(animal, herdById, animals, speciesProfile.name) : null;
  const sireProvenance = useMemo(() => provenanceFor(selectedSire), [selectedSire, herdById, animals, speciesProfile.name]);
  const damProvenance = useMemo(() => provenanceFor(selectedDam), [selectedDam, herdById, animals, speciesProfile.name]);

  const pairingCarrierRisks = useMemo(() => {
    if (!selectedSire || !selectedDam) return [];
    return analyzePairingCarrierRisks(selectedSire, selectedDam, herdById);
  }, [selectedSire, selectedDam, herdById]);

  const resolvedSchedule = useMemo(
    () => resolveEffectiveSpeciesProfileForBreeding(speciesProfile, effectiveDam, effectiveSire),
    [speciesProfile, effectiveDam, effectiveSire]
  );

  const previewTasks = useMemo(() => {
    if (!effectiveSire || !effectiveDam || !bredDateIso) return [];
    const effectiveProfile = resolvedSchedule.profile;
    const mockBreeding: BreedingRecord = {
      id: 'preview',
      species: speciesProfile.name,
      sireId: effectiveSire.id,
      damId: effectiveDam.id,
      sireName: effectiveSire.name,
      damName: effectiveDam.name,
      bredDateIso,
      expectedDueDateIso: addDaysIso(bredDateIso, effectiveProfile.gestationDays),
      actualBirthDateIso: editingPairing?.actualBirthDateIso ?? '',
      projectedCoiPercent: coiAnalysis?.coiPercent ?? 0,
      liveCount: 0,
      stillbornCount: 0,
      fosteredCount: 0,
      weanedCount: 0,
      offspringCreated: false,
      status,
      notes: '',
      createdAt: '',
      updatedAt: '',
    };
    const rawTasks = generateCascadedTasksForBreeding(mockBreeding, effectiveProfile);
    return rawTasks.map((pt) => ({
      ...pt,
      displayTitle: formatSystemTaskTitle(pt, settings?.calendarSync, {
        animals: [effectiveSire, effectiveDam],
        breedings: [mockBreeding],
        speciesProfiles: [effectiveProfile],
      }),
    }));
  }, [
    effectiveSire,
    effectiveDam,
    bredDateIso,
    speciesProfile.name,
    resolvedSchedule.profile,
    coiAnalysis,
    status,
    settings,
    editingPairing,
  ]);

  const stalePostBirthByBreedingId = useMemo(() => {
    const counts = new Map<string, number>();
    for (const b of breedings) {
      if (!b.actualBirthDateIso || b.status === 'Missed') continue;
      const dam = herdById.get(b.damId);
      const sire = herdById.get(b.sireId);
      const effectiveSp = breedingProfileFor(dam, sire);
      const { staleEntries } = evaluateStalePostBirthTasksForBreeding(tasks, b, effectiveSp);
      if (staleEntries.length > 0) {
        counts.set(b.id, staleEntries.length);
      }
    }
    return counts;
  }, [breedings, herdById, speciesProfile, tasks]);

  const canSubmitBreeding =
    (usingQuickSire ? Boolean(quickSireName.trim()) : Boolean(selectedSire)) &&
    (usingQuickDam ? Boolean(quickDamName.trim()) : Boolean(selectedDam)) &&
    Boolean(bredDateIso);

  return [
    effectiveWeightUnit,
    weightInputMeta,
    idLabels,
    usingQuickSire,
    usingQuickDam,
    selectedSire,
    selectedDam,
    effectiveSire,
    effectiveDam,
    coiAnalysis,
    geneticsPreview,
    sireProvenance,
    damProvenance,
    pairingCarrierRisks,
    resolvedSchedule,
    previewTasks,
    stalePostBirthByBreedingId,
    canSubmitBreeding,
  ] as const;
}

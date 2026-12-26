/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The breeding workspace's derived preview values: inflation, genetics, carrier risks, schedule tasks and stale post-birth counts.
 * PART 2 — FOR AI / DEVELOPERS: Derived-preview concern split out of `useBreedingBindings`.
 */

import { useMemo } from 'react';
import {
  addDaysIso,
  Animal,
  BreedingRecord,
  BreedingStatus,
  createEmptyAnimal,
  resolveSpeciesWeightUnit,
  SpeciesProfile,
  WorkspaceSettings,
} from '../../domain/models';
import type { BreedingTask } from './breedingBindingsHelpers';
import { getWeightInputMeta } from '../../domain/models/weightInput';
import { analyzeAlleleProvenance, analyzePairingCarrierRisks } from '../../domain/carrierGenetics';
import { simulatePairingGenetics } from '../../domain/genetics/pairingSimulation';
import { calculatePairingCoi } from '../../domain/pedigreeCalculator';
import { formatSystemTaskTitle } from '../../domain/calendarExport';
import {
  evaluateStalePostBirthTasksForBreeding,
  generateCascadedTasksForBreeding,
  resolveEffectiveSpeciesProfileForBreeding,
} from '../../domain/taskMaster';

export function useBreedingGeneticsPreview(
  speciesProfile: SpeciesProfile,
  animals: Animal[],
  herdById: Map<string, Animal>,
  breedings: BreedingRecord[],
  tasks: BreedingTask[],
  settings: WorkspaceSettings | undefined,
  selectedSire: Animal | undefined,
  selectedDam: Animal | undefined,
  usingQuickSire: boolean,
  usingQuickDam: boolean,
  quickSireName: string,
  quickDamName: string,
  bredDateIso: string,
  status: BreedingStatus,
  editingPairing: BreedingRecord | null
) {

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

  const breedingProfileFor = (dam: Animal | undefined, sire: Animal | undefined) =>
    resolveEffectiveSpeciesProfileForBreeding(speciesProfile, dam, sire).profile;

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

  return {
    coiAnalysis,
    damProvenance,
    effectiveWeightUnit,
    geneticsPreview,
    pairingCarrierRisks,
    previewTasks,
    resolvedSchedule,
    sireProvenance,
    stalePostBirthByBreedingId,
    weightInputMeta,
  };
}

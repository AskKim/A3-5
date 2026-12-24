/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The pairing preview, COI, genetics, provenance and scheduled chores shown while a pairing is picked.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Moved verbatim out of `useBreedingBindings.tsx` as the preview and schedule bindings job.
 */

import { useMemo } from 'react';

import {
  addDaysIso,
  Animal,
  BreedingRecord,
  BreedingStatus,
  WorkspaceSettings,
} from '../../domain/models';
import { formatSystemTaskTitle } from '../../domain/calendarExport';
import {
  analyzeAlleleProvenance,
  analyzePairingCarrierRisks,
} from '../../domain/carrierGenetics';
import { simulatePairingGenetics } from '../../domain/genetics/pairingSimulation';
import { calculatePairingCoi } from '../../domain/pedigreeCalculator';
import {
  evaluateStalePostBirthTasksForBreeding,
  generateCascadedTasksForBreeding,
  resolveEffectiveSpeciesProfileForBreeding,
} from '../../domain/taskMaster';
import type { ActiveSpeciesData } from '../../hooks/workspaceStore/storeFacades';

interface BreedingPreviewArgs {
  speciesProfile: ActiveSpeciesData['speciesProfile'];
  settings?: WorkspaceSettings;
  animals: ActiveSpeciesData['animals'];
  herdById: ActiveSpeciesData['herdById'];
  breedings: ActiveSpeciesData['breedings'];
  tasks: ActiveSpeciesData['tasks'];
  selectedSire?: Animal;
  selectedDam?: Animal;
  effectiveSire?: Animal;
  effectiveDam?: Animal;
  bredDateIso: string;
  editingPairing: BreedingRecord | null;
  status: BreedingStatus;
}

export function useBreedingPreview({
  speciesProfile,
  settings,
  animals,
  herdById,
  breedings,
  tasks,
  selectedSire,
  selectedDam,
  effectiveSire,
  effectiveDam,
  bredDateIso,
  editingPairing,
  status,
}: BreedingPreviewArgs) {
  const coiAnalysis = useMemo(() => {
    if (!selectedSire || !selectedDam) return null;
    return calculatePairingCoi(selectedSire.id, selectedDam.id, herdById);
  }, [selectedSire, selectedDam, herdById]);

  const geneticsPreview = useMemo(() => {
    if (!selectedSire || !selectedDam) return null;
    return simulatePairingGenetics(selectedSire, selectedDam, speciesProfile.name);
  }, [selectedSire, selectedDam, speciesProfile.name]);

  const sireProvenance = useMemo(() => {
    if (!selectedSire) return null;
    return analyzeAlleleProvenance(selectedSire, herdById, animals, speciesProfile.name);
  }, [selectedSire, herdById, animals, speciesProfile.name]);

  const damProvenance = useMemo(() => {
    if (!selectedDam) return null;
    return analyzeAlleleProvenance(selectedDam, herdById, animals, speciesProfile.name);
  }, [selectedDam, herdById, animals, speciesProfile.name]);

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
      const effectiveSp = resolveEffectiveSpeciesProfileForBreeding(
        speciesProfile,
        dam,
        sire
      ).profile;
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
    geneticsPreview,
    pairingCarrierRisks,
    previewTasks,
    resolvedSchedule,
    sireProvenance,
    stalePostBirthByBreedingId,
  };
}

/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The form state and rules behind the species migration dialog.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Computes movable animals, connected pedigree family, target options, validation and the confirm write.
 */

import { useMemo, useState } from 'react';
import {
  ANIMAL_STATUSES,
  isSameSpecies,
  PREDEFINED_SPECIES_PRESETS,
} from '../../domain/models';
import {
  expandPedigreeFamilyInSpecies,
  migrateAnimalsToSpecies,
  SpeciesMigrationOptions,
} from '../../domain/speciesMigration';
import { useAccessibleDialog } from '@utils/useAccessibleDialog';
import type { SpeciesMigrationModalProps } from './shared';

export type SpeciesMigrationForm = ReturnType<typeof useSpeciesMigration>;

export function useSpeciesMigration({
  snapshot,
  sourceSpecies,
  directAnimalIds,
  mode,
  onConfirmMigrate,
  onClose,
}: SpeciesMigrationModalProps) {
  const isBulkAll = mode === 'bulk-all';
  const isMultiSelect = mode === 'multi-select';

  const sourceAnimalsAll = useMemo(
    () =>
      snapshot.animals
        .filter((a) => isSameSpecies(a.species, sourceSpecies))
        .sort((a, b) => a.name.localeCompare(b.name)),
    [snapshot.animals, sourceSpecies]
  );

  const familyExpansion = useMemo(
    () => expandPedigreeFamilyInSpecies(snapshot.animals, directAnimalIds, sourceSpecies),
    [snapshot.animals, directAnimalIds, sourceSpecies]
  );

  const [includeConnectedPedigree, setIncludeConnectedPedigree] = useState<boolean>(isMultiSelect);
  const [showFullAnimalList, setShowFullAnimalList] = useState<boolean>(false);
  const [step, setStep] = useState<'configure' | 'confirm'>('configure');

  const animalsToMove = useMemo(() => {
    if (isBulkAll) return sourceAnimalsAll;
    if (includeConnectedPedigree) return familyExpansion.expandedAnimals;
    const directSet = new Set(familyExpansion.directIds);
    return sourceAnimalsAll.filter((a) => directSet.has(a.id));
  }, [isBulkAll, includeConnectedPedigree, sourceAnimalsAll, familyExpansion]);

  const effectiveAnimalIds = useMemo(() => animalsToMove.map((a) => a.id), [animalsToMove]);

  const statusBreakdown = useMemo(() => {
    const counts: Array<{ status: string; count: number }> = [];
    for (const st of ANIMAL_STATUSES) {
      const c = animalsToMove.filter((a) => a.status === st).length;
      if (c > 0) counts.push({ status: st, count: c });
    }
    return counts;
  }, [animalsToMove]);

  const targetOptions = useMemo(() => {
    const list: Array<{ name: string; subtitle: string; isConfigured: boolean }> = [];
    const seen = new Set<string>();

    for (const sp of snapshot.speciesProfiles) {
      if (isSameSpecies(sp.name, sourceSpecies)) continue;
      const key = sp.name.trim().toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      list.push({
        name: sp.name,
        subtitle: `${sp.maleLabel} · ${sp.femaleLabel} · ${sp.gestationDays}d gestation`,
        isConfigured: true,
      });
    }

    for (const preset of PREDEFINED_SPECIES_PRESETS) {
      if (isSameSpecies(preset.name, sourceSpecies)) continue;
      const key = preset.name.trim().toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      list.push({
        name: preset.name,
        subtitle: `${preset.maleLabel} · ${preset.femaleLabel} · ${preset.gestationDays}d gestation (auto-creates hub)`,
        isConfigured: false,
      });
    }

    return list;
  }, [snapshot.speciesProfiles, sourceSpecies]);

  const [selectedTarget, setSelectedTarget] = useState<string>(
    () => targetOptions[0]?.name || ''
  );
  const [customTarget, setCustomTarget] = useState<string>('');
  const [useCustomInput, setUseCustomInput] = useState<boolean>(false);
  const [isMigrating, setIsMigrating] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const dialogRef = useAccessibleDialog({
    isOpen: true,
    onClose: () => {
      if (!isMigrating) onClose();
    },
    closeOnEscape: !isMigrating,
  });

  const effectiveTarget = (useCustomInput ? customTarget : selectedTarget).trim();
  const isSameAsSource = effectiveTarget ? isSameSpecies(effectiveTarget, sourceSpecies) : false;

  const migrationOptions: SpeciesMigrationOptions = useMemo(
    () => ({
      migrateEntireSpecies: isBulkAll,
      sourceSpeciesName: sourceSpecies,
    }),
    [isBulkAll, sourceSpecies]
  );

  const previewResult = useMemo(() => {
    if (!effectiveTarget || isSameAsSource) return null;
    try {
      return migrateAnimalsToSpecies(
        snapshot,
        effectiveAnimalIds,
        effectiveTarget,
        migrationOptions
      );
    } catch {
      // Absence is the answer: unreadable species preview returns null.
      return null;
    }
  }, [snapshot, effectiveAnimalIds, effectiveTarget, isSameAsSource, migrationOptions]);

  const canProceed =
    Boolean(effectiveTarget) &&
    !isSameAsSource &&
    Boolean(previewResult) &&
    !isMigrating;

  const handleConfirmExecute = async () => {
    if (!canProceed) return;
    setErrorMsg(null);
    setIsMigrating(true);
    try {
      await onConfirmMigrate(effectiveAnimalIds, effectiveTarget, migrationOptions);
      onClose();
    } catch {
      // Reported to the user via setErrorMsg; migration did not complete.
      setErrorMsg('Could not migrate the selected records. Check your device storage, then try again.');
    } finally {
      setIsMigrating(false);
    }
  };

  const extraFamilyCount =
    familyExpansion.ancestorIds.length +
    familyExpansion.descendantIds.length +
    familyExpansion.linkedCoParentAndRelativeIds.length;

  const heading = isBulkAll
    ? `Migrate All ${sourceSpecies} (${sourceAnimalsAll.length} Animals + All Records)`
    : mode === 'single' && animalsToMove.length === 1
      ? `Move ${animalsToMove[0].name} to Another Species`
      : `Migrate ${animalsToMove.length} ${animalsToMove.length === 1 ? 'Animal' : 'Animals'}`;

  return {
    isBulkAll,
    isMultiSelect,
    sourceAnimalsAll,
    familyExpansion,
    includeConnectedPedigree,
    setIncludeConnectedPedigree,
    showFullAnimalList,
    setShowFullAnimalList,
    step,
    setStep,
    animalsToMove,
    effectiveAnimalIds,
    statusBreakdown,
    targetOptions,
    selectedTarget,
    setSelectedTarget,
    customTarget,
    setCustomTarget,
    useCustomInput,
    setUseCustomInput,
    isMigrating,
    errorMsg,
    setErrorMsg,
    dialogRef,
    effectiveTarget,
    isSameAsSource,
    migrationOptions,
    previewResult,
    canProceed,
    handleConfirmExecute,
    extraFamilyCount,
    heading,
    // passthrough for convenience
    snapshot,
    sourceSpecies,
    mode,
    onClose,
  };
}

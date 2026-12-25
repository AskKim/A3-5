/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Edits the biological schedule of a species - gestation length, milestones - and its master task list.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Custom Livestock & Species Biological Schedule / Master Task List Milestone Editor Modal.
 *
 * Portable UI Note: Maps cleanly to React Native `Modal` + `ScrollView` + `TextInput` + `Pressable`.
 */

import React, { useId, useMemo, useRef, useState } from 'react';
import {
  Animal,
  BreedMilestoneOffsetOverride,
  BreedScheduleOverride,
  EarNumberUniquenessLevel,
  generateUuid,
  isSameSpecies,
  MilestoneRelativeTo,
  normalizeBreedScheduleOverrides,
  normalizeCrossbreedSettings,
  normalizeEarNumberUniqueness,
  normalizeRecordStillbornOffspring,
  nowIsoUtc,
  PREDEFINED_SPECIES_PRESETS,
  SpeciesMilestoneTemplate,
  SpeciesProfile,
  TaskCategory,
  TaskPriority,
  WeightUnit,
} from '../../domain/models';
import { SLUG_NON_ALNUM_PATTERN } from '../../domain/inputSanitization';
import { listEarNumberClashGroups } from '../../domain/animalConflicts';
import { useAsyncSubmitLock } from '@utils/useAsyncSubmitLock';

const DEFAULT_CUSTOM_MILESTONES: SpeciesMilestoneTemplate[] = [
  {
    label: 'Confirm Pregnancy / Fertility Check',
    relativeTo: 'AFTER_BRED',
    daysOffset: 21,
    category: 'Palpation',
    priority: 'Normal',
  },
  {
    label: 'Prepare Birthing Pen / Nest Area',
    relativeTo: 'BEFORE_BIRTH',
    daysOffset: 5,
    category: 'Nestbox',
    priority: 'High',
  },
  {
    label: 'Wean & Weigh Offspring',
    relativeTo: 'AFTER_BIRTH',
    daysOffset: 56,
    category: 'Weaning',
    priority: 'High',
  },
];

export interface UseSpeciesEditorFormArgs {
  initialProfile: SpeciesProfile | null;
  existingNames: string[];
  initialCalendarCode?: string;
  calendarCodeOwner?: (code: string, speciesName: string) => string | null;
  onSave: (profile: SpeciesProfile) => Promise<boolean | void> | boolean | void;
  onSaveCalendarCode?: (speciesName: string, code: string) => void;
  speciesAnimals?: Animal[];
  onClose: () => void;
}

export function useSpeciesEditorForm({
  initialProfile,
  existingNames,
  initialCalendarCode,
  calendarCodeOwner,
  onSave,
  onSaveCalendarCode,
  speciesAnimals,
  onClose,
}: UseSpeciesEditorFormArgs) {
  const baseId = useId();
  const submitLock = useAsyncSubmitLock();
  const isEditing = Boolean(initialProfile);

  const [creationMode, setCreationMode] = useState<'custom' | 'preset'>('preset');

  const [name, setName] = useState(initialProfile?.name || '');
  const [defaultAnimalPrefix, setDefaultAnimalPrefix] = useState(
    initialProfile?.defaultAnimalPrefix || ''
  );
  const [preferredUnit, setPreferredUnit] = useState<WeightUnit | ''>(
    initialProfile?.preferredUnit || ''
  );
  const [confirmRemoveSpecies, setConfirmRemoveSpecies] = useState(false);
  const [gestationDays, setGestationDays] = useState(
    String(initialProfile?.gestationDays ?? 114)
  );
  const [weanDays, setWeanDays] = useState(
    String(initialProfile?.weanDaysAfterBirth ?? 56)
  );
  const [rebreedDays, setRebreedDays] = useState(
    String(initialProfile?.rebreedDaysAfterBirth ?? 45)
  );
  const [maturityDays, setMaturityDays] = useState(
    initialProfile?.maturityDays && initialProfile.maturityDays > 0
      ? String(initialProfile.maturityDays)
      : ''
  );
  const [juniorAgeMonths, setJuniorAgeMonths] = useState(
    initialProfile?.juniorAgeMonths && initialProfile.juniorAgeMonths > 0
      ? String(initialProfile.juniorAgeMonths)
      : ''
  );
  const [birthEventLabel, setBirthEventLabel] = useState(
    initialProfile?.birthEventLabel || 'Birth'
  );
  const [maleLabel, setMaleLabel] = useState(initialProfile?.maleLabel || 'Sire');
  const [femaleLabel, setFemaleLabel] = useState(initialProfile?.femaleLabel || 'Dam');
  const [offspringLabel, setOffspringLabel] = useState(
    initialProfile?.offspringLabel || 'Offspring'
  );
  const [breedsCsv, setBreedsCsv] = useState(
    initialProfile?.exampleBreeds?.join(', ') || ''
  );
  const [milestones, setMilestones] = useState<SpeciesMilestoneTemplate[]>(
    initialProfile?.milestones
      ? [...initialProfile.milestones]
      : DEFAULT_CUSTOM_MILESTONES.map((m) => ({ ...m }))
  );
  const [breedOverrides, setBreedOverrides] = useState<BreedScheduleOverride[]>(() =>
    normalizeBreedScheduleOverrides(initialProfile?.breedOverrides)
  );
  const [calendarCode, setCalendarCode] = useState(initialCalendarCode ?? '');
  const [earNumberUniqueness, setEarNumberUniqueness] = useState<EarNumberUniquenessLevel>(
    normalizeEarNumberUniqueness(initialProfile?.earNumberUniqueness)
  );
  const [recordStillbornOffspring, setRecordStillbornOffspring] = useState(
    normalizeRecordStillbornOffspring(initialProfile?.recordStillbornOffspring)
  );
  const earNumberClashes = useMemo(() => {
    const scope = (name || initialProfile?.name || '').trim();
    const scoped = scope
      ? (speciesAnimals ?? []).filter((a) => isSameSpecies(a.species, scope))
      : [];
    return listEarNumberClashGroups(scoped, earNumberUniqueness);
  }, [speciesAnimals, name, initialProfile?.name, earNumberUniqueness]);

  // Two or three alphanumerics is the whole code grammar; the uniqueness answer comes from the host,
  // which owns the settings map (and answers null for "free" or "your own code").
  const cleanedCalendarCode = calendarCode.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 3);
  const showCalendarCode = Boolean(calendarCodeOwner && onSaveCalendarCode);
  const heldCodeOwner =
    showCalendarCode && cleanedCalendarCode.length >= 2
      ? calendarCodeOwner?.(cleanedCalendarCode, initialProfile?.name ?? name) ?? null
      : null;

  // Draft milestone rule inputs
  const [ruleLabel, setRuleLabel] = useState('');
  const [ruleRelativeTo, setRuleRelativeTo] = useState<MilestoneRelativeTo>('BEFORE_BIRTH');
  const [ruleDays, setRuleDays] = useState('3');
  const [ruleCategory, setRuleCategory] = useState<TaskCategory>('Care');
  const [rulePriority, setRulePriority] = useState<TaskPriority>('High');

  // Draft per-breed override inputs
  const [overrideBreed, setOverrideBreed] = useState('');
  const [overrideGestation, setOverrideGestation] = useState('');
  const [overrideWean, setOverrideWean] = useState('');
  const [overrideRebreed, setOverrideRebreed] = useState('');
  const [overrideMaturity, setOverrideMaturity] = useState('');
  const [overrideMilestoneOffsets, setOverrideMilestoneOffsets] = useState<Record<string, string>>(
    {}
  );
  const [overrideError, setOverrideError] = useState('');

  const [errorMsg, setErrorMsg] = useState('');

  const clearBreedOverrideDraft = () => {
    setOverrideBreed('');
    setOverrideGestation('');
    setOverrideWean('');
    setOverrideRebreed('');
    setOverrideMaturity('');
    setOverrideMilestoneOffsets({});
    setOverrideError('');
  };

  const resetToCustomBlank = () => {
    setCreationMode('custom');
    setErrorMsg('');
    setName('');
    setDefaultAnimalPrefix('');
    setPreferredUnit('');
    setGestationDays('114');
    setWeanDays('56');
    setRebreedDays('45');
    setMaturityDays('');
    setBirthEventLabel('Birth');
    setMaleLabel('Sire');
    setFemaleLabel('Dam');
    setOffspringLabel('Offspring');
    setBreedsCsv('');
    setMilestones(DEFAULT_CUSTOM_MILESTONES.map((m) => ({ ...m })));
    setBreedOverrides([]);
    clearBreedOverrideDraft();
  };

  const applyPreset = (presetName: string) => {
    const preset = PREDEFINED_SPECIES_PRESETS.find((p) => p.name === presetName);
    if (!preset) return;
    setErrorMsg('');
    const alreadyExists = existingNames.some((n) => isSameSpecies(n, preset.name));
    setName(alreadyExists ? `${preset.name} (Custom)` : preset.name);
    setPreferredUnit(preset.preferredUnit || '');
    setGestationDays(String(preset.gestationDays));
    setRebreedDays(String(preset.rebreedDaysAfterBirth));
    setWeanDays(String(preset.weanDaysAfterBirth));
    setMaturityDays(
      preset.maturityDays && preset.maturityDays > 0 ? String(preset.maturityDays) : ''
    );
    setJuniorAgeMonths(
      preset.juniorAgeMonths && preset.juniorAgeMonths > 0 ? String(preset.juniorAgeMonths) : ''
    );
    setBirthEventLabel(preset.birthEventLabel);
    setMaleLabel(preset.maleLabel);
    setFemaleLabel(preset.femaleLabel);
    setOffspringLabel(preset.offspringLabel);
    setBreedsCsv(preset.exampleBreeds.join(', '));
    setMilestones(preset.milestones.map((m) => ({ ...m })));
    setBreedOverrides(normalizeBreedScheduleOverrides(preset.breedOverrides));
    clearBreedOverrideDraft();
  };

  const handleAddMilestone = () => {
    if (!ruleLabel.trim()) return;
    if (milestones.length >= 15) return;
    setMilestones((prev) => [
      ...prev,
      {
        label: ruleLabel.trim(),
        relativeTo: ruleRelativeTo,
        daysOffset: Math.max(0, Number(ruleDays) || 0),
        category: ruleCategory,
        priority: rulePriority,
      },
    ]);
    setRuleLabel('');
  };

  const loadBreedOverrideIntoDraft = (ov: BreedScheduleOverride) => {
    setOverrideBreed(ov.breed);
    setOverrideGestation(ov.gestationDays ? String(ov.gestationDays) : '');
    setOverrideWean(ov.weanDaysAfterBirth ? String(ov.weanDaysAfterBirth) : '');
    setOverrideRebreed(
      ov.rebreedDaysAfterBirth !== undefined ? String(ov.rebreedDaysAfterBirth) : ''
    );
    setOverrideMaturity(ov.maturityDays ? String(ov.maturityDays) : '');
    const nextOffsets: Record<string, string> = {};
    for (const mo of ov.milestoneOverrides ?? []) {
      const matchingRule = milestones.find(
        (m) => m.label.trim().toLowerCase() === mo.label.trim().toLowerCase()
      );
      nextOffsets[matchingRule ? matchingRule.label : mo.label] = String(mo.daysOffset);
    }
    setOverrideMilestoneOffsets(nextOffsets);
    setOverrideError('');
  };

  const [blockedBreedOverrideKey, setBlockedBreedOverrideKey] = useState<string | null>(null);
  const lastBreedOverrideRef = useRef<{ key: string; at: number } | null>(null);
  const breedOverrideKey = JSON.stringify({
    breed: overrideBreed,
    gestation: overrideGestation,
    wean: overrideWean,
    rebreed: overrideRebreed,
    maturity: overrideMaturity,
    offsets: overrideMilestoneOffsets,
  });

  const handleSaveBreedOverride = () => {
    const now = Date.now();
    const last = lastBreedOverrideRef.current;
    if (last && last.key === breedOverrideKey && now - last.at < 400) return;
    lastBreedOverrideRef.current = { key: breedOverrideKey, at: now };
    setBlockedBreedOverrideKey(breedOverrideKey);
    window.setTimeout(
      () => setBlockedBreedOverrideKey((cur) => (cur === breedOverrideKey ? null : cur)),
      400
    );
    const cleanBreed = overrideBreed.trim();
    if (!cleanBreed) {
      setOverrideError('Enter a breed name before saving a breed override.');
      return;
    }

    const milestoneOverrides: BreedMilestoneOffsetOverride[] = [];
    for (const rule of milestones) {
      const rawVal = (overrideMilestoneOffsets[rule.label] ?? '').trim();
      if (!rawVal) continue;
      const parsed = Number(rawVal);
      if (Number.isFinite(parsed) && parsed >= 0) {
        milestoneOverrides.push({
          label: rule.label,
          daysOffset: Math.min(700, Math.round(parsed)),
        });
      }
    }

    const candidate: BreedScheduleOverride = {
      breed: cleanBreed,
      gestationDays: overrideGestation.trim() ? Number(overrideGestation) : undefined,
      weanDaysAfterBirth: overrideWean.trim() ? Number(overrideWean) : undefined,
      rebreedDaysAfterBirth: overrideRebreed.trim() ? Number(overrideRebreed) : undefined,
      maturityDays: overrideMaturity.trim() ? Number(overrideMaturity) : undefined,
      milestoneOverrides: milestoneOverrides.length > 0 ? milestoneOverrides : undefined,
    };

    const validated = normalizeBreedScheduleOverrides([candidate]);
    if (validated.length === 0) {
      setOverrideError(
        'Enter at least one gestation, weaning, rebreed, maturity, or milestone day override.'
      );
      return;
    }

    const savedItem = validated[0];
    setBreedOverrides((prev) => {
      const key = savedItem.breed.toLowerCase();
      const filtered = prev.filter((item) => item.breed.trim().toLowerCase() !== key);
      return normalizeBreedScheduleOverrides([...filtered, savedItem]);
    });
    clearBreedOverrideDraft();
  };

  const breedSuggestions = breedsCsv
    .split(',')
    .map((b) => b.trim())
    .filter(Boolean);

  const submitSpeciesEditor = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = name.trim();
    if (!cleanName) {
      setErrorMsg('Please enter a species name (e.g. Horse, Quail, Mini Donkey).');
      return;
    }
    const duplicate = existingNames.some(
      (existing) =>
        isSameSpecies(existing, cleanName) &&
        (!isEditing || !isSameSpecies(existing, initialProfile?.name))
    );
    if (duplicate) {
      setErrorMsg(`"${cleanName}" is already set up in this app. Choose a distinct name.`);
      return;
    }

    await submitLock.runLocked(async () => {
      const parsedBreeds = breedsCsv
        .split(',')
        .map((b) => b.trim())
        .filter(Boolean);

      const slug = cleanName.toLowerCase().replace(SLUG_NON_ALNUM_PATTERN, '-').replace(/^-|-$/g, '');
      const ts = nowIsoUtc();

      const saved = await onSave({
        id: initialProfile?.id || `species-${slug || generateUuid()}`,
        sortOrder: initialProfile?.sortOrder,
        name: cleanName,
        defaultAnimalPrefix: defaultAnimalPrefix.trim(),
        preferredUnit: preferredUnit || undefined,
        memoText: initialProfile?.memoText ?? '',
        memoUpdatedAt: initialProfile?.memoUpdatedAt ?? '',
        gestationDays: Math.max(1, Number(gestationDays) || 31),
        rebreedDaysAfterBirth: Math.max(0, Number(rebreedDays) || 28),
        weanDaysAfterBirth: Math.max(1, Number(weanDays) || 42),
        maturityDays:
          Number(maturityDays) > 0 ? Math.max(1, Math.round(Number(maturityDays))) : undefined,
        juniorAgeMonths:
          Number(juniorAgeMonths) > 0
            ? Math.min(24, Math.max(1, Math.round(Number(juniorAgeMonths))))
            : undefined,
        birthEventLabel: birthEventLabel.trim() || 'Birth',
        maleLabel: maleLabel.trim() || 'Male',
        femaleLabel: femaleLabel.trim() || 'Female',
        offspringLabel: offspringLabel.trim() || 'Offspring',
        exampleBreeds: parsedBreeds,
        // HIDE-CROSSBREED-1: the controls are hidden for V3, so a stored block is kept as-is and
        // never edited here; a new species gets the normalized defaults.
        crossbreed: normalizeCrossbreedSettings(initialProfile?.crossbreed),
        milestones,
        breedOverrides: normalizeBreedScheduleOverrides(breedOverrides),
        earNumberUniqueness,
        recordStillbornOffspring,
        createdAt: initialProfile?.createdAt || ts,
        updatedAt: ts,
      });
      if (saved !== false) {
        // The code is written with the species, not before it: a refused save leaves the map alone,
        // and a code another species already holds is dropped rather than stolen (the hint says so).
        const nextCode = calendarCode.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 3);
        const ownedBy =
          nextCode.length >= 2
            ? calendarCodeOwner?.(nextCode, initialProfile?.name ?? cleanName) ?? null
            : null;
        if (
          onSaveCalendarCode &&
          !ownedBy &&
          nextCode !== (initialCalendarCode ?? '')
        ) {
          onSaveCalendarCode(cleanName, nextCode);
        }
        onClose();
      }
    });
  };

  return {
    baseId, submitLock, isEditing,
    creationMode, setCreationMode,
    name, setName, defaultAnimalPrefix, setDefaultAnimalPrefix,
    preferredUnit, setPreferredUnit, confirmRemoveSpecies, setConfirmRemoveSpecies,
    gestationDays, setGestationDays, weanDays, setWeanDays,
    rebreedDays, setRebreedDays, maturityDays, setMaturityDays,
    juniorAgeMonths, setJuniorAgeMonths, birthEventLabel, setBirthEventLabel,
    maleLabel, setMaleLabel, femaleLabel, setFemaleLabel,
    offspringLabel, setOffspringLabel, breedsCsv, setBreedsCsv,
    milestones, setMilestones, breedOverrides, setBreedOverrides,
    calendarCode, setCalendarCode, earNumberUniqueness, setEarNumberUniqueness,
    recordStillbornOffspring, setRecordStillbornOffspring, earNumberClashes,
    showCalendarCode, heldCodeOwner, errorMsg, setErrorMsg,
    ruleLabel, setRuleLabel, ruleRelativeTo, setRuleRelativeTo,
    ruleDays, setRuleDays, ruleCategory, setRuleCategory,
    rulePriority, setRulePriority, overrideBreed, setOverrideBreed,
    overrideGestation, setOverrideGestation, overrideWean, setOverrideWean,
    overrideRebreed, setOverrideRebreed, overrideMaturity, setOverrideMaturity,
    overrideMilestoneOffsets, setOverrideMilestoneOffsets, overrideError, setOverrideError,
    blockedBreedOverrideKey, breedOverrideKey, breedSuggestions,
    clearBreedOverrideDraft, resetToCustomBlank, applyPreset,
    handleAddMilestone, loadBreedOverrideIntoDraft, handleSaveBreedOverride,
    submitSpeciesEditor,
  };
}

export type SpeciesEditorFormState = ReturnType<typeof useSpeciesEditorForm>;

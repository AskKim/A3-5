/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The animal editor modal's field inputs — weight unit and weight error, the three birth-date boxes, and the species labels, currency and age warning shown beside them.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Split out of `useAnimalEditorModalState.ts` so the field-input concern owns its own imports.
 * Behaviour, limits and messages are unchanged.
 */
import { useEffect, useRef, useState, type FocusEvent } from 'react';
import {
  AnimalStatus,
  SpeciesProfile,
  WeightUnit,
  getSpeciesIdentifierLabels,
  normalizeCurrencyCode,
  speciesAgeWarning,
} from '../../domain/models';
import {
  getWeightInputError,
  getWeightInputMeta,
} from '../../domain/models/weightInput';
import { todayDateIso } from '../../domain/models/helpers';
import { isAppRouteEnabled } from '../../app/ModuleHider';

export function splitIsoDateParts(value: string): { month: string; day: string; year: string } {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return { month: '', day: '', year: '' };
  return { year: match[1], month: match[2], day: match[3] };
}

function joinIsoDateParts(parts: { month: string; day: string; year: string }): string {
  const month = parts.month.trim();
  const day = parts.day.trim();
  const year = parts.year.trim();
  if (!/^\d{4}$/.test(year) || !/^\d{1,2}$/.test(month) || !/^\d{1,2}$/.test(day)) return '';
  const mm = month.padStart(2, '0');
  const dd = day.padStart(2, '0');
  const parsed = new Date(`${year}-${mm}-${dd}T00:00:00Z`);
  if (
    Number.isNaN(parsed.getTime()) ||
    parsed.getUTCFullYear() !== Number(year) ||
    parsed.getUTCMonth() + 1 !== Number(mm) ||
    parsed.getUTCDate() !== Number(dd)
  ) {
    return '';
  }
  return `${year}-${mm}-${dd}`;
}

export interface AnimalEditorFieldInputsParams {
  birthDateIso: string;
  setBirthDateIso: (iso: string) => void;
  weightInput: string;
  preferredUnit: WeightUnit;
  speciesProfile: SpeciesProfile;
  archived: boolean;
  status: AnimalStatus;
  currencyCode?: string;
}

export function useAnimalEditorFieldInputs(
  birthDateIso: string,
  setBirthDateIso: (value: string) => void,
  weightInput: string,
  preferredUnit: WeightUnit,
  speciesProfile: SpeciesProfile,
  archived: boolean,
  status: AnimalStatus,
  currencyCode?: string
) {
  // The form's own weight unit. It starts on the species' unit and the keeper can change it here,
  // because a record typed from a scale that reads kilograms should not need a Settings trip first.
  const [weightUnit, setWeightUnit] = useState<WeightUnit>(preferredUnit);
  const weightMeta = getWeightInputMeta(weightUnit);
  const weightError = getWeightInputError(weightInput, weightUnit);
  const [birthDateParts, setBirthDateParts] = useState(() => splitIsoDateParts(birthDateIso));
  const lastEmittedBirthDateIsoRef = useRef(birthDateIso);
  const birthPickerInputRef = useRef<HTMLInputElement | null>(null);
  const birthMonthInputRef = useRef<HTMLInputElement | null>(null);
  const birthDayInputRef = useRef<HTMLInputElement | null>(null);
  const birthYearInputRef = useRef<HTMLInputElement | null>(null);
  useEffect(() => {
    if (birthDateIso === lastEmittedBirthDateIsoRef.current) return;
    lastEmittedBirthDateIsoRef.current = birthDateIso;
    setBirthDateParts(splitIsoDateParts(birthDateIso));
  }, [birthDateIso]);
  // Tap/focus prehighlights the existing text in the part, so typing a new date replaces it.
  const selectBirthDatePart = (event: FocusEvent<HTMLInputElement>) => {
    event.currentTarget.select();
  };
  const handleBirthDatePartChange = (part: 'month' | 'day' | 'year', value: string) => {
    const next = { ...birthDateParts, [part]: value.replace(/[^\d]/g, '') };
    setBirthDateParts(next);
    const iso = joinIsoDateParts(next);
    lastEmittedBirthDateIsoRef.current = iso;
    setBirthDateIso(iso);
    const partLimit = part === 'year' ? 4 : 2;
    if (next[part].length === partLimit && birthDateParts[part].length < partLimit) {
      if (part === 'month') birthDayInputRef.current?.focus();
      else if (part === 'day') birthYearInputRef.current?.focus();
    }
  };
  const openBirthDatePicker = () => {
    const picker = birthPickerInputRef.current;
    if (!picker) return;
    const pickerWithSupport = picker as HTMLInputElement & { showPicker?: () => void };
    if (typeof pickerWithSupport.showPicker === 'function') {
      pickerWithSupport.showPicker();
    } else {
      picker.focus();
    }
  };
  const showsEnabled = isAppRouteEnabled('shows');
  const idLabels = getSpeciesIdentifierLabels(speciesProfile.name);
  const resolvedCurrency = normalizeCurrencyCode(currencyCode, 'USD');
  const ageWarning = speciesAgeWarning(birthDateIso, speciesProfile.name, archived ? undefined : status, todayDateIso());

  return [
    weightUnit,
    setWeightUnit,
    weightMeta,
    weightError,
    birthDateParts,
    setBirthDateParts,
    lastEmittedBirthDateIsoRef,
    birthPickerInputRef,
    birthMonthInputRef,
    birthDayInputRef,
    birthYearInputRef,
    selectBirthDatePart,
    handleBirthDatePartChange,
    openBirthDatePicker,
    showsEnabled,
    idLabels,
    resolvedCurrency,
    ageWarning,
  ] as const;
}

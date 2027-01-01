/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The shared weight field: a number box with a unit drop-down beside it,
 * thumb-sized targets and a gloved-thumb gap, used everywhere a keeper types a weight.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * One weight field reads the single unit list from `@domain/models` (`WEIGHT_UNIT_OPTIONS`) and
 * converts the shown number with `convertWeightInputUnit` when the unit changes, so the typed
 * weight keeps its grams. The wrapper announces the weight and unit together, such as
 * "Weight, 4.5 pounds", and the unit select names what it changes.
 */

import type { Ref } from 'react';
import { WEIGHT_UNIT_OPTIONS, type WeightUnit } from '../domain/models';
import { convertWeightInputUnit } from '../domain/models/weightInput';

/** Group label for a weight box and its unit control: "Weight, 4.5 pounds". */
function weightFieldGroupLabel(input: string, unit: WeightUnit): string {
  const spoken =
    unit === 'lbs' ? 'pounds' : unit === 'kg' ? 'kilograms' : unit === 'grams' ? 'grams' : 'pounds and ounces';
  return `Weight, ${input.trim() || '0'} ${spoken}`;
}

const UNIT_CHOICE_LABEL: Record<WeightUnit, string> = {
  lbs_oz: 'lb + oz',
  lbs_oz_hash: 'lb + oz (7#6)',
  lbs: 'lb',
  kg: 'kg',
  grams: 'g',
};

interface WeightFieldProps {
  id: string;
  value: string;
  unit: WeightUnit;
  placeholder: string;
  onValueChange: (value: string) => void;
  onUnitChange: (unit: WeightUnit) => void;
  inputRef?: Ref<HTMLInputElement> | undefined;
  ariaInvalid?: boolean | undefined;
  ariaDescribedBy?: string | undefined;
  ariaLabel?: string | undefined;
}

export function WeightField({
  id,
  value,
  unit,
  placeholder,
  onValueChange,
  onUnitChange,
  inputRef,
  ariaInvalid,
  ariaDescribedBy,
  ariaLabel = 'Weight',
}: WeightFieldProps) {
  return (
    <div
      role="group"
      aria-label={weightFieldGroupLabel(value, unit)}
      className="flex flex-wrap items-stretch gap-4"
    >
      <input
        ref={inputRef}
        id={id}
        type="text"
        inputMode={unit === 'lbs_oz_hash' ? 'text' : 'decimal'}
        aria-label={ariaLabel}
        aria-invalid={ariaInvalid ? true : undefined}
        aria-describedby={ariaDescribedBy}
        placeholder={placeholder}
        value={value}
        onChange={(e) => onValueChange(e.target.value)}
        className="flex-1 min-w-[7rem] min-h-[48px] px-2.5 sm:px-3 py-2 rounded-xl bg-[var(--workspace-surface)] border border-[var(--workspace-border)] text-xs sm:text-sm font-mono tabular-nums"
      />
      <select
        id={`${id}-unit`}
        aria-label="Weight unit"
        value={unit}
        onChange={(e) => {
          const nextUnit = e.target.value as WeightUnit;
          onValueChange(convertWeightInputUnit(value, unit, nextUnit));
          onUnitChange(nextUnit);
        }}
        className="shrink-0 min-h-[48px] min-w-[44px] pl-3 pr-8 sm:pl-3 sm:pr-9 py-2 rounded-xl border border-[var(--workspace-border)] text-[11px] sm:text-sm font-medium"
      >
        {WEIGHT_UNIT_OPTIONS.map((option) => (
          <option key={option.value} value={option.value} aria-label={option.label}>
            {UNIT_CHOICE_LABEL[option.value]}
          </option>
        ))}
      </select>
      {unit === 'lbs_oz_hash' && (
        <p className="basis-full text-xs text-[var(--workspace-muted)]">
          In the 7#6 format, the number before # is pounds and the number after # is ounces.
        </p>
      )}
    </div>
  );
}

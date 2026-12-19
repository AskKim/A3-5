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
export function weightFieldGroupLabel(input: string, unit: WeightUnit): string {
  const spoken =
    unit === 'lbs' ? 'pounds' : unit === 'kg' ? 'kilograms' : unit === 'grams' ? 'grams' : 'pounds and ounces';
  return `Weight, ${input.trim() || '0'} ${spoken}`;
}

export interface WeightFieldProps {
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
      className="flex items-stretch gap-4"
    >
      <input
        ref={inputRef}
        id={id}
        type="text"
        inputMode="text"
        aria-label={ariaLabel}
        aria-invalid={ariaInvalid ? true : undefined}
        aria-describedby={ariaDescribedBy}
        placeholder={placeholder}
        value={value}
        onChange={(e) => onValueChange(e.target.value)}
        className="flex-1 min-w-[44px] min-h-[48px] px-3 py-2 rounded-xl bg-[var(--workspace-surface)] border border-[var(--workspace-border)] text-sm font-mono tabular-nums"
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
        className="min-h-[48px] min-w-[44px] max-w-[48%] shrink-0 px-2.5 py-2 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-sm font-medium"
      >
        {WEIGHT_UNIT_OPTIONS.map((option) => (
          <option key={option.value} value={option.value} aria-label={option.label}>
            {option.shortLabel}
          </option>
        ))}
      </select>
    </div>
  );
}

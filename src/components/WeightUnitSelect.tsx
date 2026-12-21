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
  lbs_oz: 'lb + oz (10.5)',
  lbs_oz_hash: 'lb + oz (7#6)',
  lbs: 'lb',
  kg: 'kg',
  grams: 'g',
};

/** Small inline chevron: the native select arrow is removed at 200% phone width so the unit word fits. */
const SELECT_CHEVRON =
  "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='10' height='6' viewBox='0 0 10 6'%3E%3Cpath d='M1 1l4 4 4-4' fill='none' stroke='%238a8a8a' stroke-width='1.5' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E\")";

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
      className="flex flex-wrap items-stretch gap-4"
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
        className="flex-1 basis-full min-w-[44px] min-h-[48px] px-1 sm:px-2.5 py-2 rounded-xl bg-[var(--workspace-surface)] border border-[var(--workspace-border)] text-xs sm:text-sm font-mono tabular-nums"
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
        className="basis-full min-h-[48px] min-w-[44px] shrink-0 appearance-none pl-1 pr-3.5 sm:pl-2 sm:pr-5 py-2 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-[11px] sm:text-sm font-medium"
        style={{
          backgroundImage: SELECT_CHEVRON,
          backgroundRepeat: 'no-repeat',
          backgroundPosition: 'right 3px center',
          backgroundSize: '9px 5px',
        }}
      >
        {WEIGHT_UNIT_OPTIONS.map((option) => (
          <option key={option.value} value={option.value} aria-label={option.label}>
            {UNIT_CHOICE_LABEL[option.value]}
          </option>
        ))}
      </select>
    </div>
  );
}

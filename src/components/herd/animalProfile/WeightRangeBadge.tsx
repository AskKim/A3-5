/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Shows a text-and-icon breed weight range badge beside an animal's weight and
 * a small "Edit Breed Range" editor with the keeper's own per-breed bounds.
 * PART 2 — FOR AI / DEVELOPERS: WO-74. No seeded standards; bounds come from saved overrides.
 */
import { useId, useState } from 'react';
import { ArrowDown, ArrowUp, CircleCheck } from 'lucide-react';
import { formatWeight } from '../../../domain/models';
import type { WeightUnit } from '../../../domain/models';
import { parseWeightInputToGrams } from '../../../domain/models/weightInput';
import {
  evaluateWeightAgainstBounds,
  loadBreedWeightRange,
  saveBreedWeightRange,
} from '../../../domain/weightRangeCheck';
import { CLASSES } from './classes';

const BAD_WEIGHT = 'Type like 9.5 or 9#5.';

export function WeightRangeBadge({
  breed,
  weightGrams,
  weightUnit,
}: {
  breed: string | undefined;
  weightGrams: number;
  weightUnit: WeightUnit;
}) {
  const key = (breed || '').trim();
  const id = useId();
  const [open, setOpen] = useState(false);
  const [msg, setMsg] = useState('');
  if (!key) return null;

  const bounds = loadBreedWeightRange(key);
  const lo = bounds && bounds.minGrams;
  const hi = bounds && bounds.maxGrams;
  const { status: st, deltaGrams } = evaluateWeightAgainstBounds({ weightGrams, minGrams: lo, maxGrams: hi });
  const Icon = st === 'under' ? ArrowDown : st === 'over' ? ArrowUp : CircleCheck;
  const label = st === 'in-range' ? 'In Range' : st === 'under' ? 'Under Min' : st === 'over' ? 'Over Max' : '';

  return (
    <div>
      {label && (
        <div>
          <Icon />
          {` ${label}${st === 'in-range' ? '' : ` · ${formatWeight(Math.abs(deltaGrams), weightUnit)} ${st === 'under' ? 'under min' : 'over max'}`}`}
        </div>
      )}
      <button
        onClick={() => setOpen(!open)}
        aria-expanded={open}
        className={CLASSES.a}
      >
        Edit Breed Range
      </button>
      {open && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const data = new FormData(e.currentTarget);
            const a = String(data.get('min') || '').trim();
            const b = String(data.get('max') || '').trim();
            const min = a ? parseWeightInputToGrams(a, weightUnit) : 0;
            const max = b ? parseWeightInputToGrams(b, weightUnit) : 0;
            if ((a && min <= 0) || (b && max <= 0)) {
              setMsg(BAD_WEIGHT);
              return;
            }
            const ok = saveBreedWeightRange(key, { minGrams: min || null, maxGrams: max || null });
            setOpen(false);
            setMsg(ok ? (min || max ? 'Saved.' : 'Cleared.') : 'Not saved.');
          }}
        >
          {(
            [
              ['min', 'Min', lo],
              ['max', 'Max', hi],
            ] as const
          ).map(([name, text, grams]) => (
            <div key={name}>
              <label htmlFor={`${id}${name}`}>
                {text}
              </label>
              <input
                id={`${id}${name}`}
                name={name}
                inputMode="decimal"
                defaultValue={grams ? formatWeight(grams, weightUnit) : ''}
                className={CLASSES.a}
              />
            </div>
          ))}
          <button className={CLASSES.a}>Save</button>
        </form>
      )}
      {msg && (
        <p role="status" aria-live="polite">
          {msg}
        </p>
      )}
    </div>
  );
}

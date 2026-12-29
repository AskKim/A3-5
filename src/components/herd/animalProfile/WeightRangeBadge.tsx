/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Shows a text-and-symbol breed weight range badge beside an animal's weight
 * and a small "Edit Breed Range" editor with the keeper's own per-breed bounds.
 * PART 2 — FOR AI / DEVELOPERS: WO-74. No seeded standards; bounds come from saved overrides.
 */
import { useState } from 'react';
import { formatWeight } from '../../../domain/models';
import type { WeightUnit } from '../../../domain/models';
import { parseWeightInputToGrams } from '../../../domain/models/weightInput';
import {
  breedWeightRange,
  evaluateWeightAgainstBounds,
  type WeightRangeStatus,
} from '../../../domain/weightRangeCheck';
import { CLASSES } from './classes';

export function WeightRangeBadge({
  b: breed,
  w: weightGrams,
  u: weightUnit,
}: {
  b: string | undefined;
  w: number;
  u: WeightUnit;
}) {
  const [msg, setMsg] = useState<string[]>();
  if (!breed) return null;

  const [lo, hi] = breedWeightRange(breed);
  const s = evaluateWeightAgainstBounds({ weightGrams, minGrams: lo, maxGrams: hi });
  const d = formatWeight(Math.abs(s.deltaGrams), weightUnit);
  const badge =
    (
      {
        'in-range': '✓ In Range',
        under: `▼ Under Min · ${d} under`,
        over: `▲ Over Max · ${d} over`,
      } as Partial<Record<WeightRangeStatus, string>>
    )[s.status] || '';

  return (
    <div>
      {badge}
      <details>
        <summary className={CLASSES.a}>Edit Breed Range</summary>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const f = e.currentTarget.elements as unknown as Record<'min' | 'max', HTMLInputElement>;
            const a = f.min.value;
            const z = f.max.value;
            const min = parseWeightInputToGrams(a, weightUnit);
            const max = parseWeightInputToGrams(z, weightUnit);
            setMsg(
              a && !min || z && !max || !breedWeightRange(breed, min, max)
                ? ['Failed']
                : ['Saved']
            );
          }}
        >
          {(['min', 'max'] as const).map((name) => (
            <label key={name} htmlFor={name}>
              {name}
              <input id={name} className={CLASSES.a} />
            </label>
          ))}
          <button className={CLASSES.a}>Save</button>
        </form>
      </details>
      {msg && (
        <p role="status" aria-live="polite">
          {msg[0]}
        </p>
      )}
    </div>
  );
}

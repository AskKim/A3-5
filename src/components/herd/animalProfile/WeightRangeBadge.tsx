/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Shows a calm text-and-icon badge beside an animal's weight when the keeper
 * has set a breed weight range, plus a small "Edit Breed Range" editor to set or clear it.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * WO-74. No breed standard numbers are seeded (none exist in `arbaBreeds.ts`); every bound comes
 * from the keeper's saved override keyed by breed. Weights are parsed and formatted only through
 * `parseWeightInputToGrams` / `formatWeight` so `9#5` and `9.5` stay distinct.
 */
import { useEffect, useId, useState } from 'react';
import { ArrowDownCircle, ArrowUpCircle, CheckCircle2, ChevronDown, ChevronUp } from 'lucide-react';
import { formatWeight } from '../../../domain/models';
import type { WeightUnit } from '../../../domain/models';
import {
  formatWeightInputValue,
  getWeightInputMeta,
  parseWeightInputToGrams,
} from '../../../domain/models/weightInput';
import {
  evaluateWeightAgainstBounds,
  loadBreedWeightRange,
  saveBreedWeightRange,
} from '../../../domain/weightRangeCheck';
import type { BreedWeightRange } from '../../../domain/weightRangeCheck';

interface WeightRangeBadgeProps {
  breed: string | undefined;
  weightGrams: number;
  weightUnit: WeightUnit;
}

export function WeightRangeBadge({ breed, weightGrams, weightUnit }: WeightRangeBadgeProps) {
  const breedKey = (breed ?? '').trim();
  const panelId = useId();
  const minId = useId();
  const maxId = useId();
  const [bounds, setBounds] = useState<BreedWeightRange | null>(() =>
    breedKey ? loadBreedWeightRange(breedKey) : null
  );
  const [open, setOpen] = useState(false);
  const [minInput, setMinInput] = useState('');
  const [maxInput, setMaxInput] = useState('');
  const [error, setError] = useState('');
  const [announcement, setAnnouncement] = useState('');

  useEffect(() => {
    setBounds(breedKey ? loadBreedWeightRange(breedKey) : null);
    setOpen(false);
    setMinInput('');
    setMaxInput('');
    setError('');
    setAnnouncement('');
  }, [breedKey]);

  if (!breedKey) return null;

  const result = evaluateWeightAgainstBounds({
    weightGrams,
    minGrams: bounds?.minGrams,
    maxGrams: bounds?.maxGrams,
  });
  const showBadge = result.status === 'in-range' || result.status === 'under' || result.status === 'over';
  const badgeLabel =
    result.status === 'in-range' ? 'In Range' : result.status === 'under' ? 'Under Min' : 'Over Max';
  const deltaText =
    result.status === 'under'
      ? `${formatWeight(Math.abs(result.deltaGrams), weightUnit)} under min`
      : result.status === 'over'
        ? `${formatWeight(Math.abs(result.deltaGrams), weightUnit)} over max`
        : '';

  const toggleEditor = () => {
    if (open) {
      setOpen(false);
      return;
    }
    setMinInput(bounds?.minGrams ? formatWeightInputValue(bounds.minGrams, weightUnit) : '');
    setMaxInput(bounds?.maxGrams ? formatWeightInputValue(bounds.maxGrams, weightUnit) : '');
    setError('');
    setAnnouncement('');
    setOpen(true);
  };

  const handleSave = () => {
    const minText = minInput.trim();
    const maxText = maxInput.trim();
    const minGrams = minText ? parseWeightInputToGrams(minText, weightUnit) : 0;
    const maxGrams = maxText ? parseWeightInputToGrams(maxText, weightUnit) : 0;
    if (minText && minGrams <= 0) {
      setError('That minimum weight could not be read. Type it like 9.5, 9#5, or 9 lb 5 oz — or leave the box empty.');
      setAnnouncement('');
      return;
    }
    if (maxText && maxGrams <= 0) {
      setError('That maximum weight could not be read. Type it like 9.5, 9#5, or 9 lb 5 oz — or leave the box empty.');
      setAnnouncement('');
      return;
    }
    if (minGrams > 0 && maxGrams > 0 && minGrams > maxGrams) {
      setError('The minimum weight must not be more than the maximum weight.');
      setAnnouncement('');
      return;
    }
    const saved = saveBreedWeightRange(breedKey, {
      minGrams: minGrams > 0 ? minGrams : null,
      maxGrams: maxGrams > 0 ? maxGrams : null,
    });
    if (!saved) {
      setError('Could not save the breed range on this device.');
      setAnnouncement('');
      return;
    }
    setBounds(loadBreedWeightRange(breedKey));
    setError('');
    setOpen(false);
    setAnnouncement(minGrams > 0 || maxGrams > 0 ? 'Breed range saved.' : 'Breed range cleared.');
  };

  const meta = getWeightInputMeta(weightUnit);

  return (
    <div className="mt-0.5 space-y-1">
      {showBadge && (
        <div className="inline-flex flex-wrap items-center gap-1 text-[11px] text-[var(--workspace-muted)]">
          {result.status === 'in-range' ? (
            <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          ) : result.status === 'under' ? (
            <ArrowDownCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          ) : (
            <ArrowUpCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          )}
          <span className="font-medium">{badgeLabel}</span>
          {deltaText && <span>· {deltaText}</span>}
        </div>
      )}
      <button
        type="button"
        onClick={toggleEditor}
        aria-expanded={open}
        aria-controls={panelId}
        className="min-h-11 inline-flex items-center gap-1 text-[11px] font-medium text-[var(--workspace-muted)] underline underline-offset-2"
      >
        {open ? (
          <ChevronUp className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        ) : (
          <ChevronDown className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        )}
        Edit Breed Range
      </button>
      <div id={panelId} hidden={!open} className="space-y-2 pt-0.5">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <div className="space-y-1">
            <label htmlFor={minId} className="block text-[11px] font-medium text-[var(--workspace-muted)]">
              Minimum weight (optional)
            </label>
            <input
              id={minId}
              type="text"
              inputMode="decimal"
              value={minInput}
              onChange={(e) => setMinInput(e.target.value)}
              placeholder={meta.placeholder}
              className="min-h-11 w-full rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-surface)] px-2 text-sm"
            />
          </div>
          <div className="space-y-1">
            <label htmlFor={maxId} className="block text-[11px] font-medium text-[var(--workspace-muted)]">
              Maximum weight (optional)
            </label>
            <input
              id={maxId}
              type="text"
              inputMode="decimal"
              value={maxInput}
              onChange={(e) => setMaxInput(e.target.value)}
              placeholder={meta.placeholder}
              className="min-h-11 w-full rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-surface)] px-2 text-sm"
            />
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleSave}
            className="min-h-11 px-3 py-1.5 rounded-lg bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] text-xs font-semibold"
          >
            Save range
          </button>
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="min-h-11 px-3 py-1.5 rounded-lg border border-[var(--workspace-border)] text-xs font-semibold"
          >
            Cancel
          </button>
        </div>
        {error && (
          <p role="alert" className="text-[11px] text-[var(--workspace-terracotta)]">
            {error}
          </p>
        )}
      </div>
      {announcement && (
        <p role="status" aria-live="polite" className="text-[11px] text-[var(--workspace-muted)]">
          {announcement}
        </p>
      )}
    </div>
  );
}

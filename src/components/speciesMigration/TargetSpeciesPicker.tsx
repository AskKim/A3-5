/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Lets the keeper pick or type the species to migrate animals into.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Renders the predefined-species select and custom species input for the migration form.
 */

import { CLASSES, SHARED_TEXT_1 } from './shared';
import type { SpeciesMigrationForm } from './useSpeciesMigration';

export function TargetSpeciesPicker({ form }: { form: SpeciesMigrationForm }) {
  const {
    targetOptions,
    selectedTarget,
    setSelectedTarget,
    customTarget,
    setCustomTarget,
    useCustomInput,
    setUseCustomInput,
    isSameAsSource,
    sourceSpecies,
  } = form;

  return (
    <div className="space-y-2">
      <div className={CLASSES.SHARED_CLASS_5}>
        <label
          htmlFor={SHARED_TEXT_1}
          className="font-medium text-[var(--workspace-ink)]"
        >
          Target Livestock Species
        </label>
        <button
          type="button"
          onClick={() => setUseCustomInput((v) => !v)}
          className={CLASSES.SHARED_CLASS_4}
        >
          {useCustomInput ? 'Pick from species list' : 'Or type a custom species'}
        </button>
      </div>

      {useCustomInput ? (
        <input
          id={SHARED_TEXT_1}
          type="text"
          required
          placeholder="e.g. Swine / Pig, Kunekune, Goat..."
          value={customTarget}
          onChange={(e) => setCustomTarget(e.target.value)}
          className="w-full min-h-[42px] px-3 py-2 rounded-lg bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-sm"
        />
      ) : (
        <select
          id={SHARED_TEXT_1}
          value={selectedTarget}
          onChange={(e) => setSelectedTarget(e.target.value)}
          className="w-full min-h-[42px] px-3 py-2 rounded-lg bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-sm font-medium bsm-select"
        >
          {targetOptions.map((opt) => (
            <option key={opt.name} value={opt.name}>
              {opt.name} — {opt.subtitle}
            </option>
          ))}
        </select>
      )}

      {isSameAsSource && (
        <p className="text-[var(--workspace-danger)] font-medium">
          Target species must be different from {sourceSpecies}.
        </p>
      )}
    </div>
  );
}

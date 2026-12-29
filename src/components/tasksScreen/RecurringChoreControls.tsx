/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The optional "Repeat every..." selector on the Add Chore form and the quiet
 * text badge on a repeating chore row.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * WO-83 recurring chore templates. Lazy-loaded from `NewTaskForm.tsx` and `TaskListPanel.tsx` so
 * this new UI stays off the service-worker precache (excluded by name in `vite.config.ts`) and the
 * install budget pays nothing for it. Text only, never icon-only.
 */
import { useId } from 'react';

export const REPEAT_CHOICES: ReadonlyArray<{ days: number; label: string }> = [
  { days: 0, label: 'Does not repeat' },
  { days: 7, label: '7 days' },
  { days: 14, label: '14 days' },
  { days: 30, label: '30 days' },
  { days: 90, label: '90 days' },
];

interface RepeatSelectProps {
  value: number;
  onChange: (days: number) => void;
}

export function RepeatSelect({ value, onChange }: RepeatSelectProps) {
  const selectId = useId();
  return (
    <div>
      <label
        htmlFor={selectId}
        className="block text-xs font-medium text-[var(--workspace-muted)] mb-1"
      >
        Repeat every...
      </label>
      <select
        id={selectId}
        value={value}
        onChange={(event) => onChange(Number(event.target.value))}
        className="block w-full min-h-11 px-2.5 py-1.5 rounded-lg bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-xs"
      >
        {REPEAT_CHOICES.map((choice) => (
          <option key={choice.days} value={choice.days}>
            {choice.label}
          </option>
        ))}
      </select>
    </div>
  );
}

interface RepeatBadgeProps {
  days: number;
}

export function RepeatBadge({ days }: RepeatBadgeProps) {
  if (!Number.isInteger(days) || days <= 0) return null;
  return (
    <span className="px-1.5 py-0.5 rounded bg-[var(--workspace-subtle)] border border-[var(--workspace-border)] text-[var(--workspace-muted)]">
      Repeats every {days}d
    </span>
  );
}

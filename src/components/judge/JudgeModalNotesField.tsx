/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The Notes field shared by the judge club and expense dialogs.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Extracted from the JudgeClubModal copy (R6 section 1 row 16). Each dialog passes its own
 * textarea id and form state so the existing id suffixes, label, rows and classes stay the same.
 */
import type { ChangeEvent } from 'react';

export interface JudgeModalNotesFieldProps {
  id: string;
  value: string;
  onChange: (event: ChangeEvent<HTMLTextAreaElement>) => void;
  label?: string;
  placeholder?: string;
  rows?: number;
}

export function JudgeModalNotesField({
  id,
  value,
  onChange,
  label = 'Notes',
  placeholder,
  rows = 2,
}: JudgeModalNotesFieldProps) {
  return (
    <div className="sm:col-span-2">
      <label htmlFor={id} className="block font-semibold mb-1">
        {label}
      </label>
      <textarea
        id={id}
        rows={rows}
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        className="w-full px-3 py-2 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)]"
      />
    </div>
  );
}

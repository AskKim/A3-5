/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: One field row in a record form: the label above its value or form control.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Shared record field row: one label above its value or form control.
 *
 * The animal, litter and pairing record screens each wrote out the same `div > label + control`
 * block. This component renders that exact tree, so the caller passes the class names and the
 * child control unchanged.
 */
import type { ReactNode } from 'react';
export interface RecordFieldProps {
  label: ReactNode;
  htmlFor: string;
  labelClassName?: string;
  className?: string;
  children: ReactNode;
}

export function RecordField({
  label,
  htmlFor,
  labelClassName,
  className,
  children,
}: RecordFieldProps) {
  return (
    <div className={className}>
      <label htmlFor={htmlFor} className={labelClassName}>
        {label}
      </label>
      {children}
    </div>
  );
}

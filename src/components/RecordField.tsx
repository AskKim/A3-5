/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: One labelled form field row: a label above its input or value, shared so
 * the record forms keep the same label and control markup.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * `RecordField` renders the `div > label + control` block the animal editor, litter outcome and
 * pairing logger forms each wrote out. The caller passes the class names and the child control
 * unchanged, so the rendered element tree and class names stay exactly as they were before the
 * extraction.
 */

import type { ReactNode } from 'react';

/**
 * Shared record field row: one label above its value or form control.
 *
 * The animal, litter and pairing record screens each wrote out the same `div > label + control`
 * block. This component renders that exact tree, so the caller passes the class names and the
 * child control unchanged.
 */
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

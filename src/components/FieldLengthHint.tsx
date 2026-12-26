/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Shows how many characters are left in a capped text field, and says plainly when the field is full so a cut paste is not silent.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * One small shared line for fields with a fixed `maxLength` of 60 or more. It reads the current
 * value's length, so it updates as the keeper types. No imports, so it adds no bundle weight.
 */

interface FieldLengthHintProps {
  value: string;
  max: number;
  className?: string;
}

export function FieldLengthHint({ value, max, className = '' }: FieldLengthHintProps) {
  const remaining = Math.max(0, max - value.length);
  const maxLabel = max.toLocaleString('en-US');
  return (
    <p
      className={`text-[11px] text-[var(--workspace-muted)] tabular-nums ${className}`.trim()}
    >
      {remaining === 0
        ? `Field is full (${maxLabel} characters max). Extra text is not added.`
        : `${remaining.toLocaleString('en-US')} character${remaining === 1 ? '' : 's'} left (${maxLabel} max).`}
    </p>
  );
}

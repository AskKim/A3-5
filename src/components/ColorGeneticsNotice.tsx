/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: A short inline note shown wherever colour genetics appear, so a readout is not mistaken for a certainty.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Compact inline notice displayed wherever color genetics / genotype readouts or inputs appear.
 */

import { AlertTriangle } from 'lucide-react';

interface ColorGeneticsNoticeProps {
  compact?: boolean;
  className?: string;
}

export function ColorGeneticsNotice({
  compact = false,
  className = '',
}: ColorGeneticsNoticeProps) {
  if (compact) {
    return (
      <div
        role="note"
        className={`inline-flex items-center gap-1.5 px-2 py-1 rounded-lg bg-[var(--workspace-terracotta-tint)] border border-[var(--workspace-terracotta)]/60 text-[11px] font-medium text-[var(--workspace-ink)] ${className}`}
      >
        <AlertTriangle
          className="w-3 h-3 text-[var(--workspace-terracotta)] shrink-0"
          aria-hidden="true"
        />
        <span>Color genetics is under development (incomplete).</span>
      </div>
    );
  }

  return (
    <div
      role="note"
      className={`flex items-center gap-2 px-3 py-1.5 rounded-xl bg-[var(--workspace-terracotta-tint)] border border-[var(--workspace-terracotta)]/70 text-xs text-[var(--workspace-ink)] ${className}`}
    >
      <AlertTriangle
        className="w-3.5 h-3.5 text-[var(--workspace-terracotta)] shrink-0"
        aria-hidden="true"
      />
      <span>
        <strong>Notice:</strong> Color genetics &amp; genotype calculation is under development and
        incomplete.
      </span>
    </div>
  );
}

/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: A short note beside the image quality choice, explaining what the setting costs you in storage.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Compact inline notice displayed alongside image compression level selectors.
 */

import { AlertTriangle } from 'lucide-react';

interface ImageCompressionNoticeProps {
  className?: string;
}

export function ImageCompressionNotice({ className = '' }: ImageCompressionNoticeProps) {
  return (
    <div
      role="alert"
      className={`flex items-start gap-2.5 px-3.5 py-3 rounded-xl bg-[var(--workspace-danger)]/10 border-2 border-[var(--workspace-terracotta)] text-xs text-[var(--workspace-ink)] shadow-xs ${className}`}
    >
      <AlertTriangle
        className="w-5 h-5 text-[var(--workspace-danger)] mt-0.5 shrink-0"
        aria-hidden="true"
      />
      <div className="space-y-0.5 leading-snug">
        <div className="font-bold uppercase tracking-wide text-[11px] text-[var(--workspace-danger)]">
          Low-Power Device &amp; Storage Warning
        </div>
        <p className="font-medium text-[var(--workspace-ink)]">
          If any device sharing or viewing your workspace data is older or low-memory, choose the
          smallest compressed preset (<strong>960px · Max Space Savings</strong>) you can tolerate — oversized
          photos can quickly fill browser storage or trigger mobile out-of-memory crashes.
        </p>
      </div>
    </div>
  );
}

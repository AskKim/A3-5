/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The E-Legs button on the herd screen. It belongs to the `leg-entry` module, so
 * it only shows when that module does. The module is hidden today; it returns with the real leg entry.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Stub module `leg-entry` (`docs/agent/rules/MODULE_FIELD_HOMES.md`, Kim's ruling of 2026-12-13: a field or a
 * button belongs to the module that displays it). The button was extracted from `HerdScreen` so it is a
 * component the build can stub: `MODULE_MOUNTED_PANELS['leg-entry']` replaces this file's export with
 * `() => null` when the module is hidden. `HerdScreen` also wraps it in `ModuleOwned`, which nulls it
 * at runtime in `npm run dev`.
 */

import { Award } from 'lucide-react';

export interface LegEntryButtonProps {
  readonly onOpen: () => void;
}

export function LegEntryButton({ onOpen }: LegEntryButtonProps) {
  return (
    <button
      type="button"
      onClick={onOpen}
      title="Open the E-Leg certificate vault for every animal"
      className="min-h-[42px] max-w-full px-3.5 py-2 rounded-xl border border-[var(--workspace-border)] text-[var(--workspace-ink)] hover:bg-[var(--workspace-subtle)] text-xs font-medium inline-flex items-center justify-center gap-1.5"
    >
      <Award className="w-4 h-4 text-[var(--workspace-sage)] shrink-0" aria-hidden="true" />
      <span>E-Legs</span>
    </button>
  );
}

/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The "Printable Reports" button on the Import / Export Hub. It belongs to the
 * `reports` module, so it only shows when that module does. The module is hidden in this build, and it
 * used to leave its button behind: the button opened Home and there was no report to print.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Kim's ruling of 2026-12-14: a module owns its buttons, its doors and its text. The door was extracted
 * from `HubHeader` so it is a component the build can stub: `MODULE_MOUNTED_PANELS.reports` replaces
 * this file's export with `() => null` in a keeper build. `HubHeader` also wraps it in `ModuleOwned`,
 * which nulls it at runtime in `npm run dev` and in the tests, where the module word is read live.
 *
 * The check that keeps it honest is `src/components/__tests__/backupExportSurfaces.render.test.tsx`:
 * its `ImportExportHubScreen framework-module gating` test mounts the real Import / Export Hub and
 * asserts the Printable Reports button is absent while the `reports` module is hidden.
 *
 * If `reports` ever returns to `'active'`, this button returns with it and opens the real screen; the
 * door and the screen are switched by the same word.
 */

import { FileSpreadsheet } from 'lucide-react';

export interface PrintableReportsButtonProps {
  /** Opens the reports screen. The hub route passes its own navigation callback. */
  readonly onOpen: () => void;
}

export function PrintableReportsButton({ onOpen }: PrintableReportsButtonProps) {
  return (
    <button
      type="button"
      onClick={onOpen}
      className="min-h-[44px] sm:min-h-[38px] max-w-full px-3.5 py-1.5 rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] text-xs font-medium hover:bg-[var(--workspace-subtle)] inline-flex items-center gap-1.5"
    >
      <FileSpreadsheet className="w-3.5 h-3.5 text-[var(--workspace-sage)] shrink-0" aria-hidden="true" />
      <span>Printable Reports</span>
    </button>
  );
}

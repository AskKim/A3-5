/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The small Admin button in the top header, beside Settings. It opens the Admin screen in one press while the `admin` module is on.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Admin header button (`AdminHeaderButton`).
 *
 * A module-owned door: it renders only while `isAppRouteEnabled('admin')` is true, and
 * `MODULE_MOUNTED_PANELS.admin` stubs this module to `() => null` in a keeper build so its code
 * and icon never enter the entry chunk. It sits immediately left of the Settings button and
 * shares that button's height (44 px on phones, 38 px from `sm`), radius, border, icon stroke
 * weight and hover treatment, with no menu in between the press and the Admin screen.
 */

import { ShieldCheck } from 'lucide-react';
import { isAppRouteEnabled } from '../app/ModuleHider';

export interface AdminHeaderButtonProps {
  /** Opens the Admin route through the shell's route setter. */
  readonly onOpen: (route: 'admin') => void;
}

export function AdminHeaderButton({ onOpen }: AdminHeaderButtonProps) {
  if (!isAppRouteEnabled('admin')) return null;
  return (
    <button
      type="button"
      onClick={() => onOpen('admin')}
      title="Admin — modules and operator tools"
      aria-label="Admin"
      className="min-h-[44px] min-w-[44px] sm:min-h-[38px] sm:min-w-[38px] px-2.5 rounded-xl border border-[var(--workspace-border)] hover:bg-[var(--workspace-subtle)] transition-colors shrink-0 inline-flex items-center justify-center"
    >
      <ShieldCheck className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
    </button>
  );
}

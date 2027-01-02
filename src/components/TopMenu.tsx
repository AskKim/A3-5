/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The hamburger menu dropdown: Settings, Developer, Import/Export,
 * Admin, Memo Pad, Refresh, Search and Documentation.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Loaded only when the menu opens (see the lazy declaration in `ShellModals.tsx`), so the
 * menu items and their icons stay out of the boot chunk. The shell owns visibility and every
 * action; this component only renders the items and reports the tap. It traps Tab inside the
 * menu, closes on Escape, and focuses the first enabled item when it opens.
 */

import type { KeyboardEvent } from 'react';
import { isAppRouteEnabled } from '@app/ModuleHider';
import {
  ArrowLeftRight,
  BookOpen,
  RefreshCw,
  Settings,
  ShieldAlert,
  ShieldCheck,
  StickyNote,
} from 'lucide-react';

interface TopMenuProps {
  onClose: () => void;
  onSettings: () => void;
  onDeveloper: () => void;
  onImportExport: () => void;
  onAdmin: () => void;
  memoEnabled: boolean;
  onMemoPad: () => void;
  documentationEnabled: boolean;
  onDocumentation: () => void;
}

const MENU_ITEM =
  'w-full min-h-11 flex items-center gap-3 rounded-xl px-3 text-left text-sm font-medium hover:bg-(--workspace-subtle)';
const MENU_ICON = 'w-4 h-4 shrink-0';
const MENU_ITEM_DISABLED =
  'w-full min-h-11 flex items-center gap-3 rounded-xl px-3 text-left text-sm font-medium opacity-60 cursor-default';

export function TopMenu({
  onClose,
  onSettings,
  onDeveloper,
  onImportExport,
  onAdmin,
  memoEnabled,
  onMemoPad,
  documentationEnabled,
  onDocumentation,
}: TopMenuProps) {
  const handleMenuKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'Escape') {
      onClose();
      return;
    }
    if (event.key !== 'Tab') return;
    const enabled = Array.from(event.currentTarget.children).filter(
      (el): el is HTMLElement =>
        el instanceof HTMLElement && !el.hasAttribute('disabled') && el.offsetParent !== null
    );
    if (enabled.length === 0) return;
    const first = enabled[0];
    const last = enabled[enabled.length - 1];
    if (document.activeElement !== (event.shiftKey ? first : last)) return;
    event.preventDefault();
    (event.shiftKey ? last : first).focus();
  };

  const go = (action: () => void) => () => {
    onClose();
    action();
  };
  const adminEnabled = isAppRouteEnabled('admin');
  const developmentEnabled = isAppRouteEnabled('development');
  const items: Array<{
    label: string;
    icon: typeof Settings;
    action?: () => void;
    disabled?: boolean;
    desktopOnly?: boolean;
  }> = [
    { label: 'Settings', icon: Settings, action: onSettings },
    ...(developmentEnabled ? [{ label: 'Developer', icon: ShieldAlert, action: onDeveloper }] : []),
    { label: 'Import / Export', icon: ArrowLeftRight, action: onImportExport },
    { label: 'Developer', icon: ShieldAlert, action: onDeveloper },
    ...(adminEnabled ? [{ label: 'Admin', icon: ShieldCheck, action: onAdmin }] : []),
    // On phones Memo lives in the bottom More sheet (and can be pinned to the bottom bar).
    // Tablets (768–1279px) hide both the bottom bar and the xl-only top link, so keep it here on md+.
    ...(memoEnabled
      ? [{ label: 'Memo Pad', icon: StickyNote, action: onMemoPad, desktopOnly: true }]
      : []),
    { label: 'Refresh app', icon: RefreshCw, action: () => window.location.reload() },
    documentationEnabled
      ? { label: 'Documentation', icon: BookOpen, action: onDocumentation }
      : { label: 'Documentation (coming soon)', icon: BookOpen, disabled: true },
  ];
  return (
    <>
      <button
        type="button"
        tabIndex={-1}
        aria-label="Close menu"
        className="fixed inset-0 z-(--z-chrome)"
        onClick={onClose}
      />
      <div
        role="menu"
        onKeyDown={handleMenuKeyDown}
        className="fixed right-2 top-16 z-(--z-chrome) w-64 max-w-[calc(100vw-1rem)] rounded-2xl border border-(--workspace-border) bg-(--workspace-surface) shadow-xl p-2 space-y-1"
      >
        {items.map(({ label, icon: Icon, action, disabled, desktopOnly }, index) => {
          const baseClass = disabled ? MENU_ITEM_DISABLED : MENU_ITEM;
          const itemClass = desktopOnly
            ? baseClass.replace(' flex ', ' hidden md:flex ')
            : baseClass;
          return (
            <button
              key={label}
              type="button"
              role="menuitem"
              disabled={disabled}
              autoFocus={index === 0}
              onClick={action ? go(action) : undefined}
              className={`min-h-11 ${itemClass}`}
            >
              <Icon className={MENU_ICON} aria-hidden="true" />{label}
            </button>
          );
        })}
      </div>
    </>
  );
}

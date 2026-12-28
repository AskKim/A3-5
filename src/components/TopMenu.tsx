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

import { useEffect, useRef, type KeyboardEvent } from 'react';
import {
  ArrowLeftRight,
  BookOpen,
  RefreshCw,
  Search,
  Settings,
  ShieldAlert,
  ShieldCheck,
  StickyNote,
} from 'lucide-react';

export interface TopMenuProps {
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

const ENABLED_MENU_ITEM = '[role="menuitem"]:not([aria-disabled="true"]):not([disabled])';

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
  const menuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const firstItem = menuRef.current?.querySelector<HTMLButtonElement>(ENABLED_MENU_ITEM);
    (firstItem ?? menuRef.current)?.focus();
  }, []);

  const handleMenuKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      onClose();
      return;
    }
    if (event.key !== 'Tab') return;

    const items = Array.from(
      menuRef.current?.querySelectorAll<HTMLButtonElement>(ENABLED_MENU_ITEM) ?? []
    );
    if (items.length === 0) return;

    event.preventDefault();
    const currentIndex = items.indexOf(document.activeElement as HTMLButtonElement);
    const nextIndex = event.shiftKey
      ? currentIndex <= 0
        ? items.length - 1
        : currentIndex - 1
      : currentIndex === -1 || currentIndex === items.length - 1
        ? 0
        : currentIndex + 1;
    items[nextIndex]?.focus();
  };

  const go = (action: () => void) => () => {
    onClose();
    action();
  };
  return (
    <>
      <button
        type="button"
        tabIndex={-1}
        aria-label="Close menu"
        className="fixed inset-0 z-(--z-chrome) cursor-default"
        onClick={onClose}
      />
      <div
        ref={menuRef}
        role="menu"
        tabIndex={-1}
        onKeyDown={handleMenuKeyDown}
        className="fixed right-2 top-16 z-(--z-chrome) w-64 rounded-2xl border border-(--workspace-border) bg-(--workspace-surface) shadow-xl p-2 space-y-1"
      >
        {[
          { label: 'Settings', icon: Settings, action: onSettings },
          { label: 'Developer', icon: ShieldAlert, action: onDeveloper },
          { label: 'Import / Export', icon: ArrowLeftRight, action: onImportExport },
          { label: 'Admin', icon: ShieldCheck, action: onAdmin },
        ].map(({ label, icon: Icon, action }) => (
          <button key={label} type="button" role="menuitem" onClick={go(action)} className={MENU_ITEM}>
            <Icon className={MENU_ICON} aria-hidden="true" />{label}
          </button>
        ))}
        {memoEnabled && (
          <button type="button" role="menuitem" onClick={go(onMemoPad)} className={MENU_ITEM}>
            <StickyNote className={MENU_ICON} aria-hidden="true" />Memo Pad
          </button>
        )}
        <button type="button" role="menuitem" onClick={go(() => window.location.reload())} className={MENU_ITEM}>
          <RefreshCw className={MENU_ICON} aria-hidden="true" />Refresh app
        </button>
        <button
          type="button"
          role="menuitem"
          tabIndex={-1}
          aria-disabled="true"
          title="Search (coming soon)"
          className={MENU_ITEM_DISABLED}
          style={{ borderStyle: 'dashed' }}
        >
          <Search className={MENU_ICON} aria-hidden="true" />Search (coming soon)
        </button>
        {documentationEnabled ? (
          <button type="button" role="menuitem" onClick={go(onDocumentation)} className={MENU_ITEM}>
            <BookOpen className={MENU_ICON} aria-hidden="true" />Documentation
          </button>
        ) : (
          <button
            type="button"
            role="menuitem"
            tabIndex={-1}
            aria-disabled="true"
            title="Documentation (coming soon)"
            className={MENU_ITEM_DISABLED}
          >
            <BookOpen className={MENU_ICON} aria-hidden="true" />Documentation (coming soon)
          </button>
        )}
      </div>
    </>
  );
}

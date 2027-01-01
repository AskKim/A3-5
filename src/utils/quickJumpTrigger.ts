/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Lets the Find buttons open the Quick-Jump Finder without pulling its dialog
 * into the initial download.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lightweight window event helper so `PrimaryNav` and `MobileBottomNav` can open the lazy
 * `QuickJumpDialog` mounted inside `AppShellModals` without editing the boot-locked `src/App.tsx`.
 */

let open = false;
let disabled = false;
let pendingSettingsSection: string | null = null;
const listeners = new Set<() => void>();
const sectionListeners = new Set<(sectionId: string) => void>();
const emit = () => listeners.forEach((listener) => listener());

export function requestSettingsSection(sectionId: string): void {
  pendingSettingsSection = sectionId;
  sectionListeners.forEach((listener) => listener(sectionId));
}

export function subscribeSettingsSection(listener: (sectionId: string) => void): () => void {
  sectionListeners.add(listener);
  return () => {
    sectionListeners.delete(listener);
  };
}

export function consumePendingSettingsSection(): string | null {
  const section = pendingSettingsSection;
  pendingSettingsSection = null;
  return section;
}

export function subscribeQuickJumpOpen(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function getQuickJumpOpen(): boolean {
  return open;
}

export function setQuickJumpDisabled(next: boolean): void {
  disabled = next;
}

export function closeQuickJump(): void {
  if (open) {
    open = false;
    emit();
  }
}

export function requestQuickJumpOpen(): void {
  if (!disabled && !open) {
    open = true;
    emit();
  }
}

if (typeof window !== 'undefined') {
  window.addEventListener('keydown', (event) => {
    if (event.defaultPrevented) return;
    const modK =
      (event.ctrlKey || event.metaKey) &&
      !event.altKey &&
      !event.shiftKey &&
      event.key.toLowerCase() === 'k';
    if (open && modK) {
      event.preventDefault();
      closeQuickJump();
      return;
    }
    if (disabled) return;
    const target = event.target;
    if (
      target instanceof HTMLElement &&
      target.closest(
        'input,textarea,select,[contenteditable=true],[role=textbox],[role=combobox],[role=listbox]'
      )
    ) {
      return;
    }
    if (document.querySelector('[role=dialog],[aria-modal=true]')) return;
    if ((event.key === '/' && !event.ctrlKey && !event.metaKey && !event.altKey) || modK) {
      event.preventDefault();
      requestQuickJumpOpen();
    }
  });
}

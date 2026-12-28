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
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((listener) => listener());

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
  if (!open) return;
  open = false;
  emit();
}

export function requestQuickJumpOpen(): void {
  if (disabled || open) return;
  open = true;
  emit();
}

if (typeof window !== 'undefined') {
  window.addEventListener('keydown', (event) => {
    if (event.isComposing || event.defaultPrevented || event.repeat) return;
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
      (target.tagName === 'INPUT' ||
        target.tagName === 'TEXTAREA' ||
        target.tagName === 'SELECT' ||
        target.isContentEditable ||
        Boolean(
          target.closest(
            '[role="textbox"],[role="combobox"],[role="listbox"],[role="menu"],[role="slider"],[role="application"],[contenteditable="true"]'
          )
        ))
    ) {
      return;
    }
    if (document.querySelector('[role="dialog"], [aria-modal="true"]')) return;
    if ((event.key === '/' && !event.ctrlKey && !event.metaKey && !event.altKey) || modK) {
      event.preventDefault();
      requestQuickJumpOpen();
    }
  });
}

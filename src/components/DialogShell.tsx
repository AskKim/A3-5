/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: One shell for every dialog, so a modal announces itself, closes on a backdrop
 * click and takes its focus ref the same way wherever it lives.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * `DialogShell` renders the single element that carries `role="dialog"` and `aria-modal="true"`. It
 * adds no wrapper and owns no state: `children` are the panel exactly as the call site drew it, so a
 * converted dialog keeps its element tree, classes and accessible name. Focus trapping, Escape and
 * focus restore stay in `useAccessibleDialog`; this component only receives the ref that hook returns.
 *
 * Pass `ariaLabel` or `ariaLabelledBy` — whichever the call site already used — so the accessible
 * name does not change, and pass `onBackdropDismiss` only where the call site itself closed on a
 * backdrop click. `tabIndex` defaults to `-1`; a call site that never set it (because a parent
 * presentation layer owns the click) passes `undefined` to keep the attribute off the element.
 */
import type { MouseEvent, ReactNode, RefObject } from 'react';

interface DialogShellProps {
  dialogRef?: RefObject<HTMLDivElement | null>;
  className: string;
  ariaLabel?: string;
  ariaLabelledBy?: string;
  onBackdropDismiss?: () => void;
  /** `-1` by default; `null` leaves the attribute off for a call site whose parent owns the click. */
  tabIndex?: number | null;
  children: ReactNode;
}

export function DialogShell({
  dialogRef,
  className,
  ariaLabel,
  ariaLabelledBy,
  onBackdropDismiss,
  tabIndex = -1,
  children,
}: DialogShellProps) {
  return (
    <div
      ref={dialogRef}
      tabIndex={tabIndex ?? undefined}
      role="dialog"
      aria-modal="true"
      aria-label={ariaLabel}
      aria-labelledby={ariaLabelledBy}
      onClick={
        onBackdropDismiss
          ? (event: MouseEvent<HTMLDivElement>) => {
              if (event.target === event.currentTarget) onBackdropDismiss();
            }
          : undefined
      }
      className={className}
    >
      {children}
    </div>
  );
}

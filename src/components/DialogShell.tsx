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
 * `DialogScrollBody` is the shared scrolling middle of a long dialog: the body that sits between a
 * fixed header and a fixed footer, shrinks inside the keyboard-aware sheet and shows a quiet
 * "More below" / "More above" pill when content is cut off at an edge.
 *
 * Pass `ariaLabel` or `ariaLabelledBy` — whichever the call site already used — so the accessible
 * name does not change, and pass `onBackdropDismiss` only where the call site itself closed on a
 * backdrop click. `tabIndex` defaults to `-1`; a call site that never set it (because a parent
 * presentation layer owns the click) passes `undefined` to keep the attribute off the element.
 */
import { ChevronDown, ChevronUp } from 'lucide-react';
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type MouseEvent,
  type ReactNode,
  type RefObject,
} from 'react';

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
  // One name, never two. Rendering both attributes leaves the element with two names in the
  // accessibility tree — the label and the heading text — and which one a screen reader says is up
  // to the browser. A `ariaLabelledBy` id that is not on the page reads as no name at all, because
  // `aria-labelledby` beats `aria-label` even when its target is missing, so a heading id is only
  // used when the call site supplied one; the label is the fallback for everything else.
  const labelProps = ariaLabelledBy
    ? { 'aria-labelledby': ariaLabelledBy }
    : { 'aria-label': ariaLabel };
  return (
    <div
      ref={dialogRef}
      tabIndex={tabIndex ?? undefined}
      role="dialog"
      aria-modal="true"
      {...labelProps}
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

interface DialogScrollCueState {
  above: boolean;
  below: boolean;
}

/** Decides which edge cues a scroll body shows, with a one-pixel tolerance for subpixel scroll positions. */
function dialogScrollCueState(
  scrollTop: number,
  clientHeight: number,
  scrollHeight: number
): DialogScrollCueState {
  if (
    !Number.isFinite(scrollTop) ||
    !Number.isFinite(clientHeight) ||
    !Number.isFinite(scrollHeight)
  ) {
    return { above: false, below: false };
  }
  if (scrollHeight - clientHeight <= 1) return { above: false, below: false };
  const top = Math.max(0, scrollTop);
  return {
    above: top > 1,
    below: top + clientHeight < scrollHeight - 1,
  };
}

interface DialogScrollBodyProps {
  children: ReactNode;
  /** Classes for the scrolling element itself: padding and text size. */
  className?: string;
  /** Classes for the inner measured wrapper: spacing between the child blocks. */
  contentClassName?: string;
  /** Makes the scroller itself a named tab stop when it holds no focusable control. */
  tabIndex?: number;
  ariaLabel?: string;
}

export function DialogScrollBody({
  children,
  className = '',
  contentClassName = '',
  tabIndex,
  ariaLabel,
}: DialogScrollBodyProps) {
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const contentRef = useRef<HTMLDivElement | null>(null);
  const [cue, setCue] = useState<DialogScrollCueState>({ above: false, below: false });

  const measure = useCallback(() => {
    const el = scrollRef.current;
    if (!el) return;
    const next = dialogScrollCueState(el.scrollTop, el.clientHeight, el.scrollHeight);
    setCue((previous) =>
      previous.above === next.above && previous.below === next.below ? previous : next
    );
  }, []);

  // Runs after every render, so a new error message or an opened section updates the cue.
  useLayoutEffect(() => {
    measure();
  });

  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    let resizeObserver: ResizeObserver | undefined;
    if (typeof ResizeObserver !== 'undefined') {
      resizeObserver = new ResizeObserver(measure);
      resizeObserver.observe(el);
      if (contentRef.current) resizeObserver.observe(contentRef.current);
    }
    window.addEventListener('resize', measure);
    return () => {
      resizeObserver?.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, [measure]);

  return (
    <div className="relative flex min-h-0 flex-1 flex-col">
      {cue.above && (
        <div
          data-dialog-scroll-cue="top"
          aria-hidden="true"
          className="flex shrink-0 justify-center py-0.5"
        >
          <span className="inline-flex items-center gap-1 rounded-full border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] px-2.5 py-1 text-[10px] font-medium leading-none text-[var(--workspace-muted)]">
            <ChevronUp className="h-3 w-3" />
            More above
          </span>
        </div>
      )}
      <div
        ref={scrollRef}
        onScroll={measure}
        tabIndex={tabIndex}
        aria-label={ariaLabel}
        // Focus scrolling lands clear of the cue row that appears after the scroll shrinks the body.
        style={{ scrollPaddingTop: '2rem', scrollPaddingBottom: '2rem' }}
        className={`flex-1 min-h-0 overflow-y-auto scrollbar-themed ${className}`.trim()}
      >
        <div ref={contentRef} className={contentClassName}>
          {children}
        </div>
      </div>
      {cue.below && (
        <div
          data-dialog-scroll-cue="bottom"
          aria-hidden="true"
          className="flex shrink-0 justify-center py-0.5"
        >
          <span className="inline-flex items-center gap-1 rounded-full border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] px-2.5 py-1 text-[10px] font-medium leading-none text-[var(--workspace-muted)]">
            More below
            <ChevronDown className="h-3 w-3" />
          </span>
        </div>
      )}
    </div>
  );
}

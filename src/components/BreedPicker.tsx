/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The typeable Breed field shared by Add Rabbit Record and Bench Quick Add.
 * Tapping the arrow opens the list without focusing the text box, so the phone keyboard stays down.
 * The list shows about five rows, scrolls on its own, and opens upward when it cannot fit below.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * `BreedPicker` owns the combobox, its arrow button and its listbox. The list stays in the same DOM
 * tree so dialog focus trapping and outside-tap dismissal work unchanged; its placement is capped
 * to the visible band between the nearest scroll container, the viewport (with keyboard inset) and
 * any `[data-dialog-footer]`, and it opens upward when there is no room below (BREED-PICKER-IOS-1).
 * Its options and scrollable listbox stay out of the Tab order; the combobox keeps focus and moves
 * the active option with arrow keys (R3-3).
 */

import { Check, ChevronDown } from 'lucide-react';
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type Dispatch,
  type SetStateAction,
} from 'react';
import { clampComboboxIndex, stepEnabledComboboxIndex } from '../utils/comboboxNav';
import {
  COMBOBOX_LIST_MAX_HEIGHT_PX,
  chooseComboboxListPlacement,
  type ComboboxListPlacement,
} from '../utils/comboboxListPlacement';

export interface BreedPickerProps {
  baseId: string;
  label: string;
  value: string;
  onChange: Dispatch<SetStateAction<string>>;
  suggestions: readonly string[];
}

const DEFAULT_PLACEMENT: ComboboxListPlacement = {
  placement: 'bottom',
  maxHeight: COMBOBOX_LIST_MAX_HEIGHT_PX,
  spaceBelow: COMBOBOX_LIST_MAX_HEIGHT_PX,
  spaceAbove: 0,
};

function findScrollParent(element: HTMLElement): HTMLElement | null {
  let node = element.parentElement;
  while (node && node !== document.body && node !== document.documentElement) {
    const style = window.getComputedStyle(node);
    const overflowY = style.overflowY;
    if (
      (overflowY === 'auto' || overflowY === 'scroll' || overflowY === 'overlay') &&
      node.getBoundingClientRect().height > 0
    ) {
      return node;
    }
    node = node.parentElement;
  }
  return null;
}

function visibleBandFor(field: HTMLElement, picker: HTMLElement): { top: number; bottom: number } {
  const viewport = window.visualViewport;
  let top = viewport && viewport.height > 0 ? viewport.offsetTop : 0;
  let bottom =
    viewport && viewport.height > 0
      ? viewport.offsetTop + viewport.height
      : window.innerHeight;

  // A simulated or real keyboard inset can be published on <html> before visualViewport reports it.
  const kbInset = Number.parseFloat(
    window.getComputedStyle(document.documentElement).getPropertyValue('--kb-inset')
  );
  if (Number.isFinite(kbInset) && kbInset > 0) {
    bottom = Math.min(bottom, window.innerHeight - kbInset);
  }

  const scroller = findScrollParent(field);
  if (scroller) {
    const rect = scroller.getBoundingClientRect();
    top = Math.max(top, rect.top);
    bottom = Math.min(bottom, rect.bottom);
  }

  const dialog = picker.closest('[role="dialog"]');
  const footer = dialog?.querySelector<HTMLElement>('[data-dialog-footer]');
  if (footer) {
    const footerRect = footer.getBoundingClientRect();
    if (footerRect.height > 0) bottom = Math.min(bottom, footerRect.top);
  }

  return { top, bottom };
}

export function BreedPicker({ baseId, label, value, onChange, suggestions }: BreedPickerProps) {
  const [listOpen, setListOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const [placement, setPlacement] = useState<ComboboxListPlacement>(DEFAULT_PLACEMENT);
  const pickerRef = useRef<HTMLDivElement | null>(null);
  const fieldRef = useRef<HTMLDivElement | null>(null);
  const listRef = useRef<HTMLDivElement | null>(null);
  const inputId = `${baseId}-breed`;
  const listboxId = `${baseId}-breed-listbox`;
  const query = value.trim().toLowerCase();
  const filtered = query
    ? suggestions.filter((breed) => breed.toLowerCase().includes(query))
    : suggestions;

  const closeList = useCallback(() => {
    setListOpen(false);
    setActiveIndex(-1);
  }, []);

  const chooseBreed = (next: string) => {
    onChange(next);
    closeList();
  };

  useEffect(() => {
    if (!listOpen) {
      setActiveIndex(-1);
      return;
    }
    setActiveIndex((prev) => clampComboboxIndex(prev, filtered.length));
  }, [listOpen, filtered.length]);

  // Tapping outside dismisses the list on every host, including iOS Safari where a tap on a plain
  // area does not always blur the field.
  useEffect(() => {
    if (!listOpen) return;
    const handlePointerDown = (event: PointerEvent) => {
      if (!pickerRef.current?.contains(event.target as Node | null)) {
        closeList();
      }
    };
    document.addEventListener('pointerdown', handlePointerDown);
    return () => document.removeEventListener('pointerdown', handlePointerDown);
  }, [listOpen, closeList]);

  const updatePlacement = useCallback((allowScroll: boolean) => {
    const field = fieldRef.current;
    if (!field) return;
    const picker = pickerRef.current ?? field;
    const measure = () => {
      const fieldRect = field.getBoundingClientRect();
      const band = visibleBandFor(field, picker);
      return {
        fieldRect,
        band,
        chosen: chooseComboboxListPlacement({
          fieldTop: fieldRect.top,
          fieldBottom: fieldRect.bottom,
          bandTop: band.top,
          bandBottom: band.bottom,
        }),
      };
    };

    let measured = measure();
    if (allowScroll && measured.chosen.maxHeight < COMBOBOX_LIST_MAX_HEIGHT_PX) {
      const scroller = findScrollParent(field);
      if (scroller) {
        // Neither side holds five full rows as things stand. Bring the field to the top of the
        // scroll area when that gives the list room below; a field already at the top keeps its
        // upward placement when the area is too short for five rows either way.
        const maxScroll = Math.max(0, scroller.scrollHeight - scroller.clientHeight);
        const { fieldRect, band } = measured;
        if (fieldRect.top > band.top + 1) {
          const target = Math.min(maxScroll, Math.max(0, scroller.scrollTop + (fieldRect.top - band.top)));
          if (Math.abs(target - scroller.scrollTop) > 0.5) {
            scroller.scrollTop = target;
            measured = measure();
          }
          if (measured.chosen.maxHeight < COMBOBOX_LIST_MAX_HEIGHT_PX) {
            const after = measured.fieldRect;
            if (after.bottom < band.bottom - 1) {
              const back = Math.min(
                maxScroll,
                Math.max(0, scroller.scrollTop - (band.bottom - after.bottom))
              );
              if (Math.abs(back - scroller.scrollTop) > 0.5) {
                scroller.scrollTop = back;
                measured = measure();
              }
            }
          }
        }
      }
    }

    const next = measured.chosen;
    setPlacement((prev) =>
      prev.placement === next.placement &&
      prev.maxHeight === next.maxHeight &&
      prev.spaceBelow === next.spaceBelow &&
      prev.spaceAbove === next.spaceAbove
        ? prev
        : next
    );
  }, []);

  useLayoutEffect(() => {
    if (!listOpen) {
      setPlacement(DEFAULT_PLACEMENT);
      return;
    }
    updatePlacement(true);
  }, [listOpen, updatePlacement]);

  useEffect(() => {
    if (!listOpen) return;
    let frame = 0;
    const schedule = () => {
      if (frame) return;
      frame = window.requestAnimationFrame(() => {
        frame = 0;
        updatePlacement(false);
      });
    };
    window.addEventListener('resize', schedule);
    window.addEventListener('scroll', schedule, true);
    const viewport = window.visualViewport;
    viewport?.addEventListener('resize', schedule);
    viewport?.addEventListener('scroll', schedule);
    let observer: ResizeObserver | undefined;
    if (typeof ResizeObserver !== 'undefined' && fieldRef.current) {
      observer = new ResizeObserver(schedule);
      observer.observe(fieldRef.current);
    }
    return () => {
      if (frame) window.cancelAnimationFrame(frame);
      window.removeEventListener('resize', schedule);
      window.removeEventListener('scroll', schedule, true);
      viewport?.removeEventListener('resize', schedule);
      viewport?.removeEventListener('scroll', schedule);
      observer?.disconnect();
    };
  }, [listOpen, updatePlacement]);

  // Keep the open list in view rather than the input when a keyboard is up, and never move the
  // input into view from the arrow tap (BREED-PICKER-IOS-1).
  useEffect(() => {
    if (!listOpen) return;
    const list = listRef.current;
    if (!list) return;
    try {
      list.scrollIntoView?.({ block: 'nearest', inline: 'nearest' });
    } catch {
      // Older engines reject the options object; the placement cap still keeps the list on screen.
    }
  }, [listOpen, placement]);

  const activeOptionId =
    listOpen && activeIndex >= 0 && filtered[activeIndex]
      ? `${listboxId}-opt-${activeIndex}`
      : undefined;

  return (
    <div ref={pickerRef}>
      <label
        htmlFor={inputId}
        className="block text-xs font-medium text-[var(--workspace-muted)] mb-1"
      >
        {label}
      </label>
      <div ref={fieldRef} className="relative flex items-center">
        <input
          id={inputId}
          type="text"
          role="combobox"
          aria-expanded={listOpen}
          aria-controls={listOpen ? listboxId : undefined}
          aria-activedescendant={activeOptionId}
          aria-autocomplete="list"
          value={value}
          onFocus={() => setListOpen(true)}
          onClick={() => {
            if (!listOpen) setListOpen(true);
          }}
          onChange={(e) => {
            onChange(e.target.value);
            setActiveIndex(-1);
            if (!listOpen) setListOpen(true);
          }}
          onKeyDown={(e) => {
            if (e.key === 'Escape' && listOpen) {
              e.preventDefault();
              e.stopPropagation();
              closeList();
            } else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
              e.preventDefault();
              const next = stepEnabledComboboxIndex(
                listOpen ? activeIndex : -1,
                filtered.length,
                e.key
              );
              if (!listOpen) setListOpen(true);
              setActiveIndex(next);
            } else if ((e.key === 'Home' || e.key === 'End') && listOpen && filtered.length > 0) {
              e.preventDefault();
              setActiveIndex(
                stepEnabledComboboxIndex(activeIndex, filtered.length, e.key)
              );
            } else if (e.key === 'Enter' && listOpen) {
              const highlighted = activeIndex >= 0 ? filtered[activeIndex] : undefined;
              if (highlighted) {
                e.preventDefault();
                chooseBreed(highlighted);
              }
            }
          }}
          className="w-full min-h-[42px] pl-3 pr-10 py-2 rounded-lg bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-sm focus:outline-none focus:ring-2 focus:ring-[var(--workspace-sage)]"
        />
        <button
          type="button"
          aria-label={listOpen ? 'Close Breed options' : 'Open Breed options'}
          aria-haspopup="listbox"
          aria-expanded={listOpen}
          aria-controls={listOpen ? listboxId : undefined}
          onPointerDown={(e) => e.preventDefault()}
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => {
            if (listOpen) {
              closeList();
            } else {
              setListOpen(true);
            }
          }}
          onKeyDown={(e) => {
            if (e.key === 'Escape' && listOpen) {
              e.preventDefault();
              e.stopPropagation();
              closeList();
            }
          }}
          className="absolute right-1.5 top-1/2 -translate-y-1/2 min-h-[32px] min-w-[32px] rounded-md flex items-center justify-center text-[var(--workspace-muted)] hover:text-[var(--workspace-ink)] hover:bg-[var(--workspace-subtle)]"
        >
          <ChevronDown
            className={`w-4 h-4 transition-transform ${listOpen ? 'rotate-180' : ''}`}
            aria-hidden="true"
          />
        </button>
        {listOpen && (
          <div
            ref={listRef}
            id={listboxId}
            role="listbox"
            tabIndex={-1}
            aria-label="Breed options"
            data-placement={placement.placement}
            style={{ maxHeight: placement.maxHeight }}
            onKeyDown={(e) => {
              if (e.key === 'Escape') {
                e.preventDefault();
                e.stopPropagation();
                closeList();
              }
            }}
            className={`absolute left-0 right-0 z-30 ${
              placement.placement === 'top' ? 'bottom-full mb-1' : 'top-full mt-1'
            } max-h-[222px] overflow-y-auto overscroll-contain touch-pan-y rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-surface)] shadow-lg divide-y divide-[var(--workspace-border)] scrollbar-themed`}
          >
            {filtered.length === 0 ? (
              <div className="px-3 py-3 text-xs text-[var(--workspace-muted)]">
                No matching breed. Keep {value.trim()} as typed, or clear the box to see all
                breeds.
              </div>
            ) : (
              filtered.map((option, idx) => {
                const isSelected = option.toLowerCase() === query;
                const isHighlighted = idx === activeIndex;
                return (
                  <button
                    key={option}
                    id={`${listboxId}-opt-${idx}`}
                    type="button"
                    role="option"
                    tabIndex={-1}
                    aria-selected={isSelected}
                    onPointerDown={(e) => e.preventDefault()}
                    onMouseDown={(e) => e.preventDefault()}
                    onMouseEnter={() => setActiveIndex(idx)}
                    onClick={() => chooseBreed(option)}
                    className={`w-full text-left px-3 py-2 text-xs flex items-center justify-between gap-2 transition-colors ${
                      isSelected
                        ? 'bg-[var(--workspace-sage-tint)]/75 font-semibold hover:bg-[var(--workspace-sage-tint)]'
                        : 'hover:bg-[var(--workspace-subtle)]'
                    } ${
                      isHighlighted
                        ? 'ring-2 ring-inset ring-[var(--workspace-sage)] bg-[var(--workspace-subtle)]'
                        : ''
                    }`}
                  >
                    <span className="min-w-0 truncate text-[var(--workspace-ink)]">{option}</span>
                    {isSelected && (
                      <Check
                        className="w-3.5 h-3.5 text-[var(--workspace-sage)] shrink-0"
                        aria-hidden="true"
                      />
                    )}
                  </button>
                );
              })
            )}
          </div>
        )}
      </div>
    </div>
  );
}

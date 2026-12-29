/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The typeable combobox shared by Add Rabbit Record's Breed and Variety /
 * Color fields and Bench Quick Add's Breed field. Tapping the arrow opens the list without focusing
 * the text box, so the phone keyboard stays down. The list shows about five rows, scrolls on its
 * own, and opens upward when it cannot fit below.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * `BreedPicker` owns the combobox, its arrow button and its listbox. The list stays in the same DOM
 * tree so dialog focus trapping and outside-tap dismissal work unchanged; its placement is capped
 * to the visible band between the nearest scroll container, the viewport (with the published
 * keyboard inset and offset) and any `[data-dialog-footer]`, and it opens upward when there is no
 * room below (BREED-PICKER-IOS-1). It reads the published keyboard state rather than stale
 * `visualViewport` numbers after the keyboard closes (VARIETY-LIST-KEYBOARD-JUMP-1). Its options
 * and scrollable listbox stay out of the Tab order; the combobox keeps focus and moves the active
 * option with arrow keys (R3-3). The arrow is also a Tab stop: Enter/Space opens or closes the list,
 * and arrow keys move focus to the combobox with the first matching option highlighted (TAB-ORDER-FORMS-1).
 */

import { Check, ChevronDown } from 'lucide-react';
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type Dispatch,
  type SetStateAction,
} from 'react';
import { foldSearchText } from '../domain/inputSanitization';
import { clampComboboxIndex, stepEnabledComboboxIndex } from '@utils/comboboxNav';
import {
  COMBOBOX_LIST_MAX_HEIGHT_PX,
  chooseComboboxListPlacement,
  type ComboboxListPlacement,
} from '@utils/comboboxListPlacement';

interface BreedPickerProps {
  baseId: string;
  label: string;
  value: string;
  onChange: Dispatch<SetStateAction<string>>;
  suggestions: readonly string[];
  idSuffix?: string;
  placeholder?: string;
  suggestionNoun?: string;
  suggestionNounPlural?: string;
}

const DEFAULT_PLACEMENT: ComboboxListPlacement = {
  placement: 'bottom',
  maxHeight: COMBOBOX_LIST_MAX_HEIGHT_PX,
  spaceBelow: COMBOBOX_LIST_MAX_HEIGHT_PX,
  spaceAbove: 0,
};

// One listbox stays open at a time across pickers, and Escape closes the topmost open list first.
let pickerInstanceSeq = 0;
const openPickerClosers = new Map<number, () => void>();

function closeOtherPickers(currentId: number): void {
  for (const [id, close] of Array.from(openPickerClosers.entries())) {
    if (id !== currentId) close();
  }
}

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

function publishedPixels(style: CSSStyleDeclaration, name: string): number {
  const value = Number.parseFloat(style.getPropertyValue(name));
  return Number.isFinite(value) && value > 0 ? Math.round(value) : 0;
}

function visibleBandFor(field: HTMLElement, picker: HTMLElement): { top: number; bottom: number } {
  const root = document.documentElement;
  const rootStyle = window.getComputedStyle(root);
  const kbInset = publishedPixels(rootStyle, '--kb-inset');
  const kbOpen = root.dataset.kbOpen === 'true' || kbInset > 0;
  // Use the keyboard state the hook published on <html>, not raw visualViewport numbers: after a
  // keyboard closes, Safari can leave visualViewport at its old height or offset while the hook
  // has already cleared the inset and data-kb-open. With the keyboard closed the layout viewport
  // is the visible band; with it open the overlay's own offset and inset define the band.
  let top = kbOpen ? publishedPixels(rootStyle, '--kb-offset-top') : 0;
  let bottom = kbOpen ? Math.max(top, window.innerHeight - kbInset) : window.innerHeight;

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

export function BreedPicker({
  baseId,
  label,
  value,
  onChange,
  suggestions,
  idSuffix = 'breed',
  placeholder,
  suggestionNoun = 'breed',
  suggestionNounPlural = 'breeds',
}: BreedPickerProps) {
  const [listOpen, setListOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const [placement, setPlacement] = useState<ComboboxListPlacement>(DEFAULT_PLACEMENT);
  const pickerRef = useRef<HTMLDivElement | null>(null);
  const fieldRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const listRef = useRef<HTMLDivElement | null>(null);
  const pickerInstanceRef = useRef(0);
  if (pickerInstanceRef.current === 0) pickerInstanceRef.current = ++pickerInstanceSeq;
  const inputId = `${baseId}-${idSuffix}`;
  const listboxId = `${baseId}-${idSuffix}-listbox`;
  const query = foldSearchText(value);
  const filtered = useMemo(
    () =>
      query
        ? suggestions.filter((breed) => foldSearchText(breed).includes(query))
        : suggestions,
    [suggestions, query]
  );
  const [announcedMatches, setAnnouncedMatches] = useState('');
  useEffect(() => {
    if (!listOpen) return;
    const message = `${filtered.length} ${suggestionNoun} match${filtered.length === 1 ? '' : 'es'}`;
    const timer = window.setTimeout(() => setAnnouncedMatches(message), 400);
    return () => window.clearTimeout(timer);
  }, [listOpen, filtered.length, suggestionNoun]);

  const openList = useCallback(() => {
    setAnnouncedMatches('');
    setListOpen(true);
  }, []);

  const closeList = useCallback(() => {
    setListOpen(false);
    setActiveIndex(-1);
    setAnnouncedMatches('');
  }, []);

  const chooseBreed = (next: string) => {
    onChange(next);
    closeList();
  };

  useEffect(() => {
    if (!listOpen) return;
    const id = pickerInstanceRef.current;
    closeOtherPickers(id);
    openPickerClosers.set(id, closeList);
    return () => {
      if (openPickerClosers.get(id) === closeList) openPickerClosers.delete(id);
    };
  }, [listOpen, closeList]);

  // Escape closes the topmost open list before the enclosing dialog sees the key.
  useEffect(() => {
    if (!listOpen) return;
    const id = pickerInstanceRef.current;
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      const openIds = Array.from(openPickerClosers.keys());
      if (openIds[openIds.length - 1] !== id) return;
      event.preventDefault();
      event.stopPropagation();
      closeList();
    };
    document.addEventListener('keydown', handleEscape, true);
    return () => document.removeEventListener('keydown', handleEscape, true);
  }, [listOpen, closeList]);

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
    const handlePickerPointerDown = (event: PointerEvent) => {
      if (!pickerRef.current?.contains(event.target as Node | null)) {
        closeList();
      }
    };
    document.addEventListener('pointerdown', handlePickerPointerDown);
    return () => document.removeEventListener('pointerdown', handlePickerPointerDown);
  }, [listOpen, closeList]);

  const updatePlacement = useCallback((allowScroll: boolean) => {
    const field = fieldRef.current;
    if (!field) return;
    const picker = pickerRef.current ?? field;
    const measurePickerPlacement = () => {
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

    let measured = measurePickerPlacement();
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
            measured = measurePickerPlacement();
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
                measured = measurePickerPlacement();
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
    document.addEventListener('focusout', schedule);
    let observer: ResizeObserver | undefined;
    const field = fieldRef.current;
    if (typeof ResizeObserver !== 'undefined' && field) {
      observer = new ResizeObserver(schedule);
      observer.observe(field);
      const scroller = findScrollParent(field);
      if (scroller) observer.observe(scroller);
      const dialog = pickerRef.current?.closest('[role="dialog"]');
      const footer = dialog?.querySelector<HTMLElement>('[data-dialog-footer]');
      if (footer) observer.observe(footer);
    }
    let rootObserver: MutationObserver | undefined;
    if (typeof MutationObserver !== 'undefined') {
      rootObserver = new MutationObserver(schedule);
      rootObserver.observe(document.documentElement, {
        attributes: true,
        attributeFilter: ['style', 'data-kb-open'],
      });
    }
    return () => {
      if (frame) window.cancelAnimationFrame(frame);
      window.removeEventListener('resize', schedule);
      window.removeEventListener('scroll', schedule, true);
      viewport?.removeEventListener('resize', schedule);
      viewport?.removeEventListener('scroll', schedule);
      document.removeEventListener('focusout', schedule);
      observer?.disconnect();
      rootObserver?.disconnect();
    };
  }, [listOpen, updatePlacement]);

  // Keep the list in view once when it opens rather than the input, and never move the input into
  // view from the arrow tap (BREED-PICKER-IOS-1). Do not scroll the dialog again when a placement
  // re-measurePickerPlacement only changes its height: that scroll shifted the field and list on keyboard close.
  useEffect(() => {
    if (!listOpen) return;
    const list = listRef.current;
    if (!list) return;
    try {
      list.scrollIntoView?.({ block: 'nearest', inline: 'nearest' });
    } catch {
      // Older engines reject the options object; the placement cap still keeps the list on screen.
    }
  }, [listOpen]);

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
          ref={inputRef}
          id={inputId}
          type="text"
          role="combobox"
          aria-expanded={listOpen}
          aria-controls={listOpen ? listboxId : undefined}
          aria-activedescendant={activeOptionId}
          aria-autocomplete="list"
          value={value}
          placeholder={placeholder}
          onFocus={openList}
          onBlur={(e) => {
            if (!pickerRef.current?.contains(e.relatedTarget as Node | null)) closeList();
          }}
          onClick={() => {
            if (!listOpen) openList();
          }}
          onChange={(e) => {
            onChange(e.target.value);
            setActiveIndex(-1);
            if (!listOpen) openList();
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
              if (!listOpen) openList();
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
              } else if (query) {
                const exact = filtered.find((option) => option.toLowerCase() === query);
                const match = exact ?? (filtered.length === 1 ? filtered[0] : undefined);
                e.preventDefault();
                if (match) chooseBreed(match);
              }
            }
          }}
          className="w-full min-h-11 pl-3 pr-10 py-2 rounded-lg bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-sm focus:outline-none focus:ring-2 focus:ring-[var(--workspace-sage)]"
        />
        <button
          id={`${inputId}-toggle`}
          type="button"
          data-testid={`${inputId}-toggle`}
          aria-label={`Show ${label} choices`}
          aria-expanded={listOpen}
          aria-controls={listboxId}
          onPointerDown={(e) => e.preventDefault()}
          onMouseDown={(e) => e.preventDefault()}
          onBlur={(e) => {
            if (!pickerRef.current?.contains(e.relatedTarget as Node | null)) closeList();
          }}
          onClick={() => {
            if (listOpen) {
              closeList();
            } else {
              openList();
            }
          }}
          onKeyDown={(e) => {
            if (e.key === 'Escape' && listOpen) {
              e.preventDefault();
              e.stopPropagation();
              closeList();
              return;
            }
            if (e.key === 'ArrowDown' || e.key === 'ArrowUp' || e.key === 'Home' || e.key === 'End') {
              e.preventDefault();
              const input = inputRef.current;
              if (!input) return;
              const baseIndex = listOpen ? activeIndex : -1;
              if (!listOpen) openList();
              setActiveIndex(stepEnabledComboboxIndex(baseIndex, filtered.length, e.key));
              input.focus({ preventScroll: true });
            }
          }}
          className="absolute right-1.5 top-1/2 -translate-y-1/2 min-h-[32px] min-w-[32px] rounded-md flex items-center justify-center text-[var(--workspace-muted)] hover:text-[var(--workspace-ink)] hover:bg-[var(--workspace-subtle)] cursor-pointer border-0 p-0 bg-transparent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--workspace-sage)]"
        >
          <ChevronDown
            className={`w-4 h-4 transition-transform ${listOpen ? 'rotate-180' : ''}`}
            aria-hidden="true"
          />
        </button>
        <span className="sr-only" aria-live="polite">
          {announcedMatches}
        </span>
        {listOpen && (
          <div
            ref={listRef}
            id={listboxId}
            role="listbox"
            tabIndex={-1}
            aria-label={`${label} options`}
            data-placement={placement.placement}
            style={{ maxHeight: placement.maxHeight }}
            onKeyDown={(e) => {
              if (e.key === 'Escape') {
                e.preventDefault();
                e.stopPropagation();
                closeList();
              }
            }}
            className={`absolute left-0 right-0 z-(--z-chrome) ${
              placement.placement === 'top' ? 'bottom-full mb-1' : 'top-full mt-1'
            } max-h-[222px] overflow-y-auto overscroll-contain touch-pan-y rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-surface)] shadow-lg divide-y divide-[var(--workspace-border)] scrollbar-themed`}
          >
            {filtered.length === 0 ? (
              <div className="px-3 py-3 text-xs text-[var(--workspace-muted)]">
                No matching {suggestionNoun}. Keep {value.trim()} as typed, or clear the box to
                see all {suggestionNounPlural}.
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

/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: A searchable picker for choosing a parent, which also finds archived animals when you ask it to.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Searchable Parent Picker (`SearchableParentPicker`).
 *
 * Replaces a static `<select>` dropdown for parent selection in Breedings, Pairings,
 * and Animal Pedigree editing. Virtualizes large candidate lists via `useVirtualWindow`
 * so mobile/constrained devices never mount thousands of option nodes at once.
 */

import { Check, ChevronDown, Search, X } from 'lucide-react';
import { useCallback, useDeferredValue, useEffect, useId, useMemo, useRef, useState } from 'react';
import {
  Animal,
  collectSampleManagedAnimalIds,
  doesAnimalNeedAttention,
  isAnimalArchived,
} from '../domain/models';
import { foldSearchText } from '../domain/inputSanitization';
import { clampComboboxIndex, stepEnabledComboboxIndex } from '@utils/comboboxNav';
import { useVirtualWindow } from '@utils/useVirtualWindow';

const OPTION_ROW_ESTIMATE_PX = 36;
const LISTBOX_MAX_HEIGHT_PX = 208; // max-h-52

interface SearchableParentPickerProps {
  id?: string;
  label: string;
  inputAriaLabel?: string;
  value: string;
  candidates: Animal[];
  groups?: Array<{ label: string; candidates: Animal[] }>;
  unknownLabel?: string;
  /** Blank choice shown at the top of the results list (native select's first option). */
  blankOptionLabel?: string;
  /** Archived animal kept selected while Include Archived is off. */
  archivedSelection?: Animal | null;
  /** Animal the current id points to, for the missing or sex-mismatch label. */
  currentParent?: Animal | undefined;
  /** Parent role noun used in the missing-id label: `Sire` or `Dam`. */
  missingIdLabel?: string;
  /** Show the empty parentheses on a candidate with no tattoo (breeding logger format). */
  showBlankTattooParens?: boolean;
  /** Sentence that follows the no-match line when the search finds nothing. */
  emptySearchHint?: string;
  /** Optional handler to promote a non-matching typed name into quick-add mode. */
  onUseUnlistedName?: (name: string) => void;
  placeholder?: string;
  isConstrained?: boolean;
  onChange: (animalId: string) => void;
}

function matchesParentCandidateQuery(candidate: Animal, foldedQuery: string): boolean {
  return foldSearchText(
    [
      candidate.name,
      candidate.tattoo,
      candidate.breed,
      candidate.variety,
      candidate.registrationNumber,
    ].join(' ')
  ).includes(foldedQuery);
}

interface ParentPickerProps {
  id: string;
  label: string;
  value: string;
  candidates: Animal[];
  includeArchivedParents: boolean;
  placeholder: string;
  /** Text of the blank first option in the plain select. */
  emptyOptionLabel: string;
  /** Optional "Unknown or outside herd" option in the searchable picker. */
  unknownLabel?: string;
  /** Archived animal kept selected while Include Archived is off. */
  archivedSelection?: Animal | null;
  /** Animal the current id points to, for the missing or sex-mismatch option. */
  currentParent?: Animal | undefined;
  /** Parent role noun used in the missing-id option: `Sire` or `Dam`. */
  missingIdLabel: string;
  /** Keep the empty parentheses on a candidate with no tattoo (breeding logger format). */
  showBlankTattooParens?: boolean;
  /** Sentence that follows the no-match line when the search finds nothing. */
  emptySearchHint?: string;
  /** Optional handler to promote a non-matching typed name into quick-add mode. */
  onUseUnlistedName?: (name: string) => void;
  onChange: (animalId: string) => void;
}

/**
 * One parent picker for both the animal editor and the breeding logger: always the searchable
 * picker, whether archived animals are included or not. The chip names an archived selection,
 * a sex-mismatch selection and an unlisted id, modeled on the animal editor copy.
 */
export function ParentPicker({
  id,
  label,
  value,
  candidates,
  placeholder,
  emptyOptionLabel,
  unknownLabel,
  archivedSelection,
  currentParent,
  missingIdLabel,
  showBlankTattooParens = false,
  emptySearchHint,
  onUseUnlistedName,
  onChange,
}: ParentPickerProps) {
  return (
    <SearchableParentPicker
      id={id}
      label={label}
      value={value}
      candidates={candidates}
      unknownLabel={unknownLabel}
      blankOptionLabel={unknownLabel ? undefined : emptyOptionLabel}
      archivedSelection={archivedSelection}
      currentParent={currentParent}
      missingIdLabel={missingIdLabel}
      showBlankTattooParens={showBlankTattooParens}
      emptySearchHint={emptySearchHint}
      onUseUnlistedName={onUseUnlistedName}
      placeholder={placeholder}
      onChange={onChange}
    />
  );
}

export function SearchableParentPicker({
  id,
  label,
  inputAriaLabel,
  value,
  candidates,
  groups,
  unknownLabel,
  blankOptionLabel,
  archivedSelection,
  currentParent,
  missingIdLabel,
  showBlankTattooParens = false,
  emptySearchHint,
  onUseUnlistedName,
  placeholder,
  isConstrained = false,
  onChange,
}: SearchableParentPickerProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const listboxRef = useRef<HTMLDivElement | null>(null);
  const listboxId = useId();
  const selectionDescriptionId = useId();
  const [query, setQuery] = useState('');
  const deferredQuery = useDeferredValue(query);
  const [isOpen, setIsOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const [announcedMatches, setAnnouncedMatches] = useState('');
  const [selectionAnnouncement, setSelectionAnnouncement] = useState('');
  const openList = useCallback(() => {
    setAnnouncedMatches('');
    setSelectionAnnouncement('');
    setIsOpen(true);
  }, []);
  const closeList = useCallback(() => {
    setIsOpen(false);
    setAnnouncedMatches('');
  }, []);

  const selectedAnimal = useMemo(() => {
    if (!value) return undefined;
    return (
      candidates.find((c) => c.id === value) ??
      (archivedSelection?.id === value ? archivedSelection : undefined)
    );
  }, [archivedSelection, candidates, value]);
  const showSexMismatch = Boolean(value) && !selectedAnimal && currentParent?.id === value;
  const showMissingSelection =
    Boolean(value) && !selectedAnimal && !showSexMismatch && Boolean(missingIdLabel);
  const clearOptionLabel = unknownLabel ?? blankOptionLabel;
  const selectedDescription = selectedAnimal
    ? `Selected ${label}: ${selectedAnimal.name}${
        selectedAnimal.tattoo ? `, ear number ${selectedAnimal.tattoo}` : ', ear number not set'
      }.`
    : '';

  const totalCandidateCount = useMemo(
    () => (groups ? groups.reduce((sum, group) => sum + group.candidates.length, 0) : candidates.length),
    [candidates.length, groups]
  );
  const sampleManagedIds = useMemo(
    () => collectSampleManagedAnimalIds(groups ? groups.flatMap((g) => g.candidates) : candidates),
    [candidates, groups]
  );
  const isFiltering = deferredQuery.trim() !== '';
  const filteredCandidates = useMemo(() => {
    const q = foldSearchText(deferredQuery);
    const filterList = (list: Animal[]) =>
      q ? list.filter((c) => matchesParentCandidateQuery(c, q)) : list;
    if (groups) return groups.flatMap((group) => filterList(group.candidates));
    return filterList(candidates);
  }, [candidates, groups, deferredQuery]);
  const countLabel = isFiltering
    ? `${filteredCandidates.length} of ${totalCandidateCount} available`
    : `${totalCandidateCount} available`;

  const filteredGroups = useMemo(() => {
    if (!groups) return null;
    const q = foldSearchText(deferredQuery);
    return groups
      .map((group) => ({
        label: group.label,
        candidates: q
          ? group.candidates.filter((c) => matchesParentCandidateQuery(c, q))
          : group.candidates,
      }))
      .filter((group) => group.candidates.length > 0);
  }, [groups, deferredQuery]);

  const selectableOptions = useMemo(() => {
    const items: Array<
      | { kind: 'group'; id: ''; label: string }
      | { kind: 'unknown'; id: ''; label: string }
      | { kind: 'animal'; id: string; candidate: Animal }
    > = [];
    if (unknownLabel || (blankOptionLabel && deferredQuery.trim() === '')) {
      items.push({ kind: 'unknown', id: '', label: clearOptionLabel ?? '' });
    }
    if (filteredGroups) {
      for (const group of filteredGroups) {
        items.push({ kind: 'group', id: '', label: group.label });
        for (const cand of group.candidates) {
          items.push({ kind: 'animal', id: cand.id, candidate: cand });
        }
      }
    } else {
      for (const cand of filteredCandidates) {
        items.push({ kind: 'animal', id: cand.id, candidate: cand });
      }
    }
    return items;
  }, [unknownLabel, blankOptionLabel, clearOptionLabel, deferredQuery, filteredCandidates, filteredGroups]);
  useEffect(() => {
    if (!isOpen) return;
    const message = `${filteredCandidates.length} ${label} match${filteredCandidates.length === 1 ? '' : 'es'}`;
    const timer = window.setTimeout(() => setAnnouncedMatches(message), 400);
    return () => window.clearTimeout(timer);
  }, [isOpen, filteredCandidates.length, label]);

  const isGroupRow = (index: number) => selectableOptions[index]?.kind === 'group';

  const virtualWindow = useVirtualWindow({
    itemCount: isOpen ? selectableOptions.length : 0,
    estimateSize: OPTION_ROW_ESTIMATE_PX,
    overscan: isConstrained ? 2 : 4,
    initialFallbackCount: isConstrained ? 10 : 16,
    resetKey: `${isOpen ? 'open' : 'closed'}::${deferredQuery}`,
  });

  useEffect(() => {
    if (!isOpen) {
      setActiveIndex(-1);
      return;
    }
    setActiveIndex((prev) => clampComboboxIndex(prev, selectableOptions.length));
  }, [isOpen, selectableOptions.length]);

  useEffect(() => {
    if (!isOpen || activeIndex < 0) return;
    const el = listboxRef.current;
    if (!el || typeof el.scrollTo !== 'function') return;
    const itemTop = activeIndex * OPTION_ROW_ESTIMATE_PX;
    const itemBottom = itemTop + OPTION_ROW_ESTIMATE_PX;
    const viewTop = el.scrollTop || 0;
    const viewHeight = el.clientHeight || LISTBOX_MAX_HEIGHT_PX;
    if (itemTop < viewTop) {
      el.scrollTo({ top: itemTop });
    } else if (itemBottom > viewTop + viewHeight) {
      el.scrollTo({ top: Math.max(0, itemBottom - viewHeight) });
    }
  }, [isOpen, activeIndex]);

  const handleSelect = (nextId: string) => {
    const picked =
      nextId === ''
        ? undefined
        : candidates.find((c) => c.id === nextId) ??
          groups?.flatMap((group) => group.candidates).find((c) => c.id === nextId) ??
          (archivedSelection?.id === nextId ? archivedSelection : undefined) ??
          (currentParent?.id === nextId ? currentParent : undefined);
    setSelectionAnnouncement(
      nextId === ''
        ? `${label} selection cleared.`
        : `Selected ${label}: ${picked?.name ?? 'Unknown'}${
            picked?.tattoo ? `, ear number ${picked.tattoo}` : ', ear number not set'
          }.`
    );
    onChange(nextId);
    setQuery('');
    closeList();
    setActiveIndex(-1);
  };

  const activeOptionId =
    isOpen && activeIndex >= 0 && selectableOptions[activeIndex] && !isGroupRow(activeIndex)
      ? `${listboxId}-opt-${activeIndex}`
      : undefined;

  const visibleOptions = useMemo(() => {
    if (!isOpen || selectableOptions.length === 0) return [];
    const slice: Array<{
      index: number;
      item: (typeof selectableOptions)[number];
    }> = [];
    for (let i = virtualWindow.windowRange.startIndex; i <= virtualWindow.windowRange.endIndex; i++) {
      const item = selectableOptions[i];
      if (item) {
        slice.push({ index: i, item });
      }
    }
    return slice;
  }, [
    isOpen,
    selectableOptions,
    virtualWindow.windowRange.startIndex,
    virtualWindow.windowRange.endIndex,
  ]);

  return (
    <div
      ref={containerRef}
      onBlur={(e) => {
        if (!containerRef.current?.contains(e.relatedTarget as Node | null)) {
          closeList();
          setActiveIndex(-1);
        }
      }}
      className="relative space-y-1.5"
    >
      <div className="relative">
        <Search
          className="w-4 h-4 text-[var(--workspace-muted)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
          aria-hidden="true"
        />
        <input
          ref={inputRef}
          id={id}
          type="search"
          role="combobox"
          aria-expanded={isOpen}
          aria-controls={isOpen ? listboxId : undefined}
          aria-activedescendant={activeOptionId}
          aria-autocomplete="list"
          aria-label={inputAriaLabel || `Search ${label}`}
          aria-describedby={selectedAnimal ? selectionDescriptionId : undefined}
          placeholder={placeholder || `Search ${label} by name, ID, or breed...`}
          value={query}
          onFocus={openList}
          onChange={(e) => {
            setQuery(e.target.value);
            setActiveIndex(-1);
            if (!isOpen) openList();
          }}
          onKeyDown={(e) => {
            if (e.key === 'Escape' && isOpen) {
              e.preventDefault();
              e.stopPropagation();
              closeList();
              setActiveIndex(-1);
            } else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
              e.preventDefault();
              const next = stepEnabledComboboxIndex(
                isOpen ? activeIndex : -1,
                selectableOptions.length,
                e.key,
                isGroupRow
              );
              if (!isOpen) openList();
              setActiveIndex(next);
            } else if ((e.key === 'Home' || e.key === 'End') && isOpen && selectableOptions.length > 0) {
              e.preventDefault();
              setActiveIndex(
                stepEnabledComboboxIndex(activeIndex, selectableOptions.length, e.key, isGroupRow)
              );
            } else if ((e.key === 'Enter' || e.key === ' ') && isOpen) {
              const highlighted = activeIndex >= 0 ? selectableOptions[activeIndex] : undefined;
              if (highlighted && highlighted.kind !== 'group') {
                e.preventDefault();
                handleSelect(highlighted.id);
              } else if (filteredCandidates.length === 1) {
                e.preventDefault();
                handleSelect(filteredCandidates[0].id);
              }
            }
          }}
          // The field draws its own clear button, so the browser's search-cancel button is hidden:
          // leaving both on showed two clear icons on top of each other.
          className="w-full min-h-[44px] pl-9 pr-12 py-2 rounded-lg bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-sm focus:outline-none focus:ring-2 focus:ring-[var(--workspace-sage)] [&::-webkit-search-cancel-button]:appearance-none [&::-webkit-search-decoration]:appearance-none"
        />
        {query && (
          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => {
              setQuery('');
              setActiveIndex(-1);
              openList();
            }}
            aria-label="Clear search query"
            className="absolute right-1 top-1/2 inline-flex min-h-[44px] min-w-[44px] -translate-y-1/2 items-center justify-center rounded-md text-[var(--workspace-muted)] hover:text-[var(--workspace-ink)]"
          >
            <X className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        )}
      </div>

      {/* Currently Selected Summary / Picker Toggle Chip */}
      {selectedAnimal ? (
        <div className="flex flex-wrap items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-[var(--workspace-canvas)]/70 border border-[var(--workspace-border)] text-xs min-w-0">
          <span className="inline-flex flex-wrap items-center gap-1.5 min-w-0">
            <Check className="w-3.5 h-3.5 text-[var(--workspace-sage)] shrink-0" aria-hidden="true" />
            <span className="font-medium text-[var(--workspace-ink)] break-words whitespace-normal min-w-0">
              {selectedAnimal.name}
              {selectedAnimal.tattoo ? ` (${selectedAnimal.tattoo})` : ''}
            </span>
            {isAnimalArchived(selectedAnimal) && (
              <span className="text-[11px] font-mono px-1.5 py-0.5 rounded bg-[var(--workspace-subtle)] text-[var(--workspace-muted)] shrink-0">
                Archived
              </span>
            )}
            {doesAnimalNeedAttention(selectedAnimal) && (
              <span className="text-[11px] font-mono px-1.5 py-0.5 rounded bg-[var(--workspace-terracotta-tint)] text-[var(--workspace-terracotta)] shrink-0">
                Needs Attention
              </span>
            )}
          </span>
          <span className="inline-flex items-center gap-2 shrink-0">
            {(isOpen || isFiltering) && (
              <span className="text-[11px] text-[var(--workspace-muted)] tabular-nums">
                {countLabel}
              </span>
            )}
            {clearOptionLabel && (
              <button
                type="button"
                aria-label={`Clear ${label}`}
                onClick={() => handleSelect('')}
                className="inline-flex min-h-[44px] items-center text-[11px] text-[var(--workspace-muted)] hover:text-[var(--workspace-ink)] underline shrink-0"
              >
                Clear
              </button>
            )}
          </span>
        </div>
      ) : value ? (
        <div className="flex flex-wrap items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-[var(--workspace-canvas)]/70 border border-[var(--workspace-border)] text-xs min-w-0">
          <span className="text-[var(--workspace-muted)] break-words whitespace-normal min-w-0">
            {showSexMismatch && currentParent
              ? `[Sex Mismatch: ${currentParent.name} (${currentParent.sex}) — unlink or change parent sex]`
              : showMissingSelection
                ? `[Unlisted / Missing ${missingIdLabel} ID: ${Array.from(value).slice(0, 8).join('')} — select Unknown to unlink]`
                : `Unlisted ID: ${Array.from(value).slice(0, 8).join('')} — search above to change`}
          </span>
          <span className="text-[11px] text-[var(--workspace-muted)] tabular-nums shrink-0">
            {countLabel}
          </span>
        </div>
      ) : (
        <button
          type="button"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => {
            if (isOpen) {
              closeList();
              setActiveIndex(-1);
            } else {
              openList();
              inputRef.current?.focus();
            }
          }}
          aria-expanded={isOpen}
          aria-controls={isOpen ? listboxId : undefined}
          className="w-full min-h-[44px] flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg bg-[var(--workspace-canvas)]/70 border border-[var(--workspace-border)] hover:border-[var(--workspace-sage)] text-xs text-left min-w-0 transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--workspace-sage)]"
        >
          <span className="text-[var(--workspace-muted)] truncate tabular-nums">
            {unknownLabel ? `${unknownLabel} (${countLabel})` : `None selected (${countLabel})`}
          </span>
          <ChevronDown
            className={`w-4 h-4 text-[var(--workspace-muted)] shrink-0 transition-transform ${
              isOpen ? 'rotate-180' : ''
            }`}
            aria-hidden="true"
          />
        </button>
      )}

      <span id={selectionDescriptionId} className="sr-only">
        {selectedDescription}
      </span>
      <span className="sr-only" aria-live="polite">
        {announcedMatches || selectionAnnouncement}
      </span>
      {/* Searchable Results Dropdown List */}
      {isOpen && (
        <div
          ref={(node) => {
            listboxRef.current = node;
            virtualWindow.scrollContainerRef(node);
          }}
          id={listboxId}
          role="listbox"
          tabIndex={-1}
          aria-label={`${label} search results`}
          className="max-sm:relative sm:absolute sm:left-0 sm:right-0 z-(--z-chrome) mt-1 max-h-52 overflow-y-auto rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-surface)] shadow-lg scrollbar-themed"
        >
          <div
            role="presentation"
            className="sticky top-0 z-10 px-3 py-1.5 text-[11px] font-medium text-[var(--workspace-muted)] bg-[var(--workspace-subtle)] border-b border-[var(--workspace-border)] tabular-nums"
          >
            Showing {filteredCandidates.length} of {totalCandidateCount} available
          </div>
          {virtualWindow.windowRange.paddingTop > 0 && (
            <div style={{ height: virtualWindow.windowRange.paddingTop }} aria-hidden="true" />
          )}

          {visibleOptions.map(({ index: idx, item }) => {
            const optionId = `${listboxId}-opt-${idx}`;
            const isHighlighted = idx === activeIndex;

            if (item.kind === 'group') {
              return (
                <div
                  key={`group-${idx}`}
                  id={optionId}
                  role="presentation"
                  className="px-3 py-1.5 text-[11px] font-semibold uppercase tracking-wide text-[var(--workspace-muted)] bg-[var(--workspace-subtle)] border-b border-[var(--workspace-border)]"
                >
                  {item.label}
                </div>
              );
            }

            if (item.kind === 'unknown') {
              return (
                <button
                  key="__unknown__"
                  id={optionId}
                  type="button"
                  role="option"
                  tabIndex={-1}
                  aria-selected={value === ''}
                  onMouseDown={(e) => e.preventDefault()}
                  onMouseEnter={() => setActiveIndex(idx)}
                  onClick={() => handleSelect('')}
                  className={`w-full text-left min-h-[44px] px-3 py-2 text-xs border-b border-[var(--workspace-border)] hover:bg-[var(--workspace-subtle)] flex items-center justify-between gap-2 ${
                    value === '' ? 'bg-[var(--workspace-sage-tint)] font-semibold' : ''
                  } ${
                    isHighlighted ? 'ring-2 ring-inset ring-[var(--workspace-sage)] bg-[var(--workspace-subtle)]' : ''
                  }`}
                >
                  <span>{item.label}</span>
                  {value === '' && (
                    <Check className="w-3.5 h-3.5 text-[var(--workspace-sage)] shrink-0" aria-hidden="true" />
                  )}
                </button>
              );
            }

            const cand = item.candidate;
            const isSelected = cand.id === value;
            const archived = isAnimalArchived(cand);
            const needsAttn = doesAnimalNeedAttention(cand);
            return (
              <button
                key={cand.id}
                id={optionId}
                type="button"
                role="option"
                tabIndex={-1}
                aria-selected={isSelected}
                onMouseDown={(e) => e.preventDefault()}
                onMouseEnter={() => setActiveIndex(idx)}
                onClick={() => handleSelect(cand.id)}
                className={`w-full text-left min-h-[44px] px-3 py-2 text-xs border-b border-[var(--workspace-border)] last:border-b-0 hover:bg-[var(--workspace-subtle)] flex items-center justify-between gap-2 ${
                  isSelected ? 'bg-[var(--workspace-sage-tint)] font-semibold' : ''
                } ${
                  isHighlighted ? 'ring-2 ring-inset ring-[var(--workspace-sage)] bg-[var(--workspace-subtle)]' : ''
                }`}
              >
                <span className="min-w-0 truncate">
                  <span className="text-[var(--workspace-ink)]">{cand.name}</span>
                  {(showBlankTattooParens || cand.tattoo) && (
                    <>{' '}<span className="font-mono text-[var(--workspace-muted)]">
                      ({cand.tattoo})
                    </span></>
                  )}
                  {cand.breed && (
                    <>{' '}<span className="text-[11px] text-[var(--workspace-muted)]">
                      · {cand.breed}
                    </span></>
                  )}
                </span>
                <span className="inline-flex items-center gap-1 shrink-0">
                  {sampleManagedIds.has(cand.id) && (
                    <span className="text-[11px] font-semibold px-1.5 py-0.5 rounded bg-[var(--workspace-sage-tint)] text-[var(--workspace-sage)]">
                      Sample
                    </span>
                  )}
                  {archived && (
                    <span className="text-[11px] font-mono px-1.5 py-0.5 rounded bg-[var(--workspace-subtle)] text-[var(--workspace-muted)]">
                      Archived
                    </span>
                  )}
                  {needsAttn && (
                    <span className="text-[11px] font-mono px-1.5 py-0.5 rounded bg-[var(--workspace-terracotta-tint)] text-[var(--workspace-terracotta)]">
                      Needs Attention
                    </span>
                  )}
                  {isSelected && (
                    <Check className="w-3.5 h-3.5 text-[var(--workspace-sage)]" aria-hidden="true" />
                  )}
                </span>
              </button>
            );
          })}

          {virtualWindow.windowRange.paddingBottom > 0 && (
            <div style={{ height: virtualWindow.windowRange.paddingBottom }} aria-hidden="true" />
          )}

          {filteredCandidates.length === 0 && (
            <div className="px-3 py-3 text-xs text-[var(--workspace-muted)] space-y-2">
              <p>
                No matching {label.toLowerCase()} found for &ldquo;{query.trim()}&rdquo;.
                {emptySearchHint ? ` ${emptySearchHint}` : ''}
              </p>
              {onUseUnlistedName && query.trim() !== '' && (
                <button
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => {
                    const trimmed = query.trim();
                    setQuery('');
                    closeList();
                    setActiveIndex(-1);
                    onUseUnlistedName(trimmed);
                  }}
                  className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-[var(--workspace-sage)]/60 bg-[var(--workspace-sage-tint)] text-[var(--workspace-ink)] text-xs font-medium hover:opacity-90 text-left"
                >
                  Use &ldquo;{query.trim()}&rdquo; as a new {label}
                </button>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
 

/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The Quick-Jump Finder (`/` or `Ctrl/Cmd+K`, or the Find button). Type a
 * screen name, animal name, ear # / tattoo, open task, or memo pad to jump right there offline.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazy-loaded `QuickJumpDialog` (`src/components/QuickJumpDialog.tsx`).
 * Builds its active-only index lazily on mount so zero background indexing runs outside the dialog
 * and zero bytes from hidden modules are imported. Screen rows are gated through `isRouteEnabled`.
 */
import {
  Search,
  X,
} from 'lucide-react';
import { useDeferredValue, useEffect, useId, useRef, useState } from 'react';
import { usePlatformBridge } from '@app/PlatformBridgeContext';
import { useAccessibleDialog } from '@utils/useAccessibleDialog';
import { rankQuickJumpItems } from '../domain/quickJumpIndex';
import type { QuickJumpItem } from '../domain/quickJumpIndex';
import { QUICK_JUMP_TOP_MATCHES, type QuickJumpDialogProps } from './quickJump/shared';
import { useQuickJumpIndex } from './quickJump/useQuickJumpIndex';
import { QuickJumpResults } from './quickJump/Results';

export function QuickJumpDialog({
  snapshot,
  activeSpeciesName,
  isRouteEnabled,
  more: expandedProp,
  onMore: onExpandedChange,
  onSelectSettingsSection,
  onClose,
  onSelectRoute,
  onSelectAnimal,
  onSelectTask,
  onSelectMemo,
  sandboxOverrides,
}: QuickJumpDialogProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const platformBridge = usePlatformBridge();
  const dialogRef = useAccessibleDialog<HTMLDivElement>({
    isOpen: true,
    onClose,
    initialFocusRef: inputRef,
  });

  useEffect(() => {
    return platformBridge.registerBackHandler(() => {
      onClose();
      return true;
    }, 10);
  }, [platformBridge, onClose]);

  const inputId = useId();
  const listboxId = useId();
  const optionPrefix = useId();

  const [query, setQuery] = useState('');
  const deferredQuery = useDeferredValue(query);
  const [activeIndex, setActiveIndex] = useState(0);
  const [localExpanded, setLocalExpanded] = useState(false);
  const expanded = expandedProp ?? localExpanded;
  const setExpanded = (next: boolean) => {
    if (onExpandedChange) onExpandedChange(next);
    else setLocalExpanded(next);
  };

  const { indexed, results } = useQuickJumpIndex(
    snapshot,
    activeSpeciesName,
    isRouteEnabled,
    deferredQuery,
    sandboxOverrides
  );

  useEffect(() => {
    setActiveIndex(0);
    if (onExpandedChange) onExpandedChange(false);
    else setLocalExpanded(false);
    // Reset stage when the query changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [deferredQuery]);

  const shownResults = expanded ? results : results.slice(0, QUICK_JUMP_TOP_MATCHES);
  const clampedIndex = shownResults.length === 0 ? -1 : Math.min(activeIndex, shownResults.length - 1);
  const activeOptionId =
    clampedIndex >= 0 ? `${optionPrefix}-${clampedIndex}` : undefined;
  const trimmedQuery = deferredQuery.trim();

  const handleSelectItem = (item: QuickJumpItem) => {
    const entry = indexed.byId.get(item.id);
    if (!entry) return;
    onClose();
    const { target } = entry;
    if (target.kind === 'screen') {
      onSelectRoute(target.route);
    } else if (target.kind === 'settings') {
      if (onSelectSettingsSection) onSelectSettingsSection(target.sectionId);
      else {
        if (window._s) window._s(target.sectionId);
        else window._q = target.sectionId;
        onSelectRoute('settings');
      }
    } else if (target.kind === 'animal') {
      onSelectAnimal(target.animalId, target.species, target.isCrossSpecies);
    } else if (target.kind === 'task') {
      onSelectTask(target.taskId, target.species, target.isCrossSpecies);
    } else {
      onSelectMemo(target.scope, target.species, target.isCrossSpecies);
    }
  };

  const handleInputKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'ArrowDown') {
      if (shownResults.length === 0) return;
      event.preventDefault();
      setActiveIndex((prev) => (prev + 1) % shownResults.length);
    } else if (event.key === 'ArrowUp') {
      if (shownResults.length === 0) return;
      event.preventDefault();
      setActiveIndex((prev) => (prev - 1 + shownResults.length) % shownResults.length);
    } else if (event.key === 'Enter') {
      const ranked =
        query === deferredQuery ? results : rankQuickJumpItems(indexed.items, query, 25);
      const targetResults = expanded ? ranked : ranked.slice(0, QUICK_JUMP_TOP_MATCHES);
      const targetIndex =
        query === deferredQuery ? clampedIndex : targetResults.length > 0 ? 0 : -1;
      if (targetIndex < 0) return;
      const selected = targetResults[targetIndex];
      if (!selected) return;
      event.preventDefault();
      handleSelectItem(selected);
    }
  };

  useEffect(() => {
    if (clampedIndex < 0 || typeof document === 'undefined') return;
    const optionEl = document.getElementById(`${optionPrefix}-${clampedIndex}`);
    if (optionEl && typeof optionEl.scrollIntoView === 'function') {
      optionEl.scrollIntoView({ block: 'nearest', behavior: 'auto' });
    }
  }, [clampedIndex, optionPrefix]);

  return (
    <div
      ref={dialogRef}
      tabIndex={-1}
      role="dialog"
      aria-modal="true"
      aria-label="Quick jump finder"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
      className="fixed inset-0 kb-overlay z-(--z-modal) bg-black/60 backdrop-blur-xs flex items-start justify-center pt-3 sm:pt-12 px-3 pb-4 overflow-x-hidden"
    >
      <div className="bg-(--workspace-surface) border border-(--workspace-border) rounded-2xl shadow-2xl w-full max-w-xl max-h-[82vh] flex flex-col overflow-hidden focus:outline-none">
        <div className="flex items-center gap-2 px-3 py-2 border-b border-(--workspace-border)">
          <Search
            className="w-5 h-5 text-(--workspace-muted) shrink-0 ml-1"
            aria-hidden="true"
          />
          <label htmlFor={inputId} className="sr-only">
            Search animals, tasks, and screens
          </label>
          <input
            ref={inputRef}
            id={inputId}
            type="text"
            role="combobox"
            aria-expanded="true"
            aria-controls={listboxId}
            aria-activedescendant={activeOptionId}
            aria-autocomplete="list"
            aria-label="Search animals, tasks, and screens"
            autoComplete="off"
            autoCorrect="off"
            spellCheck={false}
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            onKeyDown={handleInputKeyDown}
            placeholder="Find screen, animal, ear #, task, or memo…"
            className="min-h-12 flex-1 min-w-0 bg-transparent text-sm sm:text-base text-(--workspace-ink) placeholder:text-(--workspace-muted) focus:outline-none focus-visible:ring-2 focus-visible:ring-(--workspace-sage) rounded-lg px-1"
          />
          {query !== '' && (
            <button
              type="button"
              onClick={() => {
                setQuery('');
                inputRef.current?.focus();
              }}
              aria-label="Clear search"
              className="min-h-11 min-w-11 rounded-lg hover:bg-(--workspace-subtle) flex items-center justify-center text-(--workspace-muted) hover:text-(--workspace-ink) shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-(--workspace-sage)"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            aria-label="Close quick jump finder"
            className="min-h-11 min-w-11 rounded-lg hover:bg-(--workspace-subtle) flex items-center justify-center text-(--workspace-muted) hover:text-(--workspace-ink) shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-(--workspace-sage)"
          >
            <span className="sr-only">Close</span>
            <kbd className="hidden sm:inline-block px-1.5 py-0.5 rounded border border-(--workspace-border) bg-(--workspace-canvas) font-mono text-[11px] font-semibold text-(--workspace-muted)">
              Esc
            </kbd>
            <X className="w-4 h-4 sm:hidden" aria-hidden="true" />
          </button>
        </div>

        <div role="status" aria-live="polite" className="sr-only">
          {results.length === 0
            ? `No matches for '${trimmedQuery}'. Try an ear #, name, or screen.`
            : `${results.length} ${results.length === 1 ? 'result' : 'results'} shown`}
        </div>

        <div
          id={listboxId}
          role="listbox"
          aria-label="Quick jump results"
          className={
            results.length === 0
              ? 'px-4 py-8 text-center text-sm text-(--workspace-muted)'
              : 'flex-1 overflow-y-auto scrollbar-themed divide-y divide-(--workspace-border)'
          }
        >
          {results.length === 0 ? (
            <div>{`No matches for '${trimmedQuery}'. Try an ear #, name, or screen.`}</div>
          ) : (
            <QuickJumpResults
              results={shownResults}
              totalCount={results.length}
              expanded={expanded}
              onExpand={() => setExpanded(true)}
              indexed={indexed}
              clampedIndex={clampedIndex}
              optionPrefix={optionPrefix}
              trimmedQuery={trimmedQuery}
              setActiveIndex={setActiveIndex}
              handleSelectItem={handleSelectItem}
            />
          )}
        </div>

        <div className="hidden sm:flex items-center justify-between gap-3 px-3.5 py-2 border-t border-(--workspace-border) bg-(--workspace-canvas) text-[11px] text-(--workspace-muted)">
          <span className="flex items-center gap-2">
            <span>
              <kbd className="px-1 py-0.5 rounded border border-(--workspace-border) bg-(--workspace-surface) font-mono text-[11px]">
                ↑↓
              </kbd>{' '}
              move
            </span>
            <span>
              <kbd className="px-1 py-0.5 rounded border border-(--workspace-border) bg-(--workspace-surface) font-mono text-[11px]">
                Enter
              </kbd>{' '}
              open
            </span>
            <span>
              <kbd className="px-1 py-0.5 rounded border border-(--workspace-border) bg-(--workspace-surface) font-mono text-[11px]">
                Esc
              </kbd>{' '}
              close
            </span>
          </span>
          <span>
            {trimmedQuery === ''
              ? 'Active screens first'
              : `${results.length} ${results.length === 1 ? 'match' : 'matches'}`}
          </span>
        </div>
      </div>
    </div>
  );
}

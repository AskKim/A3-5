/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The Bench header: back link, entry date, sheet reset, row and herd filters, breed chips, focus modes and session progress.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Bench header and session controls (`src/components/bench/BenchHeaderSection.tsx`).
 *
 * Markup moved verbatim from `src/components/BenchScreen.tsx`; state stays in the host.
 */

import { useEffect, useRef, useState, type Dispatch, type RefObject, type SetStateAction } from 'react';
import { Archive, ClipboardCheck, Plus, QrCode, RotateCcw, Search } from 'lucide-react';
import { useUndoToast } from '../../hooks/useUndoToast';
import {
  clearBenchSession,
  saveBenchSession,
  type BenchLastEntryTemplate,
} from '../../domain/benchSession';
import { BackControl } from '../BackControl';
import {
  BENCH_SECTION_ALL,
  BENCH_SECTION_UNASSIGNED,
  buildBenchQueue,
  extractSpeciesCageSections,
  type BenchFocusMode,
  type BenchStatusFilter,
} from '../../domain/bench';
import {
  formatCountNoun,
  formatReadableDate,
  getSpeciesIdentifierLabels,
  resolveSpeciesHerdView,
  todayDateIso,
} from '../../domain/models';
import type { ActiveSpeciesData } from '../../hooks/workspaceStore/storeFacades';
import type { AnimalSaveDraft } from '../../domain/animalConflicts';
import { listHerdBreeds } from '../herd/herdSelectors';
import { useActionNotice } from '@utils/useActionNotice';
import { FOCUS_MODES, ICON_PROPS, BUTTON_PROPS } from './benchHelpers';
import { CLASSES } from './benchClasses';




type BenchHeaderSectionArgs = readonly [
  ActiveSpeciesData['speciesProfile'],
  () => void,
  ((draft: AnimalSaveDraft) => Promise<string | null>) | undefined,
  Dispatch<SetStateAction<boolean>>,
  ReturnType<typeof buildBenchQueue>,
  boolean,
  string,
  ReturnType<typeof buildBenchQueue>[number] | null,
  string | null,
  Dispatch<SetStateAction<string | null>>,
  Record<string, string[]>,
  Dispatch<SetStateAction<Record<string, string[]>>>,
  ReturnType<typeof useActionNotice>,
  boolean,
  string,
  Dispatch<SetStateAction<string>>,
  ReturnType<typeof extractSpeciesCageSections>,
  BenchStatusFilter,
  Dispatch<SetStateAction<BenchStatusFilter>>,
  string,
  Dispatch<SetStateAction<string>>,
  ReturnType<typeof getSpeciesIdentifierLabels>,
  ReturnType<typeof resolveSpeciesHerdView>,
  ReturnType<typeof listHerdBreeds>,
  ReturnType<typeof buildBenchQueue>,
  string,
  Dispatch<SetStateAction<string>>,
  Dispatch<SetStateAction<string | null>>,
  boolean,
  BenchFocusMode,
  Dispatch<SetStateAction<BenchFocusMode>>,
  number,
  boolean,
  Dispatch<SetStateAction<boolean>>,
  number,
  number,
  boolean,
  boolean,
  Dispatch<SetStateAction<boolean>>,
  RefObject<HTMLButtonElement | null>,
  boolean,
  Dispatch<SetStateAction<boolean>>,
  RefObject<HTMLButtonElement | null>,
  { dateKey: string; loggedMap: Record<string, string[]> } | null,
  Dispatch<SetStateAction<{ dateKey: string; loggedMap: Record<string, string[]> } | null>>,
  BenchLastEntryTemplate | undefined,
  ReturnType<typeof useUndoToast>,
  typeof saveBenchSession,
  typeof clearBenchSession,
];

/**
 * The Clipboard entry card's archive action. It sits on its own row, away from the two read
 * actions, and asks before it moves an animal, with Cancel focused so a stray tap does nothing.
 */
export function BenchArchiveButton({
  animalName,
  disabled,
  onArchive,
}: {
  animalName: string;
  disabled: boolean;
  onArchive: () => void;
}) {
  const [confirming, setConfirming] = useState(false);
  const cancelRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (!confirming) return;
    cancelRef.current?.focus();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.stopPropagation();
        setConfirming(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [confirming]);

  if (!confirming) {
    return (
      <button
        {...BUTTON_PROPS}
        disabled={disabled}
        onClick={() => setConfirming(true)}
        className="min-h-[44px] px-3.5 py-2 rounded-xl border border-[var(--workspace-border)] text-[var(--workspace-muted)] hover:bg-[var(--workspace-subtle)] text-xs font-medium inline-flex items-center gap-1.5 disabled:opacity-40"
      >
        <Archive className="w-3.5 h-3.5" {...ICON_PROPS} />
        <span>Move to Archived</span>
      </button>
    );
  }

  return (
    <div
      role="status"
      aria-live="polite"
      className="w-full p-3 rounded-xl border border-[var(--workspace-terracotta)] bg-[var(--workspace-terracotta-tint)] flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 text-sm"
    >
      <span>Move {animalName} to Archived? Saved records stay.</span>
      <div className="flex flex-wrap items-center gap-2 shrink-0">
        <button
          ref={cancelRef}
          type="button"
          onClick={() => setConfirming(false)}
          className="min-h-11 min-w-11 px-3.5 py-2 rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-surface)] hover:bg-[var(--workspace-subtle)] text-xs font-semibold"
        >
          Cancel
        </button>
        <button
          type="button"
          onClick={() => {
            setConfirming(false);
            onArchive();
          }}
          className="min-h-11 min-w-11 px-3.5 py-2 rounded-xl bg-[var(--workspace-terracotta-button)] text-white text-xs font-semibold"
        >
          Move to Archived
        </button>
      </div>
    </div>
  );
}


export function renderBenchHeaderSection([
  speciesProfile,
  onBackToHub,
  onQuickAddAnimal,
  setQuickAddOpen,
  queue,
  benchFiltersActive,
  baseId,
  activeRow,
  entryDateIso,
  setEntryDateIso,
  loggedSessionMap,
  setLoggedSessionMap,
  actionNotice,
  hasCagesInUse,
  sectionFilter,
  setSectionFilter,
  sections,
  statusFilter,
  setStatusFilter,
  searchQuery,
  setSearchQuery,
  idLabels,
  herdViewMode,
  benchBreeds,
  scopeRows,
  breedFilter,
  setBreedFilter,
  setActiveAnimalId,
  cagesEnabled,
  focusMode,
  setFocusMode,
  unassignedCount,
  autoAdvance,
  setAutoAdvance,
  loggedInQueueCount,
  progressPercent,
  qrCodesEnabled,
  ,
  setQrScannerOpen,
  qrTriggerRef,
  confirmClearSession,
  setConfirmClearSession,
  cancelClearSessionRef,
  pendingPriorDaySession,
  setPendingPriorDaySession,
  lastEntryTemplate,
  undoToast,
  saveBenchSessionFn,
  clearBenchSessionFn,
]: BenchHeaderSectionArgs) {
  return (
    <section className="bg-[var(--workspace-surface)] border border-[var(--workspace-border)] rounded-2xl p-4 sm:p-5 space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1 min-w-0">
          <div className={CLASSES.r}>
            <BackControl place={`${speciesProfile.name} Hub`} onBack={onBackToHub} />
            <span className="text-[11px] font-mono uppercase tracking-wide px-2 py-0.5 rounded-md bg-[var(--workspace-sage-tint)] text-[var(--workspace-sage)] font-semibold">
              Quick Updates
            </span>
          </div>
          <h1
            id="page-title"
            className="font-display text-xl sm:text-2xl font-semibold flex items-center gap-2"
          >
            <ClipboardCheck className="w-5 h-5 text-[var(--workspace-sage)] shrink-0" {...ICON_PROPS} />
            <span>Clipboard · {speciesProfile.name}</span>
          </h1>
          <p className="text-xs text-[var(--workspace-muted)]">
            {cagesEnabled
              ? 'Log weights, body condition, nail trims or cage moves per row.'
              : 'Log weights, body condition and nail trims per animal.'}
          </p>
        </div>

        <div className={CLASSES.r}>
          {qrCodesEnabled && (
            <button
              ref={qrTriggerRef}
              type="button"
              onClick={() => setQrScannerOpen(true)}
              className={CLASSES.a}
            >
              <QrCode className="w-4 h-4" {...ICON_PROPS} />
              <span>Scan Card</span>
            </button>
          )}
          {onQuickAddAnimal && (queue.length > 0 || benchFiltersActive) && (
            <button
              {...BUTTON_PROPS}
              onClick={() => setQuickAddOpen(true)}
              className={CLASSES.c}
            >
              <Plus className="w-4 h-4" {...ICON_PROPS} />
              <span>Add {speciesProfile.name}</span>
            </button>
          )}
          <label
            htmlFor={`${baseId}-entry-date`}
            className={CLASSES.t}
          >
            Entry date
          </label>
          <input
            id={`${baseId}-entry-date`}
            type="date"
            value={entryDateIso ?? todayDateIso()}
            onChange={(e) => setEntryDateIso(e.target.value)}
            className="min-h-[44px] px-2.5 py-1.5 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-xs font-mono"
          />
          {Object.keys(loggedSessionMap).length > 0 && (
            <button
              {...BUTTON_PROPS}
              onClick={() => {
                setConfirmClearSession(true);
              }}
              title="Clear checkmarks (saved records stay)"
              className="min-h-11 min-w-11 px-3 py-1.5 rounded-xl border border-[var(--workspace-border)] hover:bg-[var(--workspace-subtle)] text-xs font-medium inline-flex items-center gap-1.5"
            >
              <RotateCcw className="w-3.5 h-3.5" {...ICON_PROPS} />
              <span>Reset Sheet</span>
            </button>
          )}
        </div>
      </div>

      {pendingPriorDaySession && (
        <div
          role="status"
          aria-live="polite"
          className="p-3 rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 text-sm"
        >
          <span>
            Resume checks ({formatReadableDate(pendingPriorDaySession.dateKey)},{' '}
            {Object.keys(pendingPriorDaySession.loggedMap).length} logged) or Start fresh?
          </span>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                const resumedDate = todayDateIso();
                setLoggedSessionMap(pendingPriorDaySession.loggedMap);
                setPendingPriorDaySession(null);
                saveBenchSessionFn({
                  version: 1,
                  species: speciesProfile.name,
                  dateKey: resumedDate,
                  loggedMap: pendingPriorDaySession.loggedMap,
                  ...(lastEntryTemplate ? { lastEntry: lastEntryTemplate } : {}),
                });
              }}
              className="min-h-11 min-w-11 px-3.5 py-2 rounded-xl bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] text-xs font-semibold"
            >
              Resume checks
            </button>
            <button
              type="button"
              onClick={() => {
                const freshDate = todayDateIso();
                setLoggedSessionMap({});
                setPendingPriorDaySession(null);
                clearBenchSessionFn(speciesProfile.name);
                if (lastEntryTemplate) {
                  saveBenchSessionFn({
                    version: 1,
                    species: speciesProfile.name,
                    dateKey: freshDate,
                    loggedMap: {},
                    lastEntry: lastEntryTemplate,
                  });
                }
              }}
              className="min-h-11 min-w-11 px-3.5 py-2 rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-surface)] hover:bg-[var(--workspace-subtle)] text-xs font-semibold"
            >
              Start fresh
            </button>
          </div>
        </div>
      )}

      {confirmClearSession && (
        <div
          role="status"
          aria-live="polite"
          className="p-3 rounded-xl border border-[var(--workspace-terracotta)] bg-[var(--workspace-terracotta-tint)] flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 text-sm"
        >
          <span>Clear checkmarks for {speciesProfile.name}? Saved records stay.</span>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              ref={cancelClearSessionRef}
              type="button"
              onClick={() => setConfirmClearSession(false)}
              className="min-h-11 min-w-11 px-3.5 py-2 rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-surface)] hover:bg-[var(--workspace-subtle)] text-xs font-semibold"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => {
                setLoggedSessionMap({});
                setConfirmClearSession(false);
                clearBenchSessionFn(speciesProfile.name);
                if (lastEntryTemplate) {
                  saveBenchSessionFn({
                    version: 1,
                    species: speciesProfile.name,
                    dateKey: todayDateIso(),
                    loggedMap: {},
                    lastEntry: lastEntryTemplate,
                  });
                }
                undoToast.dismiss();
                actionNotice.dismiss();
              }}
              className="min-h-11 min-w-11 px-3.5 py-2 rounded-xl bg-[var(--workspace-terracotta-button)] text-white text-xs font-semibold"
            >
              Clear checkmarks
            </button>
          </div>
        </div>
      )}

      {/* Row / Section Filter Bar + Status + Search */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-2.5">
        {hasCagesInUse && (
          <div className="md:col-span-4">
            <label
              htmlFor={`${baseId}-section-filter`}
              className={CLASSES.k}
            >
              Row / Section
            </label>
            <select
              id={`${baseId}-section-filter`}
              value={sectionFilter}
              onChange={(e) => setSectionFilter(e.target.value)}
              className={CLASSES.g}
            >
              <option value={BENCH_SECTION_ALL}>All Rows &amp; Cages</option>
              {sections.map((sec) => (
                <option key={sec} value={sec}>
                  Row / Section: {sec}
                </option>
              ))}
              <option value={BENCH_SECTION_UNASSIGNED}>Unassigned Animals Only</option>
            </select>
          </div>
        )}

        <div className={hasCagesInUse ? 'md:col-span-3' : 'md:col-span-5'}>
          <label
            htmlFor={`${baseId}-status-filter`}
            className={CLASSES.k}
          >
            Herd Group
          </label>
          <select
            id={`${baseId}-status-filter`}
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as BenchStatusFilter)}
            className={CLASSES.g}
          >
            <option value="housing">All Active Stock (fed and cared for)</option>
            <option value="active_only">Breeding Stock Only</option>
            <option value="junior_only">Juniors / Growouts Only</option>
          </select>
        </div>

        <div className={hasCagesInUse ? 'md:col-span-5' : 'md:col-span-7'}>
          <label
            htmlFor={`${baseId}-search`}
            className={CLASSES.k}
          >
            Quick Jump / Filter
          </label>
          <div className="relative">
            <Search
              className="w-4 h-4 text-[var(--workspace-muted)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              {...ICON_PROPS}
            />
            <input
              id={`${baseId}-search`}
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={
                hasCagesInUse
                  ? `Search cage, name or ${idLabels.shortLabel.toLowerCase()}...`
                  : `Search name or ${idLabels.shortLabel.toLowerCase()}...`
              }
              className="w-full min-h-[44px] pl-9 pr-3 py-2 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-xs"
              autoCorrect="off"
              autoCapitalize="none"
              spellCheck={false}
            />
          </div>
        </div>
      </div>

      {herdViewMode === 'by-breed' && benchBreeds.length > 1 && (
        <div className="bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] rounded-2xl px-3 py-2.5 space-y-2">
          <div className={CLASSES.w}>
            <span className="text-xs font-semibold">Breed</span>
            <span className={CLASSES.n}>
              Not a herd boundary: every animal stays in this {speciesProfile.name} herd.
            </span>
          </div>
          <div role="group" aria-label="Clipboard breed filter" className={CLASSES.u}>
            <button
              {...BUTTON_PROPS}
              aria-pressed={breedFilter === ''}
              onClick={() => setBreedFilter('')}
              className={`min-h-[44px] px-3.5 py-1 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                breedFilter === ''
                  ? CLASSES.i
                  : CLASSES.s
              }`}
            >
              All breeds ({scopeRows.length})
            </button>
            {benchBreeds.map((group) => (
              <button
                key={group.breed}
                {...BUTTON_PROPS}
                aria-pressed={breedFilter === group.breed}
                onClick={() => {
                  const next = breedFilter === group.breed ? '' : group.breed;
                  setBreedFilter(next);
                  setActiveAnimalId(null);
                }}
                className={`min-h-[44px] px-3.5 py-1 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                  breedFilter === group.breed
                    ? CLASSES.i
                    : CLASSES.s
                }`}
              >
                {group.breed} ({group.count})
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Focus Mode Strip + Auto-Advance Toggle + Progress Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
        <div className={CLASSES.u} role="group" aria-label="Entry focus mode">
          {FOCUS_MODES.filter((mode) => mode.id !== 'cage_move' || cagesEnabled).map((mode) => {
            const active = focusMode === mode.id;
            return (
              <button
                key={mode.id}
                {...BUTTON_PROPS}
                aria-pressed={active}
                onClick={() => setFocusMode(mode.id)}
                className={`min-h-[44px] px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors ${
                  active
                    ? CLASSES.i
                    : CLASSES.e
                }`}
              >
                {mode.label}
              </button>
            );
          })}
          {hasCagesInUse && unassignedCount > 0 && (
            <button
              {...BUTTON_PROPS}
              aria-pressed={sectionFilter === BENCH_SECTION_UNASSIGNED}
              onClick={() =>
                setSectionFilter((prev) =>
                  prev === BENCH_SECTION_UNASSIGNED ? BENCH_SECTION_ALL : BENCH_SECTION_UNASSIGNED
                )
              }
              className={`min-h-[44px] px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors ${
                sectionFilter === BENCH_SECTION_UNASSIGNED
                  ? CLASSES.h
                  : CLASSES.e
              }`}
            >
              Unassigned ({unassignedCount})
            </button>
          )}
        </div>

        <label className="inline-flex items-center gap-2 min-h-[44px] text-xs font-medium cursor-pointer select-none">
          <input
            type="checkbox"
            checked={autoAdvance}
            onChange={(e) => setAutoAdvance(e.target.checked)}
            className="w-4 h-4 accent-[var(--workspace-sage)] rounded"
          />
          <span>Auto-advance to next unlogged</span>
        </label>
      </div>

      {/* Session Progress Indicator */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between text-[11px] text-[var(--workspace-muted)]">
          <span>
            Clipboard Queue:{' '}
            <strong className="text-[var(--workspace-ink)] tabular-nums">
              {formatCountNoun(queue.length, 'animal')}
            </strong>
          </span>
          <span className="tabular-nums font-medium">
            <strong className="text-[var(--workspace-sage)]">{loggedInQueueCount}</strong> / {queue.length} logged ({progressPercent}%)
          </span>
        </div>
        <div
          role="progressbar"
          aria-valuenow={progressPercent}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label="Clipboard session completion"
          className="h-2 w-full rounded-full bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] overflow-hidden"
        >
          <div
            className="h-full bg-[var(--workspace-sage)] transition-all duration-200"
            style={{ width: `${progressPercent}%` }}
          />
        </div>
      </div>
    </section>
  );
}

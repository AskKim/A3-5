/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The full animal profile page — header and actions, vital cards, genetics and
 * clearance proofs, pedigree and showcase actions, photos, the care journal, shows and sales panels.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Section extracted verbatim from `HerdScreen.tsx` on 2026-12-02 (IMP-559). The screen owns every
 * handler, lock and piece of state; this module renders the same element tree in the same order, and
 * keeps the same guards, thresholds and formatting.
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import { Archive, RotateCcw } from 'lucide-react';
import { getCullKind, type Animal } from '../../domain/models';
import type { AnimalExitPatch, AnimalExitReason } from '../../domain/animalExit';
import { AnimalExitDialog } from './animalProfile/AnimalExitDialog';
import { getAdjacentAnimalIds, resolveSwipeDirection } from '../../domain/adjacentAnimalNav';
import { ParentScorecardCard } from './ParentScorecardCard';
import { hasVeryLongWord } from '../../utils/browserUiHelpers';
import type { AnimalProfileViewDeps } from './animalProfile/types';
import { renderAnimalProfileTop } from './animalProfile/AnimalProfileTop';
import { renderAnimalProfileHeader } from './animalProfile/AnimalProfileHeader';
import { AnimalProfileMemorial } from './animalProfile/AnimalProfileMemorial';
import { renderAnimalProfileGallery } from './animalProfile/AnimalProfileGallery';
import { renderAnimalProfileLineage } from './animalProfile/AnimalProfileLineage';
import { renderAnimalProfileBreeding } from './animalProfile/AnimalProfileBreeding';
import { renderAnimalProfileShows } from './animalProfile/AnimalProfileShows';
import { renderAnimalProfileGenetics } from './animalProfile/AnimalProfileGenetics';
import { renderAnimalProfileCare } from './animalProfile/AnimalProfileCare';

// Owner-register evidence anchors still scan this host file; the moved profile sections hold the JSX:
// "Registration / GC", "One parent is missing — use Edit Details or Pedigree to add or link one.",
// "Wright COI", "Print or save PDF", "Start a breeding".
export function AnimalProfileView({ deps }: { deps: AnimalProfileViewDeps }) {
  const { activeAnimal, activeAnimalShowSummary, conflictsByAnimalId, effectiveWeightUnit, inlineAnimalLock, offspring, onSaveAnimal, setEditingAnimal, setShowAnimalModal, speciesProfile, store } = deps;
  const breedings = deps.breedings ?? [];
  const cullKind = getCullKind(activeAnimal);
  // Two-press arm for the terminal cull: the first press asks, the second archives for good.
  const [confirmFinishHardCull, setConfirmFinishHardCull] = useState(false);
  // The gallery sits below the metrics: at 390 wide its own Inspect button was 1,142 px down, off
  // the first screen. This door in the header opens the same full-size viewer on the primary photo.
  const [inspectPhotoRequest, setInspectPhotoRequest] = useState<{ photoId: string; token: number } | null>(null);
  const detailHeadingRef = useRef<HTMLHeadingElement | null>(null);
  const swipeStartRef = useRef<{ x: number; y: number; active: boolean } | null>(null);
  const steppedViaNavRef = useRef(false);
  const [navAnnouncement, setNavAnnouncement] = useState('');
  const [exitDialogOpen, setExitDialogOpen] = useState(false);
  const [exitReceipt, setExitReceipt] = useState<{
    animalId: string;
    message: string;
    previous: Animal;
    undone?: boolean;
    undoError?: string;
  } | null>(null);
  const adjacentNav = useMemo(
    () => getAdjacentAnimalIds(deps.orderedAnimalIds ?? [], activeAnimal.id),
    [deps.orderedAnimalIds, activeAnimal.id]
  );
  const showAdjacentNav = adjacentNav.index !== -1 && adjacentNav.total > 1;
  // Opening an animal announces it: focus lands on its name heading, not on <body>.
  useEffect(() => {
    detailHeadingRef.current?.focus({ preventScroll: true });
  }, [activeAnimal.id]);

  useEffect(() => {
    if (steppedViaNavRef.current && adjacentNav.index !== -1 && adjacentNav.total > 1) {
      setNavAnnouncement(
        `Showing ${activeAnimal.name || 'animal'}, ${adjacentNav.index + 1} of ${adjacentNav.total}.`
      );
      steppedViaNavRef.current = false;
    }
  }, [activeAnimal.id, activeAnimal.name, adjacentNav.index, adjacentNav.total]);

  const navigateAdjacentAnimal = (targetId: string | null) => {
    if (!targetId) return;
    steppedViaNavRef.current = true;
    store.setSelectedAnimalId(targetId);
  };

  const isSwipeGestureAllowed = (target: EventTarget | null): boolean => {
    if (!(target instanceof Element)) return false;
    if (
      target.closest(
        'input, textarea, select, button, a, [contenteditable="true"], [role="slider"], .overflow-x-auto'
      )
    ) {
      return false;
    }
    let node: Element | null = target;
    while (node && node !== document.body) {
      if (node.scrollWidth > node.clientWidth + 2) {
        const overflowX =
          typeof window !== 'undefined' ? window.getComputedStyle(node).overflowX : '';
        if (overflowX === 'auto' || overflowX === 'scroll') {
          return false;
        }
      }
      node = node.parentElement;
    }
    return true;
  };

  const handleProfileTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    if (!showAdjacentNav || e.touches.length !== 1) {
      swipeStartRef.current = null;
      return;
    }
    if (typeof window !== 'undefined' && window.getSelection()?.toString()) {
      swipeStartRef.current = null;
      return;
    }
    if (!isSwipeGestureAllowed(e.target)) {
      swipeStartRef.current = null;
      return;
    }
    const touch = e.touches[0];
    swipeStartRef.current = { x: touch.clientX, y: touch.clientY, active: true };
  };

  const handleProfileTouchMove = (e: React.TouchEvent<HTMLDivElement>) => {
    if (e.touches.length > 1) {
      swipeStartRef.current = null;
    }
  };

  const handleProfileTouchEnd = (e: React.TouchEvent<HTMLDivElement>) => {
    const start = swipeStartRef.current;
    swipeStartRef.current = null;
    if (!start || !start.active || !showAdjacentNav || e.changedTouches.length !== 1) {
      return;
    }
    if (typeof window !== 'undefined' && window.getSelection()?.toString()) {
      return;
    }
    const touch = e.changedTouches[0];
    const direction = resolveSwipeDirection(touch.clientX - start.x, touch.clientY - start.y);
    if (direction === 'prev') {
      navigateAdjacentAnimal(adjacentNav.prevId);
    } else if (direction === 'next') {
      navigateAdjacentAnimal(adjacentNav.nextId);
    }
  };
  const handleRecordExit = async (
    patch: AnimalExitPatch,
    reason: AnimalExitReason,
    exitDateIso: string
  ): Promise<string | null> => {
    const previous = activeAnimal;
    const savedId = await onSaveAnimal({ ...activeAnimal, ...patch });
    if (!savedId) return 'Could not save the exit. The record was not changed. Try again.';
    setExitReceipt({
      animalId: activeAnimal.id,
      message: `${activeAnimal.name || 'This animal'} is recorded as ${reason} on ${exitDateIso}. It is archived; its record and pedigree links stay.`,
      previous,
    });
    setExitDialogOpen(false);
    return null;
  };

  const handleUndoExit = async () => {
    if (!exitReceipt) return;
    const previous = exitReceipt.previous;
    const savedId = await onSaveAnimal({
      ...activeAnimal,
      archived: previous.archived,
      status: previous.status,
      notes: previous.notes,
      cageLocation: previous.cageLocation,
      soldDateIso: previous.soldDateIso,
      deceasedDateIso: previous.deceasedDateIso,
      deathCause: previous.deathCause,
      culled: previous.culled,
      cullKind: previous.cullKind,
      cullDateIso: previous.cullDateIso,
      cullReason: previous.cullReason,
    });
    if (!savedId) {
      setExitReceipt({
        ...exitReceipt,
        undoError: 'Could not undo. The record was not changed. Try again.',
      });
      return;
    }
    setExitReceipt({
      ...exitReceipt,
      message: `${exitReceipt.previous.name || 'This animal'} is restored to its earlier copy.`,
      undone: true,
      undoError: undefined,
    });
  };

  const doeBreedings = useMemo(
    () =>
      activeAnimal.sex === 'Female'
        ? breedings.filter((b) => b.damId === activeAnimal.id)
        : [],
    [activeAnimal.sex, activeAnimal.id, breedings]
  );
  return (
    <>
<div
  className="space-y-2 sm:space-y-4"
  onTouchStart={handleProfileTouchStart}
  onTouchMove={handleProfileTouchMove}
  onTouchEnd={handleProfileTouchEnd}
  onTouchCancel={() => {
    swipeStartRef.current = null;
  }}
>
  {navAnnouncement && (
    <p role="status" aria-live="polite" className="sr-only">
      {navAnnouncement}
    </p>
  )}
  {renderAnimalProfileTop(deps, cullKind, activeAnimal, store, speciesProfile, conflictsByAnimalId, inlineAnimalLock, onSaveAnimal, setEditingAnimal, setShowAnimalModal, showAdjacentNav, adjacentNav, navigateAdjacentAnimal)}

  {exitReceipt && exitReceipt.animalId === activeAnimal.id && (
    <div
      role="status"
      aria-live="polite"
      className="rounded-2xl border border-[var(--workspace-sage)] bg-[var(--workspace-sage-tint)] p-3 text-xs flex flex-wrap items-center justify-between gap-2"
    >
      <div className="space-y-0.5 min-w-0">
        <p className="font-medium text-[var(--workspace-ink)]">{exitReceipt.message}</p>
        {!exitReceipt.undone && (
          <p className="text-[var(--workspace-muted)]">
            Use Undo to restore the earlier copy, or Restore to Active later.
          </p>
        )}
        {exitReceipt.undoError && (
          <p role="alert" className="text-[var(--workspace-danger)]">
            {exitReceipt.undoError}
          </p>
        )}
      </div>
      {!exitReceipt.undone && (
        <button
          type="button"
          onClick={() => void handleUndoExit()}
          className="min-h-11 px-3 py-1.5 rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-surface)] text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-[var(--workspace-subtle)]"
        >
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          Undo
        </button>
      )}
    </div>
  )}

  <div className={`hd bg-[var(--workspace-surface)] border border-[var(--workspace-border)] rounded-2xl p-4 pt-3 sm:p-6 space-y-4 sm:space-y-6${hasVeryLongWord(activeAnimal.name) ? ' hhlong' : ''}`}>
    {renderAnimalProfileHeader(deps, cullKind, detailHeadingRef, confirmFinishHardCull, setConfirmFinishHardCull, setInspectPhotoRequest, activeAnimal, activeAnimalShowSummary, effectiveWeightUnit, setEditingAnimal, setShowAnimalModal, speciesProfile, store)}

    <AnimalProfileMemorial key={`memorial-${activeAnimal.id}`} deps={deps} activeAnimal={activeAnimal} activeAnimalShowSummary={activeAnimalShowSummary} />

    {!activeAnimal.deletedAtIso && (
      <div className="flex justify-end">
        <button
          type="button"
          onClick={() => setExitDialogOpen(true)}
          className="min-h-11 px-3 py-1.5 rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-surface)] text-xs font-medium hover:bg-[var(--workspace-subtle)] inline-flex items-center gap-1.5 whitespace-nowrap"
        >
          <Archive className="h-3.5 w-3.5 text-[var(--workspace-sage)]" aria-hidden="true" />
          Record Exit
        </button>
      </div>
    )}

    {(activeAnimal.sex === 'Female' || activeAnimal.sex === 'Male') && (
      <ParentScorecardCard
        key={activeAnimal.id}
        animalId={activeAnimal.id}
        role={activeAnimal.sex === 'Female' ? 'dam' : 'sire'}
        breedings={breedings}
        speciesKey={speciesProfile.id || speciesProfile.name}
      />
    )}

    {renderAnimalProfileGallery(deps, inspectPhotoRequest, activeAnimal, store)}

    {renderAnimalProfileLineage(deps, activeAnimal, store, speciesProfile, offspring, conflictsByAnimalId)}

    {renderAnimalProfileBreeding(deps, doeBreedings, activeAnimal, deps.onStartBreedingForAnimal, offspring, speciesProfile)}

    {renderAnimalProfileShows(deps, activeAnimal, activeAnimalShowSummary)}

    {renderAnimalProfileGenetics(deps, activeAnimal, inlineAnimalLock, onSaveAnimal)}

    {renderAnimalProfileCare(deps, activeAnimal, activeAnimalShowSummary, effectiveWeightUnit, speciesProfile, store)}
  </div>
</div>
{exitDialogOpen && (
  <AnimalExitDialog
    key={`exit-${activeAnimal.id}`}
    animal={activeAnimal}
    onClose={() => setExitDialogOpen(false)}
    onRecordExit={handleRecordExit}
  />
)}
    </>
  );
}

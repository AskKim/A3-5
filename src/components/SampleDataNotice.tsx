/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The sample-data strip: how much sample data is in the workspace, one click to
 * choose a species with no sample records to load, and one click to remove every sample record.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Sample data notice (`SampleDataNotice`), shared by Home and Settings.
 *
 * Sample rows are the built-in `seed-` entities. They are never pre-populated any more, but a keeper
 * who explored them must always be able to see how much is left and clear it in one action — that
 * visibility is what stops sample records and real records being silently mixed.
 *
 * Removal starts from one drop-down button: its label says it opens a menu, and its options are one
 * row per added species that still holds sample records, then "Remove all sample data". A tap outside
 * the menu or the Escape key closes it without removing anything.
 *
 * Every option is drawn as a raised row, not as loose text: its own edge and surface sit above the
 * panel, it answers hover and press, it states focus for the keyboard, and it holds a 44px tap
 * target at phone width. The remove-everything row also carries the bin icon and an outlined edge,
 * so it reads as the heavier choice without leaning on its colour alone.
 *
 * Removal is a two-step confirmation that names the computed counts, and it is explicitly not the
 * typed factory-wipe phrase: removing sample data does not destroy the keeper's own records, and the
 * copy says so. Every count is computed from the snapshot at render time.
 */

import { ChevronDown, Database, Sparkles, Trash2 } from 'lucide-react';
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent as ReactKeyboardEvent } from 'react';
import { countSpeciesTestingRecords, type WorkspaceSnapshot } from '../domain/models';
import { evaluateSetupState } from '../domain/onboarding';
import { countEditedSampleAnimals, editedSampleAnimalsSentence } from '../domain/models';

/** Arrow, Home and End step over the enabled menu items, wrapping like the BreedPicker pattern. */
function stepMenuIndex(
  current: number,
  total: number,
  key: string,
  isDisabled: (index: number) => boolean
): number {
  if (total <= 0) return -1;
  if (key === 'Home') {
    for (let i = 0; i < total; i++) if (!isDisabled(i)) return i;
    return -1;
  }
  if (key === 'End') {
    for (let i = total - 1; i >= 0; i--) if (!isDisabled(i)) return i;
    return -1;
  }
  const delta = key === 'ArrowDown' ? 1 : -1;
  let next = current < 0 || current >= total ? (delta > 0 ? 0 : total - 1) : (current + delta + total) % total;
  for (let steps = 0; steps < total; steps++) {
    if (!isDisabled(next)) return next;
    next = (next + delta + total) % total;
  }
  return -1;
}

interface SampleDataNoticeProps {
  snapshot: WorkspaceSnapshot;
  onRemoveAllSampleData?: () => void | Promise<void>;
  /** Removes one species' sample rows; the species gets its own option in the removal menu. */
  onRemoveSpeciesSampleData?: (speciesName: string) => void | Promise<void>;
  onLoadSampleData?: (speciesNames: string[]) => void | Promise<void>;
  /**
   * Opens one species' workspace. Offered on the strip so the keeper who chose the sample herd has
   * its own door on the first screen: the species card's `Open Hub` sat at y 997 against an 844 px
   * screen at 390, below the fold (keeper walk finding 5, 2026-12-14).
   */
  onOpenSpecies?: ((speciesName: string) => void) | undefined;
  /** Home uses one compact row; Settings keeps the full explanation. */
  compact?: boolean;
  /** Home top bar: slim 'Sample herd added.' row, no Dismiss, Delete dropdown per species. */
  slim?: boolean;
}

export function SampleDataNotice({
  snapshot,
  onRemoveAllSampleData,
  onRemoveSpeciesSampleData,
  onLoadSampleData,
  onOpenSpecies,
  compact = false,
  slim = false,
}: SampleDataNoticeProps) {
  /** `'all'`, one species name, or `null` when no confirmation is open. */
  const [confirming, setConfirming] = useState<'all' | string | null>(null);
  /** One menu holds every removal choice: each added species with sample rows, then Remove all. */
  const [menuOpen, setMenuOpen] = useState(false);
  /** Short chooser for loading sample data: no species loads until the keeper picks one. */
  const [loadChooserOpen, setLoadChooserOpen] = useState(false);
  const loadChooserButtonRef = useRef<HTMLButtonElement | null>(null);
  const loadChooserRef = useRef<HTMLDivElement | null>(null);
  /** The confirmation panel can sit below a long per-species list; bring it into view when it opens. */
  const confirmRef = useRef<HTMLDivElement | null>(null);
  const confirmCancelRef = useRef<HTMLButtonElement | null>(null);
  useLayoutEffect(() => {
    if (confirming !== null) {
      confirmRef.current?.scrollIntoView?.({ block: 'nearest' });
      // Safe first focus: Enter cancels, it never confirms the removal.
      confirmCancelRef.current?.focus({ preventScroll: true });
    }
  }, [confirming]);
  /** The menu button and the menu panel: a tap on anything else closes the open menu. */
  const menuButtonRef = useRef<HTMLButtonElement | null>(null);
  const menuRef = useRef<HTMLDivElement | null>(null);
  /** ArrowDown opens on the first item and ArrowUp opens on the last, like a menu button. */
  const menuOpenFocusRef = useRef<'first' | 'last'>('first');
  const getMenuItems = () =>
    menuRef.current
      ? Array.from(menuRef.current.querySelectorAll<HTMLButtonElement>('[role="menuitem"]'))
      : [];
  const onMenuKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    const items = getMenuItems();
    if (items.length === 0) return;
    if (event.key === 'Tab') {
      // Menu items stay out of the Tab order; Tab closes the menu and moves on.
      setMenuOpen(false);
      return;
    }
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp' || event.key === 'Home' || event.key === 'End') {
      event.preventDefault();
      const current = items.indexOf(document.activeElement as HTMLButtonElement);
      const next = stepMenuIndex(current, items.length, event.key, (i) => items[i].disabled);
      if (next >= 0) items[next].focus();
      return;
    }
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      const current = items.indexOf(document.activeElement as HTMLButtonElement);
      if (current >= 0) items[current].click();
    }
  };
  useEffect(() => {
    if (!menuOpen) return;
    const items = getMenuItems();
    const start = stepMenuIndex(
      -1,
      items.length,
      menuOpenFocusRef.current === 'last' ? 'ArrowUp' : 'ArrowDown',
      (i) => items[i].disabled
    );
    if (start >= 0) items[start].focus();
    /** A tap outside the button and the panel closes the menu; a tap inside either one is kept. */
    const handleMenuOutsidePointerDown = (event: Event) => {
      const target = event.target as Node | null;
      if (!target) return;
      if (menuRef.current?.contains(target) || menuButtonRef.current?.contains(target)) return;
      setMenuOpen(false);
    };
    /** Escape closes the menu and puts focus back on its button, so the keyboard stays where it was. */
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      setMenuOpen(false);
      menuButtonRef.current?.focus();
    };
    document.addEventListener('mousedown', handleMenuOutsidePointerDown);
    document.addEventListener('touchstart', handleMenuOutsidePointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleMenuOutsidePointerDown);
      document.removeEventListener('touchstart', handleMenuOutsidePointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [menuOpen]);
  useEffect(() => {
    if (!loadChooserOpen) return;
    const handleLoadChooserOutsidePointerDown = (event: Event) => {
      const target = event.target as Node | null;
      if (!target) return;
      if (loadChooserRef.current?.contains(target) || loadChooserButtonRef.current?.contains(target)) return;
      setLoadChooserOpen(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      setLoadChooserOpen(false);
      loadChooserButtonRef.current?.focus();
    };
    document.addEventListener('mousedown', handleLoadChooserOutsidePointerDown);
    document.addEventListener('touchstart', handleLoadChooserOutsidePointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleLoadChooserOutsidePointerDown);
      document.removeEventListener('touchstart', handleLoadChooserOutsidePointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [loadChooserOpen]);
  const [busy, setBusy] = useState(false);
  /** Names the write in flight, so a phone never shows a dimmed button and a frozen screen. */
  const [busyNote, setBusyNote] = useState<string | null>(null);
  const setup = useMemo(() => evaluateSetupState(snapshot), [snapshot]);

  /**
   * Species that have a profile but no sample records yet, in profile order. `Explore more` opens
   * a short chooser naming all of them; only the species the keeper picks is loaded.
   *
   * Computed at render instead of inside the click so the button is not offered when there is
   * nothing left to load: pressing it there ended in "Choose at least one species", an error with
   * no species control on this surface to satisfy.
   */
  const missingSampleSpecies = useMemo(() => {
    const withSamples = new Set(setup.sampleSpeciesNames.map((name) => name.trim().toLowerCase()));
    return snapshot.speciesProfiles
      .filter((profile) => !withSamples.has(profile.name.trim().toLowerCase()))
      .map((profile) => profile.name);
  }, [setup.sampleSpeciesNames, snapshot.speciesProfiles]);

  const perSpecies = useMemo(
    () =>
      snapshot.speciesProfiles
        .map((sp) => ({ name: sp.name, count: countSpeciesTestingRecords(snapshot, sp.name) }))
        .filter((row) => row.count > 0),
    [snapshot]
  );

  /** Opens the confirmation panel for one choice and closes the menu. */
  const chooseRemoval = (choice: 'all' | string) => {
    setMenuOpen(false);
    setConfirming(choice);
  };

  const canRemove = Boolean(onRemoveAllSampleData || onRemoveSpeciesSampleData);
  // Edited sample animals are removed too, so the prompt warns how many edits go with them.
  const editedAnimalsRemoved = (speciesName?: string) =>
    countEditedSampleAnimals(snapshot, speciesName);
  const onlySample = 'Only sample data is removed — your own and imported records are not touched.';
  const reloadHint = ' You can load the sample herd again later if you want it back.';

  const runBusyAction = async (action: () => void | Promise<void>, note?: string) => {
    if (busy) return;
    setBusy(true);
    setBusyNote(note ?? null);
    try {
      await action();
    } finally {
      setBusy(false);
      setBusyNote(null);
      setConfirming(null);
    }
  };

  /** Every busy button says what it is doing, and the strip says the wait is expected. */
  const loadNote = (speciesCount: number) =>
    `Loading sample ${speciesCount === 1 ? 'herd' : 'herds'} for ${speciesCount} species. This can take a few seconds on a phone — keep this screen open.`;
  const removeNote = (recordCount: number) =>
    `Removing ${recordCount.toLocaleString()} sample records. This can take a few seconds on a phone — keep this screen open.`;

  /** One chooser serves both sample doors: empty first-run and `Explore more` on an existing card. */
  const loadSpeciesChooser = (speciesNames: readonly string[]) => (
    <div
      ref={loadChooserRef}
      id="sample-data-load-chooser"
      role="group"
      aria-label="Choose a species to load sample data"
      className="w-full rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-surface)] p-1.5 space-y-0.5"
    >
      <p className="px-2.5 pt-1 pb-0.5 text-[11px] text-[var(--workspace-muted)]">
        Choose a species to load sample data
      </p>
      {speciesNames.map((speciesName) => (
        <button
          key={speciesName}
          type="button"
          disabled={busy}
          onClick={() => {
            setLoadChooserOpen(false);
            void runBusyAction(() => onLoadSampleData?.([speciesName]), loadNote(1));
          }}
          className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-subtle)] text-left text-xs font-semibold text-[var(--workspace-ink)] transition-colors hover:border-[var(--workspace-sage)] hover:bg-[var(--workspace-sage-tint)] active:translate-y-px active:bg-[var(--workspace-border)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--workspace-sage)] disabled:opacity-50"
        >
          {speciesName}
        </button>
      ))}
    </div>
  );

  if (setup.sampleRecordCount > 0) {
    const speciesCount = setup.sampleSpeciesNames.length;
    const removalMenuAndConfirm = (
      <>
        {canRemove && menuOpen && (
          <div
            ref={menuRef}
            id="sample-data-removal-menu"
            role="menu"
            aria-label="Remove sample data options"
            onKeyDown={onMenuKeyDown}
            className="rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-surface)] p-1.5 space-y-0.5"
          >
            {onRemoveSpeciesSampleData &&
              perSpecies.map((row) => (
                <button
                  key={row.name}
                  type="button"
                  role="menuitem"
                  tabIndex={-1}
                  disabled={busy}
                  onClick={() => chooseRemoval(row.name)}
                  className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-subtle)] text-left text-xs text-[var(--workspace-ink)] transition-colors hover:border-[var(--workspace-sage)] hover:bg-[var(--workspace-sage-tint)] active:translate-y-px active:bg-[var(--workspace-border)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--workspace-sage)] disabled:opacity-50 flex items-center justify-between gap-2"
                >
                  <span>Remove {row.name} sample data</span>
                  <span className="text-[11px] text-[var(--workspace-muted)] tabular-nums">
                    {row.count.toLocaleString()}
                  </span>
                </button>
              ))}
            {onRemoveAllSampleData && (
              <button
                type="button"
                role="menuitem"
                tabIndex={-1}
                disabled={busy}
                onClick={() => chooseRemoval('all')}
                className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-[var(--workspace-terracotta)] bg-[var(--workspace-terracotta-tint)] text-left text-xs font-semibold text-[var(--workspace-terracotta)] transition-colors hover:bg-[var(--workspace-terracotta)] hover:text-[var(--workspace-on-danger)] active:translate-y-px active:bg-[var(--workspace-terracotta)] active:text-[var(--workspace-on-danger)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--workspace-terracotta)] disabled:opacity-50 flex items-center justify-between gap-2"
              >
                <span className="inline-flex items-center gap-1.5">
                  <Trash2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  Remove all sample data
                </span>
                <span className="text-[11px] tabular-nums">
                  {setup.sampleRecordCount.toLocaleString()}
                </span>
              </button>
            )}
          </div>
        )}

        {confirming !== null && (
          <div
            ref={confirmRef}
            role="group"
            aria-label="Confirm sample-data removal"
            className="rounded-xl border border-[var(--workspace-terracotta)] bg-[var(--workspace-surface)] p-3 space-y-2 scroll-mt-4"
          >
            <p className="text-xs text-[var(--workspace-ink)]">
              {confirming === 'all'
                ? `Remove ${setup.sampleRecordCount.toLocaleString()} sample records (${setup.sampleAnimalCount.toLocaleString()} sample animals) across ${speciesCount} species? ${onlySample}${editedSampleAnimalsSentence(editedAnimalsRemoved())}${reloadHint}`
                : `Remove ${(perSpecies.find((row) => row.name === confirming)?.count ?? 0).toLocaleString()} sample records in ${confirming}? ${onlySample}${editedSampleAnimalsSentence(editedAnimalsRemoved(confirming))}${reloadHint}`}
            </p>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={busy}
                onClick={() =>
                  void runBusyAction(
                    () =>
                      confirming === 'all'
                        ? onRemoveAllSampleData?.()
                        : onRemoveSpeciesSampleData?.(confirming),
                    removeNote(
                      confirming === 'all'
                        ? setup.sampleRecordCount
                        : (perSpecies.find((row) => row.name === confirming)?.count ?? 0)
                    )
                  )
                }
                className="min-h-[44px] px-3.5 py-1.5 rounded-lg bg-[var(--workspace-terracotta-button)] text-white text-xs font-semibold disabled:opacity-50"
              >
                {busy
                  ? 'Removing…'
                  : confirming === 'all'
                    ? 'Remove sample data'
                    : `Remove ${confirming} sample data`}
              </button>
              <button
                ref={confirmCancelRef}
                type="button"
                disabled={busy}
                onClick={() => setConfirming(null)}
                className="min-h-[44px] px-3 py-1.5 rounded-lg border border-[var(--workspace-border)] text-xs font-medium"
              >
                Cancel
              </button>
            </div>
          </div>
        )}
      </>
    );
    if (slim) {
      return (
        <section aria-label="Sample data" className="bg-[var(--workspace-sage-tint)] border border-[var(--workspace-sage)] rounded-xl px-3 py-1 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-semibold text-[var(--workspace-ink)]">Sample herd added.</p>
            {canRemove && (
              <button ref={menuButtonRef} type="button" disabled={busy} aria-haspopup="menu" aria-expanded={menuOpen} aria-controls="sample-data-removal-menu"
                onClick={() => { menuOpenFocusRef.current = 'first'; setMenuOpen((open) => !open); }}
                onKeyDown={(event) => { if (event.key === 'ArrowDown' || event.key === 'ArrowUp') { event.preventDefault(); menuOpenFocusRef.current = event.key === 'ArrowUp' ? 'last' : 'first'; setMenuOpen(true); } }}
                className="h-11 -my-3 rounded-lg text-white text-[11px] font-semibold disabled:opacity-50 inline-flex items-center group">
                <span className="h-7 px-3 rounded-lg bg-[var(--workspace-terracotta-button)] inline-flex items-center gap-1.5 group-hover:opacity-95">
                  <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />Delete
                  <ChevronDown className={`w-3.5 h-3.5 transition-transform ${menuOpen ? 'rotate-180' : ''}`} aria-hidden="true" />
                </span>
              </button>
            )}
          </div>
          {busyNote && <p role="status" aria-live="polite" className="text-[11px] text-[var(--workspace-muted)]">{busyNote}</p>}
          {removalMenuAndConfirm}
        </section>
      );
    }
    return (
      <section
        aria-label="Sample data"
        className={
          compact
            ? 'bg-[var(--workspace-sage-tint)] border border-[var(--workspace-sage)] rounded-xl px-3 py-2 space-y-2'
            : 'bg-[var(--workspace-sage-tint)] border border-[var(--workspace-sage)] rounded-2xl px-4 py-3 space-y-2'
        }
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-start gap-2 min-w-0">
            <Sparkles className="w-4 h-4 text-[var(--workspace-sage)] mt-0.5 shrink-0" aria-hidden="true" />
            <div className="min-w-0">
              <p className="text-xs font-semibold text-[var(--workspace-ink)]">
                Sample data: {setup.sampleRecordCount.toLocaleString()} records across{' '}
                {speciesCount} {speciesCount === 1 ? 'species' : 'species'}
              </p>
              {!compact && (
                <p className="text-[11px] text-[var(--workspace-muted)]">
                  {setup.sampleAnimalCount.toLocaleString()} sample animals, not your own — remove
                  them whenever you like.
                </p>
              )}
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            {onOpenSpecies && setup.sampleSpeciesNames[0] && (
              <button
                type="button"
                disabled={busy}
                onClick={() => onOpenSpecies(setup.sampleSpeciesNames[0])}
                className="min-h-[44px] px-3 py-1.5 rounded-lg border border-[var(--workspace-sage)] bg-[var(--workspace-surface)] text-[11px] font-semibold hover:bg-[var(--workspace-subtle)] disabled:opacity-50"
              >
                Open {setup.sampleSpeciesNames[0]} herd
              </button>
            )}
            {onLoadSampleData && missingSampleSpecies.length > 0 && (
              <button
                ref={loadChooserButtonRef}
                type="button"
                disabled={busy}
                aria-expanded={loadChooserOpen}
                aria-controls={loadChooserOpen ? 'sample-data-load-chooser' : undefined}
                onClick={() => setLoadChooserOpen((open) => !open)}
                className="min-h-[44px] px-3 py-1.5 rounded-lg border border-[var(--workspace-sage)] bg-[var(--workspace-surface)] text-[11px] font-semibold hover:bg-[var(--workspace-subtle)] disabled:opacity-50"
              >
                {busy && busyNote ? 'Loading…' : 'Explore more'}
              </button>
            )}
            {canRemove && (
              <button
                ref={menuButtonRef}
                type="button"
                disabled={busy}
                aria-haspopup="menu"
                aria-expanded={menuOpen}
                aria-controls="sample-data-removal-menu"
                onClick={() => {
                  menuOpenFocusRef.current = 'first';
                  setMenuOpen((open) => !open);
                }}
                onKeyDown={(event) => {
                  if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
                    event.preventDefault();
                    menuOpenFocusRef.current = event.key === 'ArrowUp' ? 'last' : 'first';
                    setMenuOpen(true);
                  }
                }}
                className="min-h-[44px] px-3 py-1.5 rounded-lg bg-[var(--workspace-terracotta-button)] text-white text-[11px] font-semibold hover:opacity-95 disabled:opacity-50 inline-flex items-center gap-1.5"
              >
                <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                Remove sample data — choose a species or all
                <ChevronDown
                  className={`w-3.5 h-3.5 transition-transform ${menuOpen ? 'rotate-180' : ''}`}
                  aria-hidden="true"
                />
              </button>
            )}
          </div>
        </div>

        {loadChooserOpen && !busy && loadSpeciesChooser(missingSampleSpecies)}

        {busyNote && (
          <p role="status" aria-live="polite" className="text-[11px] text-[var(--workspace-muted)]">
            {busyNote}
          </p>
        )}

        {removalMenuAndConfirm}
      </section>
    );
  }

  if (slim) return null; // slim bar only exists while sample data does; no load door on home top
  if (setup.realRecordCount > 0 || setup.sampleAnimalCount > 0) return null;
  if (!onLoadSampleData || snapshot.speciesProfiles.length === 0) return null;

  return (
    <section
      aria-label="Sample data"
      className="bg-[var(--workspace-surface)] border border-dashed border-[var(--workspace-border)] rounded-2xl px-4 py-3 flex flex-wrap items-center justify-between gap-2"
    >
      <div className="flex items-start gap-2 min-w-0">
        <Database className="w-4 h-4 text-[var(--workspace-muted)] mt-0.5 shrink-0" aria-hidden="true" />
        <p className="text-xs text-[var(--workspace-muted)]">
          Trying things out? Load a sample herd to explore the screens — it is labeled and removable
          at any time.
        </p>
      </div>
      <button
        ref={loadChooserButtonRef}
        type="button"
        disabled={busy}
        aria-expanded={loadChooserOpen}
        aria-controls={loadChooserOpen ? 'sample-data-load-chooser' : undefined}
        onClick={() => setLoadChooserOpen((open) => !open)}
        className="min-h-[44px] px-3 py-1.5 rounded-lg border border-[var(--workspace-border)] text-[11px] font-semibold hover:bg-[var(--workspace-subtle)] disabled:opacity-50"
      >
        {busy && busyNote ? 'Loading…' : 'Load a sample herd'}
      </button>
      {loadChooserOpen && !busy && loadSpeciesChooser(snapshot.speciesProfiles.map((sp) => sp.name))}
      {busyNote && (
        <p
          role="status"
          aria-live="polite"
          className="w-full text-[11px] text-[var(--workspace-muted)]"
        >
          {busyNote}
        </p>
      )}
    </section>
  );
}

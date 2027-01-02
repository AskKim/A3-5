/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The Shows & Events screen: every show this species is entered in, with its
 * placements, awards, judge notes, E-Leg certificates, entry form and remark cards.
 * PART 2 — FOR AI / DEVELOPERS: Host for `src/components/ShowsScreen.tsx`. State lives in
 * `./shows/useShowsScreen`; the packing section in `./shows/ShowDayPackingSection`; the editor
 * modal, print preview and lightbox in `./shows/ShowsScreenModals`.
 */
import { ArrowLeft } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { mergeEnteredAnimalIdsWithResults } from '@askkim/pedigree-shows/showResults';
import { buildMileageDraftFromShow } from '../domain/favoriteTrips';
import { summarizeGcLegProgress } from '../domain/gcLegProgress';
import { buildShowTableCard } from '../domain/showTableCard';
import { formatShowHoldDate, saveShowHold } from '../domain/showHoldStatus';
import { SpeciesShowsHeader } from './speciesDashboard/SpeciesShowsHeader';
import { SpeciesShowsList } from './speciesDashboard/SpeciesShowsList';
import { ShowsTransferCard } from './shows/ShowsTransferCard';
import { ShowDayPackingSection } from './shows/ShowDayPackingSection';
import { ShowsScreenEditorModal } from './shows/ShowsScreenEditorModal';
import { ShowsScreenModals } from './shows/ShowsScreenModals';
import { useShowsScreen } from './shows/useShowsScreen';
import type { SpeciesDashboardStore } from './speciesDashboardStoreProps';
import type {
  Animal,
  CareLog,
  ShowAnimalResult,
  ShowEvent,
  SpeciesProfile,
  WorkspaceSettings,
} from '../domain/models';

function showHoldAnimalLabel(animal: Animal): string {
  const name = (animal.name || '').trim();
  const tattoo = (animal.tattoo || '').trim();
  if (name && tattoo) return `${name} (${tattoo})`;
  return name || tattoo || animal.id;
}

function emptyShowResult(animalId: string): ShowAnimalResult {
  return {
    animalId,
    classPlacement: '',
    awards: [],
    judgeName: '',
    judgeNotes: '',
    legsEarned: 0,
    pointsEarned: undefined,
    legCertificateNumber: '',
    eLegAttachments: [],
  };
}

export interface ShowsScreenProps {
  shows: ShowEvent[];
  animals: Animal[];
  careLogs: CareLog[];
  speciesProfile: SpeciesProfile;
  settings: WorkspaceSettings;
  herdById: Map<string, Animal>;
  today: string;
  onBackToHub: () => void;
  onOpenAnimal: (animalId: string) => void;
  onOpenELegs?: () => void;
  onSaveShow: SpeciesDashboardStore['saveShow'];
  onDeleteShow: SpeciesDashboardStore['deleteShow'];
  onUpdateSettings?: SpeciesDashboardStore['updateSettings'];
}

export function ShowsScreen({
  shows,
  animals,
  careLogs,
  speciesProfile,
  settings,
  herdById,
  today,
  onBackToHub,
  onOpenAnimal,
  onOpenELegs,
  onSaveShow,
  onDeleteShow,
  onUpdateSettings,
}: ShowsScreenProps) {
  const state = useShowsScreen(
    shows,
    animals,
    careLogs,
    speciesProfile,
    settings,
    herdById,
    today,
    onBackToHub,
    onOpenAnimal,
    onSaveShow,
    onDeleteShow,
    onUpdateSettings
  );

  const [selectedShowId, setSelectedShowId] = useState<string>(shows[0]?.id ?? '');
  const gcLegSummary = summarizeGcLegProgress(animals, shows, careLogs, today);
  const [mileageShortcutStatus, setMileageShortcutStatus] = useState<string>('');
  const [showTableMode, setShowTableMode] = useState(false);
  const [showTableShowId, setShowTableShowId] = useState<string>(shows[0]?.id ?? '');
  const [showTableStatus, setShowTableStatus] = useState<string>('');
  const showTableToggleRef = useRef<HTMLButtonElement>(null);
  const [holdAnimalId, setHoldAnimalId] = useState<string>('');
  const [holdShowName, setHoldShowName] = useState<string>('');
  const [holdShowDateIso, setHoldShowDateIso] = useState<string>('');
  const [holdStatus, setHoldStatus] = useState<string>('');

  const handleSaveShowHold = () => {
    const result = saveShowHold({
      animalId: holdAnimalId,
      showName: holdShowName,
      showDateIso: holdShowDateIso,
    });
    if (result.ok) {
      const animal = herdById.get(result.hold.animalId);
      const animalLabel = animal?.name || animal?.tattoo || result.hold.animalId;
      setHoldStatus(
        `Show hold set for ${animalLabel}: ${result.hold.showName} on ${formatShowHoldDate(result.hold.showDateIso)}. The Pairing Logger will show a gentle warning.`
      );
      return;
    }
    if (result.reason === 'blank-animal-id') {
      setHoldStatus('Choose an animal for the show hold.');
    } else if (result.reason === 'blank-show-name') {
      setHoldStatus('Type a show name for the show hold.');
    } else if (result.reason === 'blank-show-date') {
      setHoldStatus('Choose a show date for the show hold.');
    } else if (result.reason === 'bad-show-date') {
      setHoldStatus('Type a real show date, like 2026-04-12.');
    } else {
      setHoldStatus('Could not save the show hold on this device.');
    }
  };

  useEffect(() => {
    if (!showTableMode) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        setShowTableMode(false);
        setShowTableStatus('Show-Table Mode closed.');
        showTableToggleRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [showTableMode]);

  const showTableShow = shows.find((s) => s.id === showTableShowId) ?? shows[0] ?? null;
  const showTableEnteredIds = showTableShow
    ? mergeEnteredAnimalIdsWithResults(showTableShow.enteredAnimalIds ?? [], showTableShow.results ?? [])
    : [];

  const handleShowTableSave = async (
    show: ShowEvent,
    animalId: string,
    updater: (prev: ShowAnimalResult) => ShowAnimalResult,
    message: string
  ) => {
    const existing = (show.results ?? []).find((r) => r.animalId === animalId);
    const nextResult = updater(existing ?? emptyShowResult(animalId));
    const otherResults = (show.results ?? []).filter((r) => r.animalId !== animalId);
    setShowTableStatus(message);
    try {
      await onSaveShow({ ...show, results: [...otherResults, nextResult] });
    } catch (error) {
      // Surface the failure in the live status line instead of throwing out of the tap handler.
      console.warn('Show-Table save failed', error);
      setShowTableStatus('Could not save that change. Try again.');
    }
  };

  const handleLogMileageForShow = () => {
    const show = shows.find((s) => s.id === selectedShowId);
    if (!show) {
      setMileageShortcutStatus('Choose a show to log mileage for.');
      return;
    }
    const draft = buildMileageDraftFromShow(show, { origin: '' });
    setMileageShortcutStatus(
      `Mileage draft ready for ${show.name}: ${draft.destination} on ${draft.dateIso}. Open Mileage & Tax to save.`
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h1 id="page-title" className="font-display text-lg font-semibold">
            Shows &amp; Events
          </h1>
          <p className="text-base text-[var(--workspace-muted)]">
            Show strings, entries, placements, awards and E-Legs for {speciesProfile.name}
          </p>
        </div>
        <button
          type="button"
          onClick={onBackToHub}
          className="min-h-[44px] px-3 py-1.5 rounded-lg border border-[var(--workspace-border)] text-base font-medium hover:bg-[var(--workspace-subtle)] inline-flex items-center gap-1.5 whitespace-nowrap"
        >
          <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
          Back to {speciesProfile.name} Hub
        </button>
      </div>

      <ShowsTransferCard
        shows={shows}
        animals={animals}
        speciesName={speciesProfile.name}
        workspaceName={settings.workspaceName}
        today={today}
        onSaveShow={onSaveShow}
      />

      <section
        className="bg-[var(--workspace-surface)] border border-[var(--workspace-border)] rounded-2xl p-5 space-y-3"
        role="status"
        aria-live="polite"
      >
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <h2 className="font-display text-base font-semibold">Entry preflight check</h2>
          <span className="text-base text-[var(--workspace-muted)]">
            {state.showEntryPreflightBlockerCount === 0
              ? 'No blockers'
              : `${state.showEntryPreflightBlockerCount} blocker${state.showEntryPreflightBlockerCount === 1 ? '' : 's'}`}
          </span>
        </div>
        {state.showEntryPreflightBlockerCount === 0 ? (
          <p className="text-base text-[var(--workspace-muted)]">
            Every entered animal passes the ear #, variety, sex, recent weight and withdrawal checks.
          </p>
        ) : (
          <ul className="space-y-1.5">
            {state.showEntryPreflightByShow.map(({ show, result }) =>
              result.blockers.length === 0
                ? null
                : result.blockers.map((blocker, idx) => (
                    <li
                      key={`${show.id}-${blocker.animalId}-${blocker.reason}-${idx}`}
                      className="text-base text-[var(--workspace-danger)]"
                    >
                      <span className="font-semibold">{show.name}:</span> {blocker.message}
                    </li>
                  ))
            )}
          </ul>
        )}
      </section>

      <section className="bg-[var(--workspace-surface)] border border-[var(--workspace-border)] rounded-2xl p-5 space-y-3">
        <div className="space-y-1">
          <h2 className="font-display text-base font-semibold">Show hold</h2>
          <p className="text-base text-[var(--workspace-muted)]">
            Flag an animal entered in a show. The Pairing Logger shows a gentle warning until the
            show date has passed.
          </p>
        </div>
        <div className="flex flex-wrap items-end gap-2">
          <div className="flex flex-col gap-1 min-w-0">
            <label htmlFor="shows-hold-animal" className="text-xs font-medium text-[var(--workspace-muted)]">
              Animal
            </label>
            <select
              id="shows-hold-animal"
              value={holdAnimalId}
              onChange={(e) => setHoldAnimalId(e.target.value)}
              className="min-h-11 px-2.5 py-1 rounded-lg bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-sm min-w-0 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--workspace-sage)]"
            >
              <option value="">Select an animal</option>
              {animals.map((animal) => (
                <option key={animal.id} value={animal.id}>
                  {showHoldAnimalLabel(animal)}
                </option>
              ))}
            </select>
          </div>
          <div className="flex flex-col gap-1 min-w-0">
            <label htmlFor="shows-hold-name" className="text-xs font-medium text-[var(--workspace-muted)]">
              Show name
            </label>
            <input
              id="shows-hold-name"
              type="text"
              value={holdShowName}
              onChange={(e) => setHoldShowName(e.target.value)}
              placeholder="e.g. Spring Classic"
              className="min-h-11 px-2.5 py-1 rounded-lg bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-sm min-w-0 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--workspace-sage)]"
            />
          </div>
          <div className="flex flex-col gap-1 min-w-0">
            <label htmlFor="shows-hold-date" className="text-xs font-medium text-[var(--workspace-muted)]">
              Show date
            </label>
            <input
              id="shows-hold-date"
              type="date"
              value={holdShowDateIso}
              onChange={(e) => setHoldShowDateIso(e.target.value)}
              className="min-h-11 px-2.5 py-1 rounded-lg bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-sm font-mono min-w-0 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--workspace-sage)]"
            />
          </div>
          <button
            type="button"
            onClick={handleSaveShowHold}
            className="min-h-11 px-4 py-1.5 rounded-xl bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] text-sm font-semibold hover:opacity-95 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--workspace-sage)]"
          >
            Set Show Hold
          </button>
        </div>
        <p role="status" aria-live="polite" className="text-sm text-[var(--workspace-muted)] break-words">
          {holdStatus || 'Pick an animal, a show name and a show date to set a hold.'}
        </p>
      </section>

      <section className="shw bg-[var(--workspace-surface)] border border-[var(--workspace-border)] rounded-2xl p-5 space-y-4">
        <SpeciesShowsHeader
          speciesName={speciesProfile.name}
          index={0}
          showEditorOpen={state.showEditorOpen}
          onAddShow={state.openNewShowEditor}
          reorderControls={null}
          addButtonRef={state.addShowButtonRef}
        />

        <SpeciesShowsList
          shows={shows}
          onEditShow={state.openEditShowEditor}
          onOpenShowDocumentPreview={state.openShowDocumentPreview}
          onDeleteShow={state.handleDeleteShow}
          herdById={herdById}
          careLogs={careLogs}
          onOpenELegLightbox={state.setELegLightbox}
          onOpenAnimal={onOpenAnimal}
        />
      </section>

      <section className="bg-[var(--workspace-surface)] border border-[var(--workspace-border)] rounded-2xl p-5 space-y-3">
        <h2 className="font-display text-base font-semibold">Log mileage for this show</h2>
        <div className="flex flex-wrap items-end gap-2">
          <div className="flex flex-col gap-1 min-w-0">
            <label htmlFor="shows-log-mileage-select" className="text-xs font-medium text-[var(--workspace-muted)]">
              Show
            </label>
            <select
              id="shows-log-mileage-select"
              value={selectedShowId}
              onChange={(e) => setSelectedShowId(e.target.value)}
              className="min-h-11 px-2.5 py-1 rounded-lg bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-sm min-w-0"
            >
              <option value="">Select a show</option>
              {shows.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>
          <button
            type="button"
            onClick={handleLogMileageForShow}
            className="min-h-11 px-4 py-1.5 rounded-xl bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] text-sm font-semibold hover:opacity-95"
          >
            Log Mileage for This Show
          </button>
        </div>
        <p role="status" aria-live="polite" className="text-sm text-[var(--workspace-muted)]">
          {mileageShortcutStatus || 'Choose a show to build a mileage draft.'}
        </p>
      </section>

      <section
        className="bg-[var(--workspace-surface)] border border-[var(--workspace-border)] rounded-2xl p-5 space-y-3"
        role="status"
        aria-live="polite"
      >
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <h2 className="font-display text-base font-semibold">GC &amp; Leg Tracker</h2>
          {onOpenELegs ? (
            <button
              type="button"
              onClick={onOpenELegs}
              className="min-h-11 px-3 py-1.5 rounded-lg border border-[var(--workspace-border)] text-sm font-medium hover:bg-[var(--workspace-subtle)]"
            >
              Open E-Legs
            </button>
          ) : null}
        </div>
        <p className="text-sm text-[var(--workspace-muted)]">
          {gcLegSummary.totalAnimals} animal{gcLegSummary.totalAnimals === 1 ? '' : 's'} ·{' '}
          {gcLegSummary.atOneThird} at 1/3 · {gcLegSummary.atTwoThirds} at 2/3 ·{' '}
          {gcLegSummary.atThreeThirds} at 3/3 · {gcLegSummary.gcCount} Grand Champion
          {gcLegSummary.gcCount === 1 ? '' : 's'}
        </p>
        <div className="flex flex-wrap gap-3 text-xs text-[var(--workspace-muted)]">
          <span>Senior-eligible: {gcLegSummary.seniorEligibleCount}</span>
          <span>Weight on file: {gcLegSummary.weightEligibleCount}</span>
          <span>YTD shows: {gcLegSummary.ytdShowCount}</span>
        </div>
        <p className="text-sm text-[var(--workspace-muted)]">
          The app counts only what is on record in the herd. Check the club&apos;s current ARBA rules for GC, 6/8 and leg eligibility.
        </p>
      </section>

      <section className="bg-[var(--workspace-surface)] border border-[var(--workspace-border)] rounded-2xl p-5 space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div className="space-y-2 min-w-0">
            <h2 className="font-display text-base font-semibold">Show-Table Mode</h2>
            <p className="text-base text-[var(--workspace-muted)]">
              Big-text cards for every entered animal. One tap records a placement, BOB or leg.
            </p>
            <div className="flex flex-col gap-1 min-w-0">
              <label htmlFor="show-table-show-select" className="text-sm font-medium text-[var(--workspace-muted)]">
                Show
              </label>
              <select
                id="show-table-show-select"
                value={showTableShow?.id ?? ''}
                onChange={(e) => setShowTableShowId(e.target.value)}
                className="min-h-11 px-3 py-1 rounded-lg bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-base min-w-0"
              >
                <option value="">Select a show</option>
                {shows.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <button
            ref={showTableToggleRef}
            type="button"
            aria-pressed={showTableMode}
            onClick={() => setShowTableMode((on) => !on)}
            className="min-h-11 px-4 py-2 rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] text-base font-semibold hover:bg-[var(--workspace-subtle)]"
          >
            {showTableMode ? '✓ Show-Table Mode on' : 'Show-Table Mode'}
          </button>
        </div>
        <p role="status" aria-live="polite" className="text-base text-[var(--workspace-muted)]">
          {showTableStatus || (showTableMode ? 'Show-Table Mode is on.' : 'Show-Table Mode is off.')}
        </p>
        {showTableMode && (
          <div className="space-y-4">
            {!showTableShow && (
              <p className="text-base text-[var(--workspace-muted)]">Choose a show to see its entered animals.</p>
            )}
            {showTableShow && showTableEnteredIds.length === 0 && (
              <p className="text-base text-[var(--workspace-muted)]">
                No animals are entered in {showTableShow.name} yet. Press Results to add them.
              </p>
            )}
            {showTableShow && showTableEnteredIds.length > 0 && (
              <div className="space-y-5">
                {showTableEnteredIds.map((animalId) => {
                  const animal = herdById.get(animalId);
                  const res = (showTableShow.results ?? []).find((r) => r.animalId === animalId);
                  const card = buildShowTableCard({
                    animal: animal
                      ? {
                          earNumber: animal.tattoo,
                          variety: animal.variety,
                          sex: animal.sex,
                          weightGrams: animal.weightGrams,
                          birthDateIso: animal.birthDateIso,
                        }
                      : null,
                    result: res
                      ? {
                          classPlacement: res.classPlacement,
                          awards: res.awards,
                          legsEarned: res.legsEarned,
                        }
                      : null,
                    showDateIso: showTableShow.eventDateIso,
                  });
                  const placement = (res?.classPlacement ?? '').trim();
                  const isFirst = /^1st\b/i.test(placement);
                  const isSecond = /^2nd\b/i.test(placement);
                  const hasBob = (res?.awards ?? []).includes('BOB');
                  const hasLeg = (res?.legsEarned ?? 0) > 0;
                  const animalLabel = animal?.name || card.earNumber || 'Animal';
                  return (
                    <article
                      key={animalId}
                      className="rounded-2xl border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] p-4 sm:p-5 space-y-4"
                    >
                      <h3 className="font-display text-2xl font-semibold break-words">
                        {animalLabel}
                      </h3>
                      <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2 text-xl">
                        <div>
                          <dt className="text-base text-[var(--workspace-muted)]">Ear #</dt>
                          <dd className="text-3xl font-semibold break-words">{card.earNumber || 'Not recorded'}</dd>
                        </div>
                        <div>
                          <dt className="text-base text-[var(--workspace-muted)]">Class</dt>
                          <dd className="text-2xl break-words">{card.className || 'Not recorded'}</dd>
                        </div>
                        <div>
                          <dt className="text-base text-[var(--workspace-muted)]">Variety</dt>
                          <dd className="text-2xl break-words">{card.variety || 'Not recorded'}</dd>
                        </div>
                        <div>
                          <dt className="text-base text-[var(--workspace-muted)]">Sex</dt>
                          <dd className="text-2xl break-words">{card.sex || 'Not recorded'}</dd>
                        </div>
                        <div>
                          <dt className="text-base text-[var(--workspace-muted)]">Weight</dt>
                          <dd className="text-2xl break-words">{card.weightText || 'Not recorded'}</dd>
                        </div>
                        <div>
                          <dt className="text-base text-[var(--workspace-muted)]">Placement</dt>
                          <dd className="text-2xl font-semibold break-words">
                            {card.placementSymbol} {card.placementLabel}
                          </dd>
                        </div>
                      </dl>
                      <p className="text-xl font-semibold break-words">
                        Awards: {(res?.awards ?? []).join(', ') || 'None'} · Leg:{' '}
                        {hasLeg ? '✔ Leg earned' : '○ No leg yet'}
                      </p>
                      <div className="grid grid-cols-2 gap-4">
                        <button
                          type="button"
                          aria-pressed={isFirst}
                          onClick={() =>
                            void handleShowTableSave(
                              showTableShow,
                              animalId,
                              (prev) => ({
                                ...prev,
                                classPlacement: isFirst ? '' : '1st',
                              }),
                              `${animalLabel}: ${isFirst ? '1st removed' : '1st place marked'} ✓`
                            )
                          }
                          className="min-h-11 px-4 py-3 rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-surface)] text-2xl font-semibold hover:bg-[var(--workspace-subtle)]"
                        >
                          {isFirst ? '✓ 1st' : '1st'}
                        </button>
                        <button
                          type="button"
                          aria-pressed={isSecond}
                          onClick={() =>
                            void handleShowTableSave(
                              showTableShow,
                              animalId,
                              (prev) => ({
                                ...prev,
                                classPlacement: isSecond ? '' : '2nd',
                              }),
                              `${animalLabel}: ${isSecond ? '2nd removed' : '2nd place marked'} ✓`
                            )
                          }
                          className="min-h-11 px-4 py-3 rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-surface)] text-2xl font-semibold hover:bg-[var(--workspace-subtle)]"
                        >
                          {isSecond ? '✓ 2nd' : '2nd'}
                        </button>
                        <button
                          type="button"
                          aria-pressed={hasBob}
                          onClick={() =>
                            void handleShowTableSave(
                              showTableShow,
                              animalId,
                              (prev) => ({
                                ...prev,
                                awards: hasBob
                                  ? prev.awards.filter((code) => code !== 'BOB')
                                  : [...prev.awards, 'BOB'],
                              }),
                              `${animalLabel}: ${hasBob ? 'BOB removed' : 'BOB marked'} ✓`
                            )
                          }
                          className="min-h-11 px-4 py-3 rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-surface)] text-2xl font-semibold hover:bg-[var(--workspace-subtle)]"
                        >
                          {hasBob ? '✓ BOB' : 'BOB'}
                        </button>
                        <button
                          type="button"
                          aria-pressed={hasLeg}
                          onClick={() =>
                            void handleShowTableSave(
                              showTableShow,
                              animalId,
                              (prev) => ({
                                ...prev,
                                legsEarned: hasLeg ? 0 : Math.max(1, prev.legsEarned || 0),
                              }),
                              `${animalLabel}: ${hasLeg ? 'leg removed' : 'leg marked'} ✓`
                            )
                          }
                          className="min-h-11 px-4 py-3 rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-surface)] text-2xl font-semibold hover:bg-[var(--workspace-subtle)]"
                        >
                          {hasLeg ? '✓ Leg' : 'Leg'}
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </section>

      <ShowDayPackingSection
        shows={shows}
        animals={animals}
        careLogs={careLogs}
        packingShowId={state.packingShowId}
        checkedPacking={state.checkedPacking}
        onPackingShowChange={state.setPackingShowId}
        onCheckedPackingChange={state.setCheckedPacking}
      />

      <ShowsScreenEditorModal state={state} />
      <ShowsScreenModals state={state} />
    </div>
  );
}

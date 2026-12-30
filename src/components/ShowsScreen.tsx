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
import { useState } from 'react';
import { buildMileageDraftFromShow } from '../domain/favoriteTrips';
import { summarizeGcLegProgress } from '../domain/gcLegProgress';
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
  ShowEvent,
  SpeciesProfile,
  WorkspaceSettings,
} from '../domain/models';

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
    onDeleteShow
  );

  const [selectedShowId, setSelectedShowId] = useState<string>(shows[0]?.id ?? '');
  const gcLegSummary = summarizeGcLegProgress(animals, shows, careLogs, today);
  const [mileageShortcutStatus, setMileageShortcutStatus] = useState<string>('');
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

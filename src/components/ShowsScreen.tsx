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

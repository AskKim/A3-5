/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The E-Legs screen — every animal's legs toward a Grand Championship, the judges, certificate numbers, certificate photos and a button to log a leg.
 * PART 2 — FOR AI / DEVELOPERS: Host for `src/components/ELegsScreen.tsx`, mounted by `src/components/routes/e-legs.tsx`; state is in `./eLegs/useELegsScreen`, rows in `./eLegs/eLegsRows`, ledger and vault UI in `./eLegs/ELegsLedgerAndVault`.
 */
import { Award } from 'lucide-react';
import { HubPageHeader } from './HubPageHeader';
import type { Animal, CareLog, ShowEvent, SpeciesProfile, WorkspaceSettings } from '../domain/models';
import { useELegsScreen } from './eLegs/useELegsScreen';
import { summarizeGcLegProgress } from '../domain/gcLegProgress';
import { ELegsLedgerAndVault } from './eLegs/ELegsLedgerAndVault';

export interface ELegsScreenProps {
  animals: Animal[];
  shows: ShowEvent[];
  careLogs: CareLog[];
  speciesProfile: SpeciesProfile;
  settings: WorkspaceSettings;
  today: string;
  onBackToHub: () => void;
  onOpenAnimal: (animalId: string) => void;
  onGoToHerd?: () => void;
  onOpenHerd?: () => void;
  onAddRabbit?: () => void;
  onAddAnimal?: () => void;
  /** Saves one show with its results: the only way a certificate photo is stored. */
  onSaveShow: (
    draft: Omit<ShowEvent, 'id' | 'createdAt' | 'updatedAt'> & { id?: string }
  ) => Promise<boolean>;
  /** Logs one care entry; `showLegEarned` is what adds a leg. */
  onLogCareEntry: (
    draft: Omit<CareLog, 'id' | 'createdAt' | 'updatedAt'>
  ) => Promise<boolean>;
}

export function ELegsScreen({
  animals,
  shows,
  careLogs,
  speciesProfile,
  settings,
  today,
  onBackToHub,
  onOpenAnimal,
  onGoToHerd,
  onOpenHerd,
  onAddRabbit,
  onAddAnimal,
  onSaveShow,
  onLogCareEntry,
}: ELegsScreenProps) {
  const openHerd = onGoToHerd ?? onOpenHerd;
  const addRabbit = onAddRabbit ?? onAddAnimal;
  const state = useELegsScreen(animals, shows, careLogs, speciesProfile, settings, today, openHerd, addRabbit, onOpenAnimal, onSaveShow, onLogCareEntry);
  const { rows, gcCount, certificateCount } = state;
  const gcLegSummary = summarizeGcLegProgress(animals, shows, careLogs, today);

  return (
    <div className="space-y-5">
      <HubPageHeader
        icon={Award}
        title={`E-Legs — ${speciesProfile.name}`}
        description={
          <>
            {rows.length} animal{rows.length === 1 ? '' : 's'} · {gcCount} at {rows[0]?.legsTarget ?? 3}{' '}
            legs or more · {certificateCount} certificate
            {certificateCount === 1 ? '' : 's'} in the vault. Legs are the highest of the imported
            count, show legs and logged legs.
          </>
        }
        onBack={onBackToHub}
        backLabel="Back to Home"
      />
      <section
        className="bg-[var(--workspace-surface)] border border-[var(--workspace-border)] rounded-2xl p-4 space-y-2"
        role="status"
        aria-live="polite"
      >
        <h2 className="font-display text-base font-semibold">GC &amp; Leg Tracker</h2>
        <p className="text-sm text-[var(--workspace-muted)]">
          {gcLegSummary.totalAnimals} animal{gcLegSummary.totalAnimals === 1 ? '' : 's'} ·{' '}
          {gcLegSummary.atOneThird} at 1/3 · {gcLegSummary.atTwoThirds} at 2/3 ·{' '}
          {gcLegSummary.atThreeThirds} at 3/3 · YTD shows: {gcLegSummary.ytdShowCount}
        </p>
        <p className="text-sm text-[var(--workspace-muted)]">
          The app counts only what is on record in the herd. Check the club&apos;s current ARBA rules for GC, 6/8 and leg eligibility.
        </p>
      </section>
      <ELegsLedgerAndVault state={state} />
    </div>
  );
}

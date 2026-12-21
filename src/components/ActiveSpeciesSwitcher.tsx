/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The "Species:" bar that sits above a species workspace, with the quick
 * switch back to All Species. It stays out of the way on screens that are not about one species —
 * Home, Settings, the Import/Export hub, Developer, and the whole Admin room.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * The contextual species switcher (`ActiveSpeciesSwitcher`), lifted out of the boot-locked
 * `src/App.tsx`.
 *
 * It decides for itself whether it belongs on the current route, which is the whole point of the
 * extraction: Admin-owned screens (`admin`, `prompts`, `suggestions`, `modules`, `workflows`) are
 * suppressed by ownership through `isAdminOwnedRoute`, so a new Admin sub-page needs no new shell
 * edit and no new boot-hash re-pin. The shell keeps passing the data; this component owns the
 * visibility rule.
 */

import { isAdminOwnedRoute } from '@app/moduleHiderIds';
import type { WorkspaceRoute } from '../hooks/workspaceStore/storeFacades';

/** Routes that show no single species, on top of everything Admin owns. The memo pad owns its own
 * scope dropdown (a species pad or All species), so the shell species bar stays off that route. */
const SPECIES_FREE_ROUTES: ReadonlySet<WorkspaceRoute> = new Set<WorkspaceRoute>([
  'home',
  'settings',
  'importExport',
  'development',
  'memo',
]);

interface SpeciesProfileLabels {
  readonly maleLabel: string;
  readonly femaleLabel: string;
  readonly offspringLabel: string;
  readonly gestationDays: number;
}

interface ActiveSpeciesSwitcherProps {
  readonly route: WorkspaceRoute;
  readonly activeSpeciesName: string;
  readonly speciesProfiles: readonly { readonly id: string; readonly name: string }[];
  readonly profile: SpeciesProfileLabels;
  readonly onSelectSpecies: (speciesName: string) => void;
  readonly onSwitchSpeciesHome: () => void;
}

/** The select's last entry: it opens the species hub instead of choosing a species in place. */
const ALL_SPECIES_OPTION = '__all-species__';

/** True when the bar belongs on this route: a species workspace that Admin does not own. */
export function showsSpeciesSwitcher(route: WorkspaceRoute): boolean {
  if (SPECIES_FREE_ROUTES.has(route)) return false;
  return !isAdminOwnedRoute(route);
}

export function ActiveSpeciesSwitcher({
  route,
  activeSpeciesName,
  speciesProfiles,
  profile,
  onSelectSpecies,
  onSwitchSpeciesHome,
}: ActiveSpeciesSwitcherProps) {
  if (!showsSpeciesSwitcher(route)) return null;

  return (
    <div
      className={`bg-[var(--workspace-surface)] border border-[var(--workspace-border)] rounded-2xl px-4 py-0 sm:py-2.5 flex items-center justify-between gap-3 ass${
        route === 'herd' ? ' max-sm:-mt-[18px] max-sm:py-0.5' : ''
      }`}
    >
      <div className="flex flex-nowrap items-center gap-3 min-w-0">
        <label htmlFor="active-species-switcher" className="text-xs text-[var(--workspace-muted)]">
          Species:
        </label>
        <select
          id="active-species-switcher"
          value={activeSpeciesName}
          onChange={(e) => {
            // One switcher: the hub is the last choice in this list, not a second control beside it.
            // A phone hides the header "All Species" link, so this option is its way out.
            if (e.target.value === ALL_SPECIES_OPTION) {
              onSwitchSpeciesHome();
              return;
            }
            onSelectSpecies(e.target.value);
          }}
          className="min-h-[38px] min-w-0 px-3 py-1.5 rounded-lg bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-xs font-semibold"
        >
          {speciesProfiles.map((sp) => (
            <option key={sp.id} value={sp.name}>
              {sp.name}
            </option>
          ))}
          <option value={ALL_SPECIES_OPTION}>All Species — choose another…</option>
        </select>

        <span className="text-xs text-[var(--workspace-muted)] hidden md:inline">
          {profile.maleLabel} / {profile.femaleLabel} / {profile.offspringLabel} ·{' '}
          {profile.gestationDays}d gestation
        </span>
      </div>

    </div>
  );
}

/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The herd list header: save-failure notice, hidden-from-active hint and carrier filter.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Renders the carrier filter and status hint from the herd screen view state.
 */
import { SaveFailureNotice } from '../../SaveFailureNotice';
import { ModuleOwned } from '../../ModuleOwned';
import { HerdCarrierFilter } from '../HerdCarrierFilter';

import type { HerdScreenViewState } from './useHerdScreenView';

export function HerdListHeader({ v }: { v: HerdScreenViewState }) {
const { hiddenFromActiveLabel, carrierSuggestions, filteredAnimals, settings, carrierFilterMode, setCarrierFilterMode, carrierTraitQuery, setCarrierTraitQuery } = v;
return (<>
<SaveFailureNotice scope="settings" />

{hiddenFromActiveLabel && (
<p className="max-sm:order-5 text-[11px] text-[var(--workspace-muted)] px-0.5" data-testid="herd-active-hint">
{hiddenFromActiveLabel}
</p>
)}

<ModuleOwned moduleId="genetics" label="Herd Carrier Filter">
<HerdCarrierFilter
{...{
    carrierFilterMode,
    setCarrierFilterMode,
    carrierTraitQuery,
    setCarrierTraitQuery,
    carrierSuggestions,
    filteredAnimals,
}}
/>
</ModuleOwned>
</>);
}

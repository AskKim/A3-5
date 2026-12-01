/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-386, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one entry: `loadImprovementsProse()` dynamic-imports the generated
 * `./index.ts` beside this file, so the ledger renders exactly what this module holds without
 * these strings riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_386: ImprovementProse = {
  summary:
    'Adds `speciesDashboardCageAndShow.render.test.tsx` (5 cases) to the real hub screen. On the cage side it switches the housing toggle to the list view (the board has no quick-assign select) and proves a full pen asks first: a 1-capacity pen with one occupant raises the confirm panel, Cancel assigns nothing, and the same pick reaches `onAssignAnimalToCage` only through Assign Anyway; a pen with room assigns straight through and the remove control unassigns with an empty label. On the show side a new show saves the trimmed name with its one ticked animal and no result rows, `submitShow` raises the withdrawal alert when a care log clears after the show date (Adjust Selection clears it, Save Show Anyway saves), and a stored show reopens pre-filled where an added BOS award reaches `onSaveShow` beside the stored BOB. The E-Leg certificate vault runs on an injected optimiser: one attachment is optimized with the workspace preset, keeps its caption and saves with the result; seven files at once stop at the six-certificate cap with the maximum reached, the input disabled and the refusal message; an optimizer throw attaches nothing, shows its message and clears the busy state; and an in-flight upload shows Compressing... with submit and the file input disabled until it resolves. The cage location editor joins the same mount: a new pen saves its trimmed label with the capacity clamped up from 0 to 1, the advanced panel\'s feedlot name, ration, stock, unit, low-stock threshold and maintenance label, and the 400-day interval clamped to 365; a refused save keeps the form and the typed label; an in-place edit clears the label to disable Save, then saves the new label, section and capacity against the stored id; and the row\'s remove control reaches `onDeleteCage` and closes the open editor. The settings row adds six cases: the pin toggle calls `onTogglePinSpecies` and the same button reads `Pinned as Startup Page` with `aria-pressed` once pinned; the sample-records panel carries its own count copy, Cancel clears it without a call and only Confirm reaches `onDeleteSpeciesTestingData`; the delete-all panel sends the `pre-remove-species` reason through the timestamped-backup button before confirming; removing an empty species is disabled while it is the only species and deletes the profile once another survives; the printable binder opens on the hydrated snapshot (`onHydrateSnapshotForExport` with the species) and closes; and the schedule editor and the bulk migration dialog both open and close.',
  userIntent:
    'Two of the screen\'s silent risks are decisions rather than layout: filling a pen past its capacity and entering a show while an animal is still inside a medication withdrawal window. Both are guarded by a confirm panel in the screen, and nothing tested that the panel appears, that cancel really cancels, or that the confirmed path carries the right arguments. The show editor also had no test that a stored show reopens with its results intact.',
  restorePlaybook: [
    'Switch the housing view to List before querying the assign select: the board view has no select, and a suite written against the board silently covers nothing.',
    'Build the herd fixture with `status: \'Active\'` and an explicit `cageLocation`: `isCageOccupyingAnimal` drops any other status, so a copied sample animal can leave the candidate list empty and the select unrendered.',
    'For the withdrawal conflict, give the care log a `withdrawalDays` that clears after the default show date instead of hand-writing an alert; the conflict is derived from the care log map the screen builds.',
    'Hand the vault a fake through `setImageOptimizerPort` (jsdom has no canvas) and query the file input by `input[type="file"]`: its accessible name is the label text, which becomes `Compressing...` while an upload is in flight.',
    'The settings section renders in both the ready card and the main hub, so a case that blanks animals, breedings and tasks still finds it; its record counts come from `activeData` (`testingRecordCount`, `totalRecordCount`) while the non-testing count is computed from the snapshot, so overriding props alone cannot make the non-testing path appear.',
    'On the ready card both the card and the settings row render Add Testing Data, so query the settings controls by their unique confirm labels instead.',
    'Submit the new-location form with `fireEvent.submit(form)`, not a Save Location click, when the case is about the handler clamps: jsdom applies the number inputs\' own min/max like a browser, so a 0 capacity or a 400-day interval never reaches the handler through a click.',
  ],
};

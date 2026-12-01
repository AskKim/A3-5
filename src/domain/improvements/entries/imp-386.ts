/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The species hub now proves the two places where the screen decides whether to
 * stop and ask. Putting one more animal into a pen that is already full shows the confirm panel and
 * assigns nothing until the breeder presses Assign Anyway; logging a show for an animal still inside a
 * medication withdrawal window says so on the show date and only saves after Save Show Anyway. The
 * unassign control, a plain in-capacity assign, the stored-show prefill and an award toggle are
 * covered by the same mount. The cage location editor is proven the same way: a new pen saves its
 * trimmed label with the capacity clamp and its optional feed and maintenance links, a refused save
 * keeps the form, an in-place edit saves the new label, section and capacity, and the row's remove
 * control deletes the location. The species settings row is checked too: the pin toggle names
 * itself pinned once it is, deleting sample records asks first and only the panel button deletes,
 * deleting every record offers the timestamped safety backup with its own reason, removing an
 * empty species is refused while it is the only species, and the printable binder, the schedule
 * editor and the bulk migration dialog all open and close. Clearing the non-testing records is
 * proven against a snapshot that holds real animals: the panel names the count, offers the
 * timestamped backup with its own reason and only Confirm deletes; the Expand control opens the
 * full-screen facility board, which closes again; and the hub's QR Cards control raises the batch
 * cage-card preview for every housed animal.
 * PART 2 — FOR AI / DEVELOPERS: IMP-386. Rendered suite for `SpeciesDashboardScreen.tsx`; registered
 * through `./index.ts`, which is generated — never move it into a `registry-part-0N.ts` file.
 */

import type { ImprovementEntry } from '../types';

export const IMP_386: ImprovementEntry = {
  id: 'IMP-386',
  claimToken: '905b3e34-2cd4-4146-9f38-3ac9ffafcec0',
  title: 'The Cage Prompt, the Show Vault, the Editors, the Settings Row and the Facility Board Are Checked',
  category: 'species-ux',
  release: 'post-alpha.3',
  source: 'session',
  decidedOn: '2026-12-01',
  status: 'active',
  files: [
    'src/components/__tests__/speciesDashboardCageAndShow.render.test.tsx',
    'scripts/chunk-budget.json',
  ],
  invariants: [
    {
      filePath: 'src/components/__tests__/speciesDashboardCageAndShow.render.test.tsx',
      requiredSubstrings: [
        'Assign Anyway',
        'Medication Withdrawal Overlaps Show Date',
        'Save Show Anyway',
        'Attach E-Leg Photo',
        'Maximum 6 e-leg certificates per animal per show reached.',
        'Compressing...',
        'Add Location',
        'Save Location',
        'Edit label for',
        'Remove location',
        'Pinned as Startup Page',
        'pre-remove-species',
        'Remove Empty ',
        'Close migration modal',
        'Clear Non-Testing Data (',
        'pre-remove-non-testing',
        'Close full-screen facility board',
        'QR Cage Cards — ',
      ],
      rationale:
        'These labels are the ask-first, vault, location-editor, settings and housing contracts: lose them and the suite passes while the screen over-fills a pen, saves an entry inside a withdrawal window, attaches certificates past the cap, stops saving a pen label and capacity, deletes a species dataset without its safety backup, offers to remove a species that cannot be removed, clears the real records without the non-testing backup, or stops opening the facility board and its batch cage cards.',
    },
    {
      filePath: 'scripts/chunk-budget.json',
      requiredSubstrings: ['"dataChunkKiB":'],
      rationale:
        'The data-chunk ceiling is derived from the registry source (IMP-384), so this entry keeps the shape token and lets `--write-budget` re-measure it instead of pinning a number that a later entry would stale.',
    },
  ],
  rejected:
    'Driving the cage path from the default board view: the quick-assign select and its confirm panel only exist in the list view, so the suite switches the housing toggle first instead of asserting on `FacilityPenBoard`. Submitting the new-location form through `fireEvent.submit` rather than a button click, because the capacity and maintenance-interval boxes are typed below/above their own min/max and the browser refuses that click before the handler runs.',
};

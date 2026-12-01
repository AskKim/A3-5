/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-162, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one frozen-part entry: `loadImprovementsProse()` dynamic-imports the
 * generated `./index.ts` beside this file, so the ledger renders the same words without them
 * riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_162: ImprovementProse = {
  summary: 'Adds `reportsJournalBench.render.test.tsx`: the catalog lists its reports and switches species, narrows to the Financial category (dropping the calendar reports), and opens a report into its preview; the journal shows its empty state, opens the entry editor and applies the star/category filters; the bench renders the five-cage walk queue, records a weight and commits the entry through `onCommitEntry`, and switches focus mode to BCS. Coverage rises to 61.99/52.01/48.10/63.54, so the global floors move to 60/51/47/62 and the component floors to 33/26/21/34.',
  userIntent: 'Three daily-use workspaces — the printable reports catalog, the personal barn journal and the fast sequential entry bench — still had zero executable statements, so their species switching, filter selects and cage-walk queue were only ever exercised by hand.',
  restorePlaybook: [
    'The reports category filter is a labelled `<select>`; the header line (`Rabbit Only · N reports · Unit: …`) is split across spans, so assert it against `document.body.textContent`.',
    'The bench disables both save buttons until a draft exists, so a commit test must type a weight into the `Weight Check (…)` field first.',
    'Journal rating is a select (`5★ Only`), but colour categories are toggle buttons; query them by their pressed state rather than by role alone.',
  ],
};

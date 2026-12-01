/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-236, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one frozen-part entry: `loadImprovementsProse()` dynamic-imports the
 * generated `./index.ts` beside this file, so the ledger renders the same words without them
 * riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_236: ImprovementProse = {
  summary: 'Adds healthReferencePanel.deep.render.test.tsx (18 renders) on a controllable app-layer vet-docs port, a typed platform bridge and stubbed object URLs, so no real folder or storage singleton runs. Covered: the species/all wiki scope with its press state; a guide opened through the bridge and the failed-launch alert with its dismiss; restricted-source management (blank-name error, add, remove with notices) and preferred-source management (blank error, domain-suffix add, remove); the offline banner under a false navigator.onLine; the unsupported-browser folder state with a disabled picker and its explanation; connecting a folder and listing nested PDFs; a rejected and a cancelled picker; re-authorizing a lapsed folder and a refused permission; refreshing with the 250-file cap, filtering PDFs to the empty state, and disconnecting; previewing a folder PDF, saving a copy and revoking the object URL; a missing file-handle error; picking valid, non-PDF and oversized files and previewing a cached pick; saving, clearing and re-saving the cross-browser location note; marking a backup, snoozing the banner and changing the cadence, plus the disabled state without a cadence; a failed status check; and the modal with its section filter and both close paths. HealthReferencePanel goes 30.2% to 92.1% statements (branches 78.0%, functions 89.2%, lines 94.3%); components rise to 58.33/50.64/48.38/60.02, so component floors move to 57/49/47/59. Totals 69.83/60.00/60.21/71.58 sit above the global floors. Not walked: the handler branch that blocks a restricted link, because the wiki list already filters restricted domains out before it can be clicked; preferred-source matching against a listed guide; the reminder recomputation after a snooze; and a scan failure during Refresh List.',
  userIntent: 'The health reference library is how a breeder reaches a trusted manual, opens a vet PDF that lives outside the app, and remembers that folder is not in the barn backup. Only the wiki list and the section split were mounted, so a wiki scope toggle that hid species guides, a folder that connected without listing its PDFs, a PDF preview that leaked its object URL, or a reminder cadence that never saved would all have shipped unnoticed.',
  restorePlaybook: [
    'Mock the app-layer port (`../../app/ports/vetDocsFolder`) with importOriginal spread so type re-exports stay intact, then override every function the panel calls with a hoisted state holder; that keeps the storage singleton and the real folder out of the test.',
    'The panel reads the port status once on mount and then subscribes; a re-render is not enough to pick up a changed status fixture, so unmount and mount again for a second permission state.',
    'Wrap the object-URL APIs with defineProperty in beforeEach; jsdom has no createObjectURL, and the preview cleanup assertion depends on a stable blob URL.',
    'Restricted sources matching a guide domain are removed from the visible wiki list before any click, so the blocked-link branch cannot be reached through the UI; do not fake it by bypassing the list filter.',
    'The Mark Backed Up Today button recomputes the reminder through the real domain evaluator and can hide the snooze banner, so click Snooze before marking backed up.',
    'Wait for the initial folder status copy before asserting anything that depends on status being non-null, such as the Clear button that only renders when a saved location note exists.',
  ],
};

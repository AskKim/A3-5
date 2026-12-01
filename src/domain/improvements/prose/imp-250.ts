/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-250, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one frozen-part entry: `loadImprovementsProse()` dynamic-imports the
 * generated `./index.ts` beside this file, so the ledger renders the same words without them
 * riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_250: ImprovementProse = {
  summary: 'One copy pass over the wording the rename left stiff: Bench eyebrow becomes Quick Updates and its title Bench · <species>; the Bench row filter is Row / Section, matching the dashboard field; feed targets read Whole Facility and the location example says Main Feed Bins; CRM and Economics buttons lose the Workspace qualifier; the chore toast and the journal card shorten to Chore saved and Top milestones; onboarding asks only for a Workspace Name; Settings keeps Workspace Identity for the section, calls the card Farm & Breeder Details, labels the species card Active Species (it was showing a species under a workspace label) and renames the Page Background colour; the app-wide species switcher reads Species; print preset "My Workspace Theme" becomes My Theme with its description trimmed; Daily Ops becomes Daily Operations; the feed-issue watch drops the ARBA prefix; import summary says Existing Animals Matched; the report value reads Not in This Workspace; the binder heading drops the picker reference. src/App.tsx changed, so BOOT_ENTRY_LOCK_CHECKSUMS was regenerated in the same commit.',
  userIntent: 'A browser walk of the renamed screens showed places where Workspace had landed on a physical thing or stacked three synonyms: the Bench called a pen row a "Workspace Row / Section", the feed form offered "General Facility", onboarding asked for a "Workspace, Rabbitry, or Farm Name", Settings labelled the active species "Active Workspace", and the Bench eyebrow read "Fast Sequential Entry", which is show-order language rather than speed.',
  restorePlaybook: [
    'When a label describes a pen, row, bin or building, it is Facility or plain Row / Section, never Workspace. Workspace is the records, not the place.',
    'Do not stack synonyms: one onboarding prompt, one Workspace Name field, no "Rabbitry, or Farm" tail.',
    'The Settings status ribbon shows the active species, so its label is Active Species even though the surrounding section is Workspace Identity.',
  ],
};

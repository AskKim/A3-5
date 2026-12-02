/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The herd screen's four big render regions now live in their own modules, and its markup is byte-identical.
 * PART 2 — FOR AI / DEVELOPERS: IMP-559, the `src/components/HerdScreen.tsx` markup slice of `handoff-component-decomposition`'s much-larger-than-1,000 cluster, allocated from `claims/IMP-559.json`.
 *
 * Five regions moved verbatim into `src/components/herd/`: the animal profile page
 * (`AnimalProfileView.tsx`), the carrier finder (`HerdCarrierFilter.tsx`), the bulk action bar
 * (`HerdBulkActionBar.tsx`), the herd list card (`HerdListCard.tsx`) and the overlay stack
 * (`HerdOverlays.tsx`: sample-data question, animal editor, archived herds, print preview, species
 * migration, wool harvests, E-Leg lightbox). Every region is wrapped in a fragment so the element
 * tree and the serialised `innerHTML` are unchanged; the screen keeps every hook, handler and piece
 * of state and passes them down as bindings. 3,036 → 1,376 lines.
 */
import type { ImprovementEntry } from '../types';

export const IMP_559: ImprovementEntry = {
  id: 'IMP-559',
  claimToken: '3603a40c-21d8-441d-8564-d72cd72eb492',
  title: 'The Herd Screen Is A Composition Shell',
  category: 'species-ux',
  release: 'post-alpha.3',
  source: 'session',
  decidedOn: '2026-12-02',
  status: 'active',
  files: [
    'src/components/HerdScreen.tsx',
    'src/components/herd/AnimalProfileView.tsx',
    'src/components/herd/HerdCarrierFilter.tsx',
    'src/components/herd/HerdBulkActionBar.tsx',
    'src/components/herd/HerdListCard.tsx',
    'src/components/herd/HerdOverlays.tsx',
    'src/components/__tests__/herdBulkActionBar.test.tsx',
    'src/components/__tests__/herdCarrierFilter.test.tsx',
    'src/components/__tests__/herdPanels.render.test.tsx',
    'src/domain/improvements/entries/imp-559.ts',
    'src/domain/improvements/prose/imp-559.ts',
    'src/domain/improvements/claims/IMP-559.json',
  ],
  invariants: [
    {
      filePath: 'src/components/herd/AnimalProfileView.tsx',
      requiredSubstrings: ['export function AnimalProfileView(', 'export interface AnimalProfileViewProps {'],
      forbiddenSubstrings: ["from '../HerdScreen'"],
    },
    {
      filePath: 'src/components/herd/HerdListCard.tsx',
      requiredSubstrings: ['export function HerdListCard(', 'export interface HerdListCardProps {'],
      forbiddenSubstrings: ["from '../HerdScreen'"],
    },
    {
      filePath: 'src/components/herd/HerdBulkActionBar.tsx',
      requiredSubstrings: ['export function HerdBulkActionBar(', 'Move to Archived'],
      forbiddenSubstrings: ["from '../HerdScreen'"],
    },
    {
      filePath: 'src/components/herd/HerdCarrierFilter.tsx',
      requiredSubstrings: ['export function HerdCarrierFilter(', 'Carrier disclosure filter mode'],
      forbiddenSubstrings: ["from '../HerdScreen'"],
    },
    {
      filePath: 'src/components/herd/HerdOverlays.tsx',
      requiredSubstrings: ['export function HerdOverlays(', 'export interface HerdOverlaysProps {'],
      forbiddenSubstrings: ["from '../HerdScreen'"],
    },
    {
      filePath: 'src/components/HerdScreen.tsx',
      requiredSubstrings: [
        "from './herd/AnimalProfileView'",
        "from './herd/HerdListCard'",
        "from './herd/HerdBulkActionBar'",
        "from './herd/HerdCarrierFilter'",
        "from './herd/HerdOverlays'",
      ],
      forbiddenSubstrings: ['aria-label="Carrier disclosure filter mode"'],
    },
  ],
};

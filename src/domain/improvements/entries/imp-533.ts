/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The species hub's block map is no longer 572 lines inline in the dashboard screen; it is one module over one typed deps interface, moved without changing a rendered block.
 * PART 2 — FOR AI / DEVELOPERS: IMP-533, allocated from `claims/IMP-533.json` (claimToken below).
 *
 * `SpeciesDashboardScreen` rendered its hub blocks through an inline `orderedBlockIds.map(...)` that
 * closed over ~120 of the screen's bindings. `SpeciesHubBlocks.tsx` now exports
 * `SpeciesHubBlockMap({ deps, blockIds })`, where `SpeciesHubBlockDeps` names every value the moved
 * JSX reads and the callback destructures `deps` at the top so the body stays the inline map
 * verbatim — same sections, keys, props, i18n strings, branches, empty states and handlers. The
 * screen keeps the ordering and the handlers and renders one element; the dashboard suites pass with
 * no assertion edited.
 */
import type { ImprovementEntry } from '../types';

export const IMP_533: ImprovementEntry = {
  id: 'IMP-533',
  claimToken: 'dadd8a59-46af-44bd-8309-0652ea4f5e9d',
  title: 'The Hub Block Map Is One Module Over One Typed Deps',
  category: 'diagnostics-sync',
  release: 'alpha-3',
  source: 'session',
  decidedOn: '2026-12-02',
  status: 'active',
  files: [
    'src/components/SpeciesHubBlocks.tsx',
    'src/components/SpeciesDashboardScreen.tsx',
    'src/domain/improvements/entries/imp-533.ts',
    'src/domain/improvements/prose/imp-533.ts',
    'src/domain/improvements/claims/IMP-533.json',
  ],
  invariants: [
    {
      filePath: 'src/components/SpeciesHubBlocks.tsx',
      requiredSubstrings: [
        'export interface SpeciesHubBlockDeps {',
        'export function SpeciesHubBlockMap({',
        '} = deps;',
      ],
    },
    {
      filePath: 'src/components/SpeciesDashboardScreen.tsx',
      requiredSubstrings: [
        'const hubBlockDeps: SpeciesHubBlockDeps = {',
        '<SpeciesHubBlockMap deps={hubBlockDeps} blockIds={orderedBlockIds} />',
      ],
    },
  ],
};

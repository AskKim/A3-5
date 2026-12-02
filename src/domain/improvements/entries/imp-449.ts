/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The herd registry now takes one narrow store door instead of forty flat attributes.
 * PART 2 — FOR AI / DEVELOPERS: IMP-449, allocated from `claims/IMP-449.json` (claimToken below).
 *
 * The species hub finished this move on 2026-12-02 (IMP-429 took the facades, IMP-441 deleted the flat
 * action list and left six adapters in the seam). The herd registry was the last screen handing its
 * screen one property per callback: `buildHerdScreenProps` returned `ComponentProps<typeof HerdScreen>`,
 * so every key stayed a flat attribute the screen could not see the shape of.
 *
 * - `herdScreenStoreProps.ts` declares `HerdScreenStore = Pick<WorkspaceStore, …>` over exactly the
 *   keys the screen reaches, narrows `buildHerdScreenProps` to that door plus the shell's callbacks,
 *   and carries the nine calls that are not a rename in `bindHerdScreenActions(store)` — the editor's
 *   `undefined` second argument, the four `void` wrappers, the migration's async wrapper and the two
 *   silent settings patches. `buildHerdScreenProps` and its `storeFacades` import stay: IMP-297 pins
 *   both, and `verify:facades` wants a `*StoreProps.ts` that reads the facades.
 * - `HerdScreen.tsx` takes `store`, `snapshot` and `activeData`, derives `settings`, `allAnimals` and
 *   `speciesProfiles` from the snapshot, destructures the adapters, and calls `store.*` at the rest.
 * - `opfsSupported` and `archivedHerdBundles` are gone: no caller ever supplied either, so two whole
 *   toolbar branches had never rendered. The dead props were removed rather than carried into the door.
 * - The three mount suites take one shared `buildHerdStoreStub` typed as `Partial<HerdScreenStore>`,
 *   mirroring `dashboardStoreStub.ts`, so a key the screen gains or loses fails to compile there.
 *
 * No behaviour change: the render suites keep their expectations, and the wiring moved verbatim.
 */
import type { ImprovementEntry } from '../types';

export const IMP_449: ImprovementEntry = {
  id: 'IMP-449',
  claimToken: '2fb5d618-b45d-4193-adcb-9562ad7cd512',
  title: 'The Herd Registry Takes One Store Door',
  category: 'workflow-polish',
  release: 'alpha-3',
  source: 'session',
  decidedOn: '2026-12-02',
  status: 'active',
  files: [
    'src/components/herdScreenStoreProps.ts',
    'src/components/HerdScreen.tsx',
    'src/components/routes/herd.tsx',
    'src/components/__tests__/support/herdStoreStub.ts',
    'src/components/__tests__/herdRegistry.render.test.tsx',
    'src/components/__tests__/moduleGating.render.test.tsx',
    'src/components/__tests__/screensSmoke.render.test.tsx',
    'src/components/README.md',
    'src/domain/improvements/claims/IMP-449.json',
    'src/domain/improvements/entries/imp-449.ts',
    'src/domain/improvements/prose/imp-449.ts',
    'IMPROVEMENTS.md',
  ],
  invariants: [
    {
      filePath: 'src/components/herdScreenStoreProps.ts',
      requiredSubstrings: [
        'export type HerdScreenStore = Pick<',
        'export function buildHerdScreenProps',
        'export function bindHerdScreenActions',
        "from '../hooks/workspaceStore/storeFacades'",
      ],
      forbiddenSubstrings: ['onAddAnimalPhotos:'],
      rationale:
        'The door is a `Pick` of the store, not the facade intersection, and the adapters live in one bind function: a widened facade or a flat action list is the shape this entry replaced.',
    },
    {
      filePath: 'src/components/HerdScreen.tsx',
      requiredSubstrings: [
        'store: HerdScreenStore;',
        '} = bindHerdScreenActions(store);',
        'const settings = snapshot.settings;',
      ],
      forbiddenSubstrings: ['onSaveAnimal: (', 'opfsSupported?: boolean;'],
      rationale:
        'The screen takes the door and derives its snapshot slices; a flat `onSaveAnimal` adapter prop or the dead OPFS flag would put the forty attributes back.',
    },
    {
      filePath: 'src/components/routes/herd.tsx',
      requiredSubstrings: ['buildHerdScreenProps({'],
      rationale:
        'The route keeps calling the narrowing builder, so the shell still hands the seam its facades rather than the screen the store.',
    },
  ],
};

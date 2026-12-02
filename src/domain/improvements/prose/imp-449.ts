/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-449, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one entry: `loadImprovementsProse()` dynamic-imports the generated
 * `./index.ts` beside this file, so the ledger renders exactly what this module holds without
 * these strings riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_449: ImprovementProse = {
  summary:
    'The species hub finished this move on 2026-12-02 and the herd registry was the last screen still handing its screen one property per callback: `buildHerdScreenProps` returned `ComponentProps<typeof HerdScreen>`, so thirty flat attributes — store methods passed straight through, three two-line adapters and a settings patch hidden behind `onToggleIncludePhotoOnPedigree` — were the seam. `herdScreenStoreProps.ts` now declares `HerdScreenStore` as a `Pick` of the store over exactly the keys the screen reaches, narrows the builder to that door plus the shell\'s own callbacks, and keeps the nine calls that are not a rename in `bindHerdScreenActions(store)`: the animal editor\'s `undefined` second argument, four `void` wrappers, the migration\'s async wrapper and the two silent settings patches. `HerdScreen` takes `store`, `snapshot` and `activeData`, derives `settings`, `allAnimals` and `speciesProfiles` from the snapshot every caller already passed, destructures the adapters and calls `store.*` at the rest. `opfsSupported` and `archivedHerdBundles` were deleted, not carried into the door: no builder or route ever supplied either, so the bulk-toolbar offload button and the archived-herds toolbar link had never rendered. The three mount suites now build one shared stub typed as `Partial<HerdScreenStore>`, mirroring the hub\'s, so a key the screen gains or loses fails to compile before any render.',
  userIntent:
    'The owner left a handoff naming the herd registry as the last screen whose seam handed the screen flat attributes, and asked for that move to be completed with no behaviour change and the same gates.',
  restorePlaybook: [
    'To undo the door, restore `herdScreenStoreProps.ts`, `HerdScreen.tsx`, `routes/herd.tsx` and the three suites from the commit before this one; the dead `opfsSupported` / `archivedHerdBundles` props are not worth restoring, because no caller ever supplied them and both toolbar branches were unreachable.',
    'If only the adapters move back, `bindHerdScreenActions` is the single place to change: the `undefined` second argument of `saveAnimal` and the `void` prefixes are copied from `App.tsx`, not rewritten.',
    'The new stub is the seam\'s compile-time guard: `buildHerdStoreStub` is typed as `Partial<HerdScreenStore>`, so re-point it at whatever door the screen then takes rather than widening it to `WorkspaceStore`.',
    'After any edit here, run `npm run verify:facades` (a `*StoreProps.ts` must keep reading the facades and a screen may import the store type only from its seam) and `npm run verify:contract` before the full `npm run verify`.',
  ],
};

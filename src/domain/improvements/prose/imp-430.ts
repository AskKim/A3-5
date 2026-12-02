/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-430, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one entry: `loadImprovementsProse()` dynamic-imports the generated
 * `./index.ts` beside this file, so the ledger renders exactly what this module holds without
 * these strings riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_430: ImprovementProse = {
  summary:
    'The last screen on the facade plan had no builder: `src/components/routes/importExport.tsx` still answered 25 `ImportExportHubScreen` props by hand — eighteen store calls passed straight through, the settings patch wrapped in a `void` so the screen never receives a promise it cannot await, a backup-export recorder, four shell values the hub cannot read itself (the snapshot, the engine name, the active species name and the device-capability controller) and two navigation callbacks. `src/components/importExportHubStoreProps.ts` is the same seam the dashboard, herd, developer and settings screens already use: `ImportExportHubStore` is an 18-key `Pick` of the store, so the hub cannot reach a key it has no business with and a key that fits no facade sends the decision back to the facade groups rather than to the screen, and `buildImportExportHubStoreProps` maps that door plus the shell values onto `ComponentProps<typeof ImportExportHubScreen>`, so the screen prop type stays the single source of truth. The route is one spread now, with its three slice providers (sync conflict, vault, sync state) left in place because they wrap store state in JSX rather than feed hub props. Nothing moved at runtime: the same calls, the same `void`, the same `initialSection`/`onConsumedInitialSection` pair and the same navigation callbacks (`navigate("settings")`, `navigate("reports")`). `scripts/storeContract.keys.json` is untouched — 200 keys, builders select and never add — and `npm run verify:facades` counts the new builder among the 87 component files that reach the store only through the facades. Measured on the same build: 118 chunks, 645 static edges, 0 circular chunk imports, largest code chunk 537 KiB, precache 148 entries, boot 31 chunks / 1,262 KiB — every ceiling in `scripts/chunk-budget.json` held without a re-record, because the builder joins a chunk the hub route already loads. With this the structural-debt handoff has no open rows: the ratchet is empty, boot is down from 32 chunks / 1,265 KiB to 31 / 1,262, and every screen that the facade plan named has its builder. IMP-384\'s fourth invariant pinned that plan\'s corrected premise — that the facade layer is in use, so it is adopted rather than deleted — and with the plan finished and deleted the pin now points at `bindSpeciesDashboardActions` in the dashboard\'s seam, which is the code that proves the same thing.',
  userIntent:
    'Finish the structural-debt handoff completely: the chunk-cycle ratchet was already emptied, and the remaining row was the facade adoption, whose dashboard half landed concurrently as IMP-429.',
  restorePlaybook: [
    'To undo, put the 25 attributes back in `src/components/routes/importExport.tsx` and delete `src/components/importExportHubStoreProps.ts`, then regenerate `MODULES.md` with `npx tsx scripts/list-modules.ts --write` and drop the README row.',
    'Keep the settings patch wrapped in `void`: `updateSettings` returns a promise and the hub prop type is `void`, so a direct pass-through would change what the screen receives even though the call is the same.',
    'Leave the three slice providers in the route. Moving them into the builder turns a selection seam into a component tree and gives the hub provider state it never asked for.',
  ],
};

/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-596, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one entry: `loadImprovementsProse()` dynamic-imports the generated
 * `./index.ts` beside this file, so the ledger renders exactly what this module holds without these
 * strings riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_596: ImprovementProse = {
  summary:
    '`src/components/DevelopmentScreen.tsx` was 2,788 lines of markup for a console nobody could read as one file. Ten modules now live in `src/components/development/`: `DevelopmentHeader.tsx` 118 (engine badge, schema version, back-to-settings, the three hub links, the collapse-or-open-everything control), `HostTelemetryStrip.tsx` 167 (tier, storage headroom, database footprint, network/update/outbox counters), `CapabilityMatrix.tsx` 208 (the permanent non-closeable five-tier matrix and its comparison table), `ConsoleWorkspaceTabs.tsx` 76 (the segmented switcher with its unresolved-conflict count), `StorageWorkspace.tsx` 587 (quota pre-flight, persistence lock, OPFS inspector and canary, prior-use sentinel, collection footprint), `RuntimeSyncWorkspace.tsx` 785 (connectivity governor, clock skew, update policy and release-gate diff, feature matrix, live handles, sync outbox), `LogsSupportWorkspace.tsx` 256 (support panel, validated manual trigger, seeding tool) and `MaintenanceWorkspace.tsx` 99 (the maintenance panel around the existing destructive lab), plus the screen\'s props and live-handle snapshot type in `developmentTypes.ts` 117 and the fourteen-signal matrix as the pure `runtimeBrowserMatrix.ts` 136. Every panel keeps its own `showXTab` guard and receives the bindings it reads through `Pick<DevelopmentScreenProps, ...>`; the screen keeps every hook, handler, probe, lock and reset phrase gate, and is now 751 lines. Over 32 states — initial storage, Open All, each tab with everything open, eight collapse/reopen cycles, the quota verdict, export canary, orphan sweep, flush-to-folder, an OPFS namespace expansion, invalid and valid update-policy picks, idle-worker reclaim, empty and valid manual triggers, the seeding tool, the armed lab with a wrong and a right phrase, and back to storage — the serialised render is byte-identical to a worktree at dcb0c274: 1,229,834 B of JSON dump, SHA-256 `d0beb605372487dd44da9a4a0d8e9a191a3b08db1c36ee3838b62038ce9c8fe0`, 1,182,577 B of serialised markup, with `crypto.randomUUID` seeded from a counter and the clock frozen at 2026-12-02T09:00:00Z. One normalisation, stated because it is the only one: `getTrackedActiveResourceCounts` is pinned to 3 connections / 1 transaction / 1 channel, since its counter is process-global and would otherwise differ between the two runs. No default, threshold, ordering, rounding, copy string or log text changed; 2 new suites, 11 new tests.',
  userIntent:
    'The decomposition row listed DevelopmentScreen as the next 2,000+ component, and it was the only one whose regions were already separated by comments rather than entangled state: four workspaces behind a tab switcher, a header, a telemetry strip and a reference matrix. Splitting it at those seams gives the console the same shape as the herd, economics and judge screens without touching a single handler, which is why the equivalence dump could be compared byte for byte instead of reviewed by eye.',
  restorePlaybook: [
    'The panels take a `Pick<DevelopmentScreenProps, ...>` slice plus their own explicit props; adding a field to a panel means adding it to that slice, not passing the whole screen props object.',
    '`developmentTypes.ts` owns `DevelopmentScreenProps` so the panels can name it without importing the screen back, which would be a cycle; a panel that needs a new type puts it there.',
    '`runtimeBrowserMatrix.ts` is pure: `buildBrowserMatrixEntries` takes the probe results and returns rows, so a new signal is one row in one place and needs no panel change.',
    '`MaintenanceWorkspace.tsx` mounts the existing `DestructiveResetLab` rather than copying its phrase gates; the armed-reset rules stay in one file.',
    'The equivalence harness lives outside the repo: build it from the header of `src/components/__tests__/developmentScreen.deep.render.test.tsx`, add the `portState.inspectOpfs` stub and `afterEach(cleanup)`, seed `crypto.randomUUID` and freeze the clock, then run it once in a worktree at the pre-change tip and once on the new tree and `cmp` the two dumps.',
    '`getTrackedActiveResourceCounts` must be pinned in the harness; the counter is process-global, so the second run sees different numbers without the pin.',
  ],
};

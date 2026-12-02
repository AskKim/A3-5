/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-577, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one frozen-part entry: `loadImprovementsProse()` dynamic-imports the
 * generated `./index.ts` beside this file, so the ledger renders the same words without them
 * riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_577: ImprovementProse = {
  summary:
    "`src/components/DevelopmentScreen.tsx` measured 2,788 lines when this run started: a header, a four-column telemetry strip, the permanent five-tier capability matrix, the workspace switcher and four workspaces — storage, runtime/sync, logs/support and maintenance — all sat in one return, with roughly six hundred lines of state, effects, probes and phrase-gated handlers above it. Eight render regions moved verbatim into `src/components/development/`: the header with the engine badge and the collapse-or-open-everything control (`DevelopmentHeader.tsx`, 118), the collapsible telemetry strip with tier, headroom, footprint and outbox counters (`HostTelemetryStrip.tsx`, 167), the permanent tier matrix and its comparison table (`CapabilityMatrix.tsx`, 208), the segmented switcher (`ConsoleWorkspaceTabs.tsx`, 76), the storage workspace with quota pre-flight, persistence lock, OPFS inspector, canary, sentinel and collection footprint (`StorageWorkspace.tsx`, 587), the runtime workspace with connectivity, clock skew, update policy, release-gate diff, feature matrix, live handles and the sync outbox (`RuntimeSyncWorkspace.tsx`, 785), the logs workspace with the validated manual trigger and the seeding tool (`LogsSupportWorkspace.tsx`, 256) and the maintenance workspace around the existing destructive lab (`MaintenanceWorkspace.tsx`, 99). The screen's props interface and the live-handle snapshot type moved to `development/developmentTypes.ts` (117) and the fourteen-signal browser matrix became a pure builder in `development/runtimeBrowserMatrix.ts` (136). Each panel takes `bindings` and renders them: the screen keeps every hook, state value, submit lock, probe and phrase gate, so defaults, thresholds, guard order, copy and formatting are untouched. The screen is 751 lines. A render harness drives it through 32 states — the initial storage tab, Open All, each of the four workspace tabs while everything is open, eight collapse and reopen cycles, the quota probe verdict, the export canary, the orphan sweep, the flush-to-folder path, an OPFS namespace expansion, the invalid and valid update-policy selections, the idle-worker reclaim, the empty and valid manual triggers, the seeding tool, the armed destructive lab with wrong and right phrases, and back to storage — serialising `container.innerHTML` for each. A worktree pinned at the pre-change tip (`dcb0c274`) and the new tree both produce 1,182,577 bytes of markup and a 1,229,834-byte JSON dump with SHA-256 `d0beb605372487dd44da9a4a0d8e9a191a3b08db1c36ee3838b62038ce9c8fe0`, byte-identical under `cmp` and stable across a repeat run. The clock is frozen at 2026-12-02T09:00:00Z and `crypto.randomUUID` is seeded with a counter; the only pinned probe is `getTrackedActiveResourceCounts`, whose IndexedDB connection count is process-global and therefore pinned at 3 connections / 1 transaction / 1 channel so both runs read the same number.",
  userIntent:
    'Let someone change one console panel — a probe verdict, a telemetry column, a workspace card — without scrolling through nearly three thousand lines that mix four workspaces with the state they share.',
  restorePlaybook: [
    'The panels are presentation-only: they take bindings and render them. Do not import the workspace store, a hook or `DevelopmentScreen` into them — the screen owns state and handlers, the panels own markup.',
    '`developmentTypes.ts` is types only. `DevelopmentScreenProps` lives there so panels can name their slices with `Pick<DevelopmentScreenProps, ...>` without importing the screen back and creating a cycle.',
    '`runtimeBrowserMatrix.ts` is a pure function of the probes. A new signal is one row there, in place, not a second list in the panel.',
    'The screen renders each workspace behind its own `showXTab` guard and the tabs panel always; collapsing a subunit still only hides `.slice(1)` content, exactly as before.',
  ],
};

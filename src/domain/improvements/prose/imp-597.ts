/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-597, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one entry: `loadImprovementsProse()` dynamic-imports the generated
 * `./index.ts` beside this file, so the ledger renders exactly what this module holds without these
 * strings riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_597: ImprovementProse = {
  summary:
    '`src/components/SettingsAndSyncScreen.tsx` was 3,042 lines: the overview header and six subunit sections written inline around 114 pieces of local state. Nine modules now live in `src/components/settings-sync/`: `SettingsOverviewPanel.tsx` 463 (title, version, Offline-First badge, Open All / Collapse All, quick launchers, jump navigation and the live status ribbon), `IdentitySection.tsx` 489 (farm name, contact block, address, logo upload with its sanitised sink, showcase lines), `SpeciesStandardsSection.tsx` 426 (species roster, preferred unit, default generations, currency, judge-notebook and pedigree-photo toggles), `StorageMemorySection.tsx` 340 (storage quota summary, persistence lock, image optimisation preset, retired-animal offload), `AppearanceSection.tsx` 328 (light/dark preview, warm-theme presets, per-role colour pickers, reset), `CalendarSection.tsx` 819 (sync settings, alarm lead, Google connection, ICS import and the sample fixture), `BackupInstallShortcutsSection.tsx` 387 (cloud folder, peer sync, install prompts, APK releases and shortcut list), `settingsSyncTypes.tsx` 281 (the props interface, section ids, unit labels, default open map and the smart-install probe) and `useSettingsSyncBindings.tsx` 838 (every hook, handler, probe, lock and reset-phrase gate, returning typed bindings). Each panel receives a `Pick<SettingsSyncBindings, ...>` slice; the screen keeps the composition and is now 476 lines. Over 13 states — default, top panel hidden and re-shown, Open All, Collapse All, each of the six subunits opened from the jump list, and a unit plus a generation change — the dump is byte-identical to a worktree pinned at the pre-split tip 319dfe70: 734,734 B of JSON, SHA-256 `f37e60d15e546b432bb77dbe962e93079099866039225915c042de1908cceace`, with `crypto.randomUUID` seeded from a counter (54 ids) and the clock frozen at 2026-12-03T12:00:00Z. No process-global normalisation was needed: the dump includes React `useId` values and they matched. No default, threshold, ordering, rounding, copy string or log text changed; 33 existing tests across 2 suites stay green.',
  userIntent:
    'The decomposition row listed SettingsAndSyncScreen as the largest remaining component at ~3,042 lines, and it was the one screen whose sections were already delimited by comments and a `subunitOpen` map: an overview plus six named subunits behind collapse toggles. Splitting it at those seams gives settings the same shape as the console, hub and judge screens without touching a handler, which is why the equivalence dump could be compared byte for byte instead of reviewed by eye.',
  restorePlaybook: [
    'The panels take a `Pick<SettingsSyncBindings, ...>` slice; adding a field to a panel means adding it to that slice, not passing the whole bindings object, and `<Panel {...bindings} />` keeps the render call a one-liner.',
    '`settingsSyncTypes.tsx` owns `SettingsAndSyncScreenProps`, the section ids, the unit labels and the pure module-scope helpers, so panels and the hook can name them without importing the screen back, which would be a cycle.',
    'The hook owns state, handlers, probes and the reset-phrase gates; a panel never declares state, so a new preference is one `useState` and one returned binding in `useSettingsSyncBindings.tsx`.',
    '`SettingsAndSyncScreen` re-exports `SettingsAndSyncScreenProps` so existing importers keep working; keep that re-export when moving the interface again.',
    'The equivalence harness lives outside the repo: build it from the header of `src/components/__tests__/settingsAndSyncScreenFlows.render.test.tsx` (its mocks for the platform bridge, PWA install, image optimizer, Google client and shipped client id), seed `crypto.randomUUID` from a counter, freeze the clock, then run it once in a worktree at the pre-change tip and once on the new tree and `cmp` the two dumps.',
    'The jump-list labels are the panel names minus the nouns: Farm & Identity, Species & Units, Appearance, Calendar & Alarms, Storage & Photos, Backup & Shortcuts — use those exact strings when driving a section open in a harness.',
  ],
};

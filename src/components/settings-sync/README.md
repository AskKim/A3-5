# `src/components/settings-sync/` — Settings & Sync Parts

The parts behind the Settings & Sync screen: the overview panel, the identity, species standards,
storage and memory, appearance, calendar, backup/install/shortcuts and desktop sandbox sections,
the shared frame, types, classes and hooks, plus the calendar sub-parts. The host
`SettingsAndSyncScreen.tsx` keeps the screen shell; these parts render the blocks. Behaviour,
wording, ids and test selectors stay the same.

## What this module is for

The Settings screen: farm identity, species and pedigree standards, storage and memory, appearance,
calendar integration, backup/install/shortcuts and (on desktop) sandbox management. It also shows a
storage forecast card. All the behaviour lives in the bindings hook; the screen is a composition of
the panels.

## Screens and buttons it owns

- The Settings & Sync screen, reached from the app shell.
- The overview panel: title, version, Offline-First badge, Open All / Collapse All, quick launchers,
  section jump navigation and the live status ribbon.
- The identity, species standards, storage and memory, appearance, calendar, backup/install/
  shortcuts and desktop sandbox sections.
- The shared collapsible section frame.
- The storage forecast card.

## Data owner

No data is owned here and no file opens storage or imports `sql.js`. The settings data comes from
the store through the bindings hook. The hook owns the state, probes, locks, save notices and
handlers. These parts are presentational and hook-based. Shared types and helpers live in
`settingsSyncTypes.tsx`; shared classes in `settingsClasses.ts`.

## Module id

No part inside this folder keeps its own module flag. The Settings screen is always available. The
storage forecast card is hidden behind the `storage-forecast` module flag.

## Files

| File | Owns |
| --- | --- |
| `SettingsOverviewPanel.tsx` | The settings page's top panel: title, version, badge, open/collapse all, quick launchers, section jump and status ribbon. |
| `IdentitySection.tsx` | Farm identity: workspace and breeder names, contact block, address, logo upload and breeder identity lines. |
| `SpeciesStandardsSection.tsx` | Species roster, preferred weight unit, default generations, report currency and judge/pedigree toggles. |
| `StorageMemorySection.tsx` | Storage quota, persistence lock, image-optimisation preset and retired-animal offload control. |
| `AppearanceSection.tsx` | Light/dark preview, warm-theme presets, per-role colour pickers and reset control. |
| `CalendarSection.tsx` | Calendar sync settings, Google Calendar connection, calendar import and reminder timing. |
| `BackupInstallShortcutsSection.tsx` | Cloud folders, peer sync, install prompts, APK offer, health library and shortcut list. |
| `DesktopSandboxSection.tsx` | Desktop sandbox create, switch, rename, back up, delete and ask-on-launch. |
| `SettingsSectionFrame.tsx` | Shared collapsible Settings section frame. |
| `CareContactsBlock.tsx` | Optional vet, emergency contact and barn sitter fields. |
| `StorageForecastCard.tsx` | Storage forecast card inside Device Storage. |
| `StorageForecastCardPluginProps.ts` | Standalone prop contract for the storage-forecast plugin package. |
| `settingsSyncTypes.tsx` | Shared types and small pure helpers. |
| `settingsClasses.ts` | Shared Tailwind class strings. |
| `useSettingsSyncBindings.tsx` | The settings screen's behaviour: state, probes, locks, save notices and handlers. |
| `useSettingsSyncFormState.ts` | Form, modal and save-notice state. |
| `useSettingsCalendarImportState.ts` | Google Calendar import and event-preview state. |
| `useSettingsViewDerived.tsx` | Install probes, photo/record totals, jump items, storage summary and view helpers. |
| `useSettingsAppearanceBindings.ts` | Appearance controls: theme colors and breeder logo upload/clear. |
| `useSettingsCalendarIntegration.ts` | Calendar integration: sync settings, ICS import, Google Calendar connect, preview and download. |
| `useSettingsInstallEnvironment.ts` | Install probes, platform bridge and Android APK releases link. |
| `useSettingsSaveFeedback.ts` | Save feedback and preference savers. |
| `useSettingsStorageSummary.ts` | Storage summary and sanitised breeder logo. |

## Import rules

- Data and rules come from `@domain/*` and `@hooks/*`. Shared UI comes from the parent
  `src/components/` files.
- The section panels are presentational: they render the element tree and keep no state, no
  submit locks and no store writes. Keep state in the hooks.
- A hidden route is read through `isAppRouteEnabled` from `@app/ModuleHider`, never by reading
  module state directly.
- No file here opens storage, reads `indexedDB`, imports `sql.js` or calls `useWorkspaceStore()`.
- The calendar sub-parts live in `src/components/settings-sync/calendarSection/`.
- The host screen lives in `src/components/SettingsAndSyncScreen.tsx`.

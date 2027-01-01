# `src/components/development/` — Development Console Parts

The development console parts split out of the development route. The screen keeps its public props
and export names; callers do not change. Behaviour, wording, ids and test selectors stay the same.

## Top-level parts

| File | Owns |
| --- | --- |
| `CapabilityMatrix.tsx` | The capability matrix panel. |
| `ConsoleWorkspaceTabs.tsx` | The console workspace tabs. |
| `DestructiveResetLab.tsx` | The destructive reset lab. |
| `DevelopmentHeader.tsx` | The development screen header. |
| `HostTelemetryStrip.tsx` | The host telemetry strip. |
| `LogsSupportWorkspace.tsx` | The logs and support workspace. |
| `MaintenanceWorkspace.tsx` | The maintenance workspace. |
| `ReadOnlySafeModePanel.tsx` | The read-only safe mode panel. |
| `RescueBundlePanel.tsx` | The rescue bundle panel. |
| `RescueBundlePanelPluginProps.ts` | Props for the rescue bundle panel plugin. |
| `RuntimeSyncBrowserMatrixPanel.tsx` | The runtime sync browser matrix panel. |
| `RuntimeSyncConnectivityPanel.tsx` | The runtime sync connectivity panel. |
| `RuntimeSyncHandlesFreezePanel.tsx` | The runtime sync handles freeze panel. |
| `RuntimeSyncOutboxPanel.tsx` | The runtime sync outbox panel. |
| `RuntimeSyncPanelHeader.tsx` | The runtime sync panel header. |
| `RuntimeSyncUpdatePolicyPanel.tsx` | The runtime sync update policy panel. |
| `RuntimeSyncWorkspace.tsx` | The runtime sync workspace. |
| `RuntimeSyncPanels.tsx` | The runtime sync panels. |
| `StorageWorkspace.tsx` | The storage workspace. |
| `developmentClasses.ts` | Shared development classes. |
| `developmentTypes.ts` | Shared development types. |
| `runtimeBrowserMatrix.ts` | Runtime browser matrix helpers. |
| `runtimeSyncShared.ts` | Shared runtime sync helpers. |
| `useDevelopmentScreenHandlers.ts` | Development screen handlers. |
| `useDevelopmentScreenState.ts` | Development screen state. |

## What this module owns

- Screens: the development console, storage, runtime, logs, maintenance and rescue bundle surfaces.
- Buttons and text: reset database, purge caches, rescue bundle export, safe mode toggle, runtime sync checks, log and support actions.
- Data ownership: the host workspace store owns storage and runtime data. `@askkim/pwa-diagnostics` owns diagnostics and safe-mode checks.
- Module flag: `development` hides the whole console route.

# `src/components/dev/` — Development-Only Sync Harness

A development-only tool that pretends a second phone edited the same herd, so the real merge code
can be tested without two devices. Nothing here is linked from a screen.

| File | Owns |
| --- | --- |
| `syncConflictHarness.ts` | Fabricates conflicting `weightGrams` sync operations for up to 2,500 animals and feeds them to the real `mergeDeltaOperations` entry point from `src/domain/syncOutbox/merge.ts`. The merged copy stays in memory. |
| `__tests__/` | Tests for the harness payload and merge run. |

## What it does and does not cover

It exercises op validation, field-level replay, the device/timestamp conflict rule and the conflict
entries the Sync tab would show. It does not exercise transport, the resolution UI or saving the
merged snapshot back to SQLite.

## Owner and gate

The panel `SyncConflictHarnessPanel.tsx` calls this harness, and `ImportExportHubScreen.tsx` mounts
it only when the URL carries `?devHarness=1`. No module flag owns it; it is development-only and
stays out of normal visits.

# `src/dev/` — development-only tools

These modules are not part of any user workflow. No screen links to them, and each one says how it
is reached.

- `syncConflictHarness.ts` — fabricates a second device that edits the same `weightGrams` field on up
  to 2,500 animals and calls the real `mergeDeltaOperations` from `src/domain/syncOutbox/merge.ts`.
  Use it where the P2P Sync tab is hidden. It exercises op validation, field-level replay and the
  conflict rule. It does not exercise transport, the conflict-resolution UI or persisting the merged
  copy — the merged snapshot stays in memory. Reached through `?devHarness=1` on the hub, which
  `src/components/SyncConflictHarnessPanel.tsx` reads.

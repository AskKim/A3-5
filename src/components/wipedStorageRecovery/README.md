# `src/components/wipedStorageRecovery/` — Wiped Storage Recovery Parts

The parts behind the recovery dialog: the three visual sections (warning and backup summary, busy
and error feedback, restore/upload/reset controls), the shared pieces and the recovery controller
hook. Behaviour, wording, ids and test selectors stay the same.

## What this module is for

A dialog shown when storage has been wiped: restore the latest local backup, a Backup Copy,
offloaded animals or an uploaded backup file; warn before an older unsealed backup; and start over
with sample or empty data.

## Screens and buttons it owns

- The recovery dialog, reached when storage is wiped.
- The warning and backup summary section.
- The busy and error feedback section.
- The restore, upload and reset controls.

## Data owner

No data is owned here and no file opens storage or imports `sql.js`. The recovery data comes from
the store through the controller hook. The hook owns the state and actions. These parts are
presentational and hook-based. Shared pieces live in `shared.tsx`.

## Module id

No part inside this folder keeps its own module flag. Wiped storage recovery is always available.

## Files

| File | Owns |
| --- | --- |
| `sections.tsx` | The three visual sections: warning and backup summary, busy and error feedback, and the restore, upload and reset controls. |
| `shared.tsx` | Shared recovery-dialog pieces: the "What were you doing?" field, shared class names and plain sentences, the older-backup warning check and the dialog's prop types. |
| `useWipedStorageRecovery.ts` | The recovery dialog's state and actions. |

## Import rules

- Data and rules come from `@domain/*` and `@hooks/*`. Shared UI comes from the parent
  `src/components/` files.
- The part components are presentational: they render the element tree and keep no state, no
  submit locks and no store writes. Keep state in the hook.
- No file here opens storage, reads `indexedDB`, imports `sql.js` or calls `useWorkspaceStore()`.
- The host modal lives in `src/components/WipedStorageRecoveryModal.tsx`.

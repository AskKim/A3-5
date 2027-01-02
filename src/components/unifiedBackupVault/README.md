# `src/components/unifiedBackupVault/` — Local Backups (Vault) Parts

The parts behind the Local Backups panel: the header, warning and action cards, the vault list,
the compare and backup-check modal wiring, the shared constants and helpers, and the controller
hook. Behaviour, wording, ids and test selectors stay the same.

## What this module is for

A panel for local backups: header, warning and action cards, a vault list of Backup Copies and
rolling fallback rows with restore, delete and check confirmations, and a compare modal that shows
the snapshot diff. The compare dialog and diff code load only when a keeper compares or tests a
backup copy.

## Screens and buttons it owns

- The Local Backups panel, reached from Settings.
- The header, warning and action cards (backup and restore actions).
- The vault list: Backup Copies and rolling fallback rows, with inline restore and delete
  confirmations.
- The compare and backup-check modal.

## Data owner

No data is owned here and no file opens storage or imports `sql.js`. The backup data comes from the
store through the controller hook. The hook owns the state and actions. These parts are
presentational and hook-based. Shared constants, class shorthands, types and helpers live in
`shared.ts`.

## Module id

No part inside this folder keeps its own module flag. Local Backups is always available.

## Files

| File | Owns |
| --- | --- |
| `UnifiedBackupVaultCards.tsx` | The header, warning and action cards of the Local Backups panel. |
| `UnifiedBackupVaultList.tsx` | The Local Backups list: Backup Copies and rolling fallback rows with restore, delete and check confirmations. |
| `UnifiedBackupVaultCompareModal.tsx` | The compare and backup-check modal wiring; lazily loads the dialog and diff. |
| `shared.ts` | Shared constants, class shorthands, types and helpers. |
| `useUnifiedBackupVaultController.ts` | State and actions for the Local Backups panel. |

## Import rules

- Data and rules come from `@domain/*` and `@hooks/*`. Shared UI comes from the parent
  `src/components/` files.
- The part components are presentational: they render the element tree and keep no state, no
  submit locks and no store writes. Keep state in the hook.
- No file here opens storage, reads `indexedDB`, imports `sql.js` or calls `useWorkspaceStore()`.
- The host panel lives in `src/components/UnifiedBackupVaultPanel.tsx`.

# `src/components/speciesMigration/` — Species Migration Dialog Parts

The parts behind the species migration dialog: the target species picker, the migration preview, the
footer actions, the shared styles and types, and the form state and rules hook. The host
`SpeciesMigrationModal.tsx` keeps the dialog shell; these parts render the blocks. Behaviour,
wording, ids and test selectors stay the same.

## What this module is for

A dialog that moves animals from one species to another: pick or type the target species, preview
what will move (including connected pedigree family), then confirm and write. It validates the
target and guards connected pedigrees.

## Screens and buttons it owns

- The species migration dialog, reached from the app shell.
- The target species picker: predefined species or a custom one.
- The migration preview: what will move, in configure and confirm steps.
- The footer actions: Back, Next and Move.

## Data owner

No data is owned here and no file opens storage or imports `sql.js`. The migration data comes from
the store through the hook. The hook owns the form state and rules: movable animals, connected
pedigree family, target options, validation and the confirm write. These parts are presentational
and hook-based. Shared styles, ids and types live in `shared.ts`.

## Module id

No part inside this folder keeps its own module flag. Species migration is always available.

## Files

| File | Owns |
| --- | --- |
| `TargetSpeciesPicker.tsx` | Lets the keeper pick a predefined species or type a custom one to migrate into. |
| `MigrationPreview.tsx` | Shows what the species migration will move before the keeper confirms it. |
| `FooterActions.tsx` | The Back, Next and Move buttons at the bottom of the dialog. |
| `shared.ts` | Shared styles, ids and types for the dialog and its parts. |
| `useSpeciesMigration.ts` | The form state and rules: movable animals, connected pedigree family, target options, validation and confirm write. |

## Import rules

- Data and rules come from `@domain/*` and `@hooks/*`. Shared UI comes from the parent
  `src/components/` files.
- The part components are presentational: they render the element tree and keep no state, no
  submit locks and no store writes. Keep state in the hook.
- No file here opens storage, reads `indexedDB`, imports `sql.js` or calls `useWorkspaceStore()`.
- The host dialog lives in `src/components/SpeciesMigrationModal.tsx`.

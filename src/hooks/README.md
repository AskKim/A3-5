# `src/hooks/` — The Store Surface

The one hook the React tree reads barn state through. Screens never touch `src/storage/`, IndexedDB or
`@engine/storage/*` directly: they call `useWorkspaceStore()` and get state plus actions.

## Catalog

| File | Owns |
| --- | --- |
| `useLastRouteMemory.ts` | Keeps the last deep-linkable workspace route in `localStorage`, so a reload returns to the screen you left (or the pinned landing) instead of All Species; a share link being followed still wins, and a stored value that is not a route the app ships is ignored. |
| `useKeyboardInset.ts` | Re-export shim to `packages/engine/src/utils/useKeyboardInset.ts` for the boot-locked `src/App.tsx` entry. |
| `useSpeciesReset.ts` | Species-switch reset trigger: runs the caller's field-reset callback once per species change, read through a ref so no dependency suppression is needed. |
| `useWorkspaceStore.ts` | The public store: loads the snapshot, keeps it in step, exposes every read and action the screens use (animals, breeding, photos, calendar, husbandry, backups, sync, species, settings) through one flat, contract-frozen surface. |
| `useRouteChrome.ts` | Sets `document.title` per route, scrolls the window back to the top and moves focus to the route heading after a navigation, so a screen change is announced and starts at the top (WCAG 2.4.2 / 2.4.3). |
| `useTabListKeyboard.ts` | Shared keyboard behaviour for a tab list: Left/Right move and wrap, Home/Up go to the first tab, End/Down go to the last, and selection follows focus. |
| `useTodayDateIso.ts` | Today's local date, re-read when the connectivity snapshot records clock skew, plus `useDefaultDateIso` for an editable date that follows the latest default until the keeper types their own. |
| `useUndoToast.ts` | Reusable 8-second Undo notification for a recent reversible change, with a clear message when Undo could not run and expiry that stays accurate in background tabs. |

## `workspaceStore/` slices

The store's internals live in [`workspaceStore/`](workspaceStore/README.md): policy modules, the destructive-restore
orchestrator, shared mutation controllers, selectors, context slices and the `use*` sub-hooks. Read that
README before adding a mutation — the split is by concern, not by feature.

## Rules

- **One hook, one surface.** Components import `useWorkspaceStore` (or a `storeFacades.ts` `Pick` of it);
  they do not import slice internals.
- **The key set is a contract.** `src/hooks/__tests__/storeContract.keys.json` and
  `docs/contracts/store-contract.md` freeze it; `npm run verify:contract` fails when a key is
  renamed or removed without a changelog line.
- **Layer imports.** This layer may import `@engine/*`, `@domain/*`, `src/utils`, `src/app` and
  `src/storage` — never `src/components`.
- **No new storage path.** Every write goes through the store's queue; a restore goes through
  `runDestructiveRestore`.

## Verification

```bash
npm test -- src/hooks/__tests__   # contract, CRUD, restore ordering, quota, cloud sync
npm run verify:contract           # key count + snapshot hash match the contract doc
npm run verify:layers             # import direction
npm run verify:readmes            # this README names every module in this folder
```

## Additional modules

| File | Owns |
| --- | --- |
| `useVoiceDictation.ts` | Voice dictation hook. |

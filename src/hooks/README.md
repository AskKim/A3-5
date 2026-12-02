# `src/hooks/` — The Store Surface

The one hook the React tree reads barn state through. Screens never touch `src/storage/`, IndexedDB or
`@engine/storage/*` directly: they call `useWorkspaceStore()` and get state plus actions.

## Catalog

| File | Owns |
| --- | --- |
| `useLastRouteMemory.ts` | Remembers the last screen so a reload returns there, while a share link being followed still wins. |
| `useKeyboardInset.ts` | Publishes the height the on-screen keyboard covers as `--kb-inset`, so a tall sheet shortens instead of hiding the field being typed in (Safari ignores `interactive-widget`). |
| `useWorkspaceStore.ts` | The public store: loads the snapshot, keeps it in step, exposes every read and action the screens use (animals, breeding, photos, calendar, husbandry, backups, sync, species, settings) through one flat, contract-frozen surface. |
| `useLastRouteMemory.ts` | Remembers the screen you were on, so a reload returns you there instead of to All Species; a share link still wins while it is being followed. |
| `useKeyboardInset.ts` | Publishes how much of the viewport the on-screen keyboard covers as `--kb-inset` on `<html>`, so form-bearing sheets can shrink above it where Safari ignores `interactive-widget=resizes-content`. |
| `useRouteChrome.ts` | Sets `document.title` per route and moves focus to the route heading after a navigation, so a screen change is announced (WCAG 2.4.2 / 2.4.3). |
| `useKeyboardInset.ts` | Shrinks a tall sheet by the on-screen keyboard's height on browsers that ignore `interactive-widget=resizes-content`, so the field being typed in stays visible. |
| `useLastRouteMemory.ts` | Keeps the last deep-linkable workspace route in `localStorage`, so a reload returns to the screen you left instead of the landing screen; a stored value that is not a route the app ships is ignored. |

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

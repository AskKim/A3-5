# `src/components/speciesMemo/` — Species Memo Screen Parts

The editor, list, inline token renderer, shared class strings and state hook split out of the
Species Memo screen. The public entry `src/components/SpeciesMemoScreen.tsx` stays the host; the
route `src/components/routes/memo.tsx` hands it the species profile, saved memo text and store
writes. Behaviour, wording, ids and test selectors stay the same.

## What this module owns

The `memo` module owns the Species Memo screen: the memo pad scope selector between the active
species pad and the shared All Species pad; the Write and Formatted View toggle; the formatting
toolbar with bold, italic, heading, list, checklist, date, emoji, template and feed-run-list
controls; the memo textarea with its 450 ms autosave, format shortcuts and checklist toggle; the
formatted preview with headings, bullets, checklists and inline tokens; the pin-to-dashboard
switch; the clear-pad confirmation; the character count and last-saved line; and the saved /
unsaved state. The host `SpeciesMemoScreen.tsx` also shows the loss-free save error and opens the
lazy feed-run list sheet.

## Data owner

The host owns the data, not a plugin. No file here opens storage or imports `sql.js`. The memo
text, scope and saved timestamps come from `SpeciesMemoScreenFields` handed by the route; writes go
through `onSaveMemo` and `onUpdateSettings`. The feed batches come from `props.feedBatches` for the
feed-run list action. Templates and formatting rules come from `@domain/memoTemplates` and
`@domain/speciesMemo`; feed-run rendering comes from `@askkim/pedigree-feed`. The pin preference is
stored through `loadMemoPinPreference` / `saveMemoPinPreference` in `@domain/memoTemplates`.

## Module flag

The `memo` module flag (`CONTENT_PLUGIN_MANIFEST` row `memo` in
`src/app/contentPluginManifest.ts`, mirrored as `MODULE_STATUS.memo`) is `active` in the keeper
build. Hiding it removes the `/memo/` route and its chunk. No panel inside this folder keeps its
own flag.

## Parts

| File | Owns |
| --- | --- |
| `SpeciesMemoEditor.tsx` | The editor panel: formatting toolbar, emoji bar, template menu, pin and clear controls, the write textarea and the formatted preview. |
| `SpeciesMemoList.tsx` | The formatted preview: headings, bullets, checklists, blank lines and inline token rendering. |
| `inlineTokens.tsx` | Renders inline memo tokens such as bold, italic and plain text for the preview. |

## State and shared helpers

| File | Owns |
| --- | --- |
| `useSpeciesMemoScreen.ts` | The screen state: scope, draft, view mode, emoji and template menus, run-list sheet, pin, save error, autosave, flush and formatting handlers. |
| `shared.ts` | The `CLASSES` style strings, the `SpeciesMemoScreenFields` and `MemoScope` types, and the field-length helper. |

## Import rules

- Every write goes through `onSaveMemo` and `onUpdateSettings` in the screen props. No file here
  opens storage, reads `indexedDB`, imports `sql.js` or calls `useWorkspaceStore()`.
- Data and rules come from `@domain/*` (`models`, `speciesMemo`, `memoTemplates`) and the
  `@askkim/pedigree-feed` package. Shared UI comes from the parent `src/components/` files
  (`BackControl.tsx`).
- Parts receive the state object or their own props; keep them presentational and keep the store
  writes and autosave in the hook.
- A hidden route is read through `isAppRouteEnabled` from `@app/ModuleHider`, never by reading
  module state directly.
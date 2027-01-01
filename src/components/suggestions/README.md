# `src/components/suggestions/` — Suggestions Backlog Screen Parts

The backlog sections view, idea capture composer, shared class strings and state hook split out of
the Suggestions Backlog screen. The public entry `src/components/SuggestionsBacklogScreen.tsx`
stays the host; the admin route mounts it with the suggestions services. Behaviour, wording, ids and
test selectors stay the same.

## What this module owns

The `suggestions` module (owned by the `admin` module) owns the Suggestions Backlog screen: the
bundled backlog viewer with its section cards, severity descriptions and item details; the search
and section filters; the captured-ideas list with copy, export and clear actions; the idea capture
composer with validation and save status; the transient feedback messages; and the storage-full
recovery link. The host also shows the breadcrumb, telemetry strip and the backlog audit note.

## Data owner

The admin suggestions services own the data, not the keeper host. No file here opens storage or
imports `sql.js`. The backlog markdown and the captured-ideas store come from
`AdminSuggestionsServices` handed as props; writes go through `ideasBacklog.save`, `remove` and
`clear`. Parsing and formatting come from `@domain/suggestionsBacklog`; file actions come from
`@utils/webFileActions`.

## Module flag

The `suggestions` module flag (`MODULE_STATUS.suggestions`, owned by `admin`) is `active` in the
keeper build. The route is gated by the admin module. No panel inside this folder keeps its own
flag.

## Parts

| File | Owns |
| --- | --- |
| `BacklogSectionsView.tsx` | The backlog sections view: section cards, severity descriptions and item links. |
| `IdeaCaptureComposer.tsx` | The idea capture composer: draft input, validation, add and cancel actions and save status. |

## State and shared helpers

| File | Owns |
| --- | --- |
| `useSuggestionsBacklogScreen.ts` | The screen state: captured ideas, backlog parsing, filters, copy, download and delete actions. |
| `shared.ts` | The `CLASSES` style strings and the field-length helper. |

## Import rules

- Data and rules come from `@domain/suggestionsBacklog`, `@domain/adminPluginTypes` and
  `@utils/webFileActions`. Shared UI comes from the parent `src/components/` files.
- Parts receive their props or the state object; keep them presentational and keep the store writes
  in the hook.
- A hidden route is read through `isAppRouteEnabled` from `@app/ModuleHider`, never by reading
  module state directly.
- No file here opens storage, reads `indexedDB`, imports `sql.js` or calls `useWorkspaceStore()`.
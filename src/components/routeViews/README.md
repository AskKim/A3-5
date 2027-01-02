# `src/components/routeViews/` — Lazy Route Views

The lazy half of a route whose props builder is heavy: the screen and its builder, loaded together
when the route opens so the builder stays out of the boot chunk. These views are the lazy payload
for the routes in `src/components/routes/`. Behaviour, wording, ids and test selectors stay the
same.

## What this module is for

A set of route views that move a heavy props builder out of the boot chunk: Admin, Development,
Hide Module Helper, Prompts Directory, Settings, Suggestions Backlog and Workflows. Each view
bundles its screen with its host data and is fetched when the route opens instead of at startup.

## Screens and buttons it owns

- Admin: the Admin screen and its plugin props builder.
- Development: the developer console with its error boundary and props builder.
- Hide Module Helper: the page and its host data.
- Prompts Directory: the directory and its host services.
- Settings: the Settings screen and its props.
- Suggestions Backlog: the backlog and its host services.
- Workflows: the Workflows screen and its host data.

## Data owner

No data is owned here and no file opens storage or imports `sql.js`. Each view fetches its host
data when the route opens. These views are presentational wrappers around the real screens.

## Module id

No part inside this folder keeps its own module flag. The route views are always available; they
are loaded lazily by the matching route in `src/components/routes/`.

## Files

| File | Owns |
| --- | --- |
| `AdminRouteView.tsx` | The Admin screen and its host data, loaded together when Admin opens. |
| `DevelopmentRouteView.tsx` | The developer console screen, its error boundary and the props it needs, fetched when that screen opens. |
| `HiderHelperRouteView.tsx` | The Hide Module Helper page and its host data, loaded when the route opens. |
| `PromptsRouteView.tsx` | The Prompts Directory and its host services, loaded when the route opens. |
| `SettingsRouteView.tsx` | The Settings screen and the props it needs, fetched when Settings is opened. |
| `SuggestionsRouteView.tsx` | The Suggestions Backlog and its host services, loaded when the route opens. |
| `WorkflowsRouteView.tsx` | The Workflows screen and its host data, loaded when the route opens. |

## Import rules

- Data and rules come from `@domain/*` and `@hooks/*`. Shared UI comes from the parent
  `src/components/` files.
- A route view must not be imported from a boot path, or the builder is back in the boot closure.
- No file here opens storage, reads `indexedDB`, imports `sql.js` or calls `useWorkspaceStore()`.
- Each view is loaded lazily by its matching route in `src/components/routes/`.

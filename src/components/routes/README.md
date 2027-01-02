# `src/components/routes/` — Route Table

The route table: one module per route. Each owns that route's `lazyNamedRoute` screen, its label and
the props the shell hands it, so adding a screen edits `routes/index.tsx` and never the boot-locked
files. Behaviour, wording, ids and test selectors stay the same.

## What this module is for

The single place the app's screens are registered: Admin, Bench, Breeding Lab, Client CRM, Species
Dashboard, Developer console, E-Legs, Economics & Yields, Feed Ledger, Genetics Lab, Growth &
Survival Lab, Herd Registry, Hide Module Helper, Home, Import / Export Hub, Personal Journal,
Judge's Notebook, Tasks, Shows & Events, Calendar, Species Memo, Pedigree Explorer, Prompts
Directory, Reports, Settings, Suggestions Backlog and Workflows. The shell mounts
`ROUTE_VIEWS[route].render(routeContext)`.

## Screens and buttons it owns

- `ROUTES`: the list of route ids.
- `ROUTE_VIEWS`: the total record of route views.
- `ROUTE_LABELS`: the human label for each route.
- `RouteRenderContext` and `RouteView`: the read-only contract every route module implements.

## Data owner

No data is owned here and no file opens storage or imports `sql.js`. Each route delegates to its
screen and its host data. The route table only registers; it does not fetch.

## Module id

No part inside this folder keeps its own module flag. Routes are always available; hiding a module
removes its route through the module hider, not through this table.

## Files

| File | Owns |
| --- | --- |
| `index.tsx` | `ROUTES`, the total `ROUTE_VIEWS` record and `ROUTE_LABELS`; the shell mounts `ROUTE_VIEWS[route].render(routeContext)`. |
| `types.ts` | `RouteRenderContext` and `RouteView`: the read-only contract every route module implements. |
| `admin.tsx` | The Admin route: module ownership, prompts and backlog entry points. |
| `bench.tsx` | The Bench route: fast sequential weights, BCS, trims and moves. |
| `breeding.tsx` | The Breeding Lab route: COI checks, Punnett predictions and births. |
| `calendar.tsx` | The Calendar route: shows, chores and breedings on one month, read-only, with Month and Agenda views. |
| `crm.tsx` | The Client CRM route: buyer contacts, waitlist matching and reservations. |
| `dashboard.tsx` | The Species Dashboard route: the active species' overview screen. |
| `development.tsx` | The developer console route: diagnostics, connectivity probes and dev tools. |
| `e-legs.tsx` | The E-Legs route: the leg ledger, judges, certificate numbers and certificate vault. |
| `economics.tsx` | The Economics & Yields route. |
| `feed.tsx` | The Feed Ledger route: purchases, lot tags and biosecurity purge. |
| `genetics.tsx` | The Genetics Lab route: carrier status, the coat sandbox and pairing outcomes. |
| `growth.tsx` | The Growth & Survival Lab route: comparative weight curves and litter survival charts. |
| `herd.tsx` | The Herd Registry route: animal list and animal pages. |
| `hider-helper.tsx` | The Hide Module Helper route: the module reference chart and live switch list. |
| `home.tsx` | The Home route: the multi-species workspace landing screen. |
| `importExport.tsx` | The Import / Export Hub route: backups, restores, sync and exporters. |
| `journal.tsx` | The Personal Journal route: date-organized notes with tags and ratings. |
| `judge.tsx` | The Judge's Notebook route: show schedule, bids and expenses. |
| `memo.tsx` | The Species Memo route: free-form per-species notes. |
| `pedigree.tsx` | The Pedigree Explorer route: the 3-8 generation ancestry tree. |
| `prompts.tsx` | The Prompts Directory route, reached from Admin. |
| `reports.tsx` | The Reports route: printable rosters and inventory summaries. |
| `settings.tsx` | The Settings route: preferences, storage defense, sync and diagnostics. |
| `shows.tsx` | The Shows & Events route: a species' show entries, placements, awards and E-Legs. |
| `suggestions.tsx` | The Suggestions Backlog route, reached from Admin. |
| `tasks.tsx` | The Tasks route: the species chore list with add, tick-off and delete. |
| `workflows.tsx` | The Admin Workflows route: the list of GitHub workflows, readable inside the app. |

## Import rules

- Data and rules come from `@domain/*` and `@hooks/*`. Shared UI comes from the parent
  `src/components/` files.
- Adding a screen edits `routes/index.tsx` and never the boot-locked files.
- No file here opens storage, reads `indexedDB`, imports `sql.js` or calls `useWorkspaceStore()`.
- Heavy props builders move to `routeViews/` so the boot chunk stays small.

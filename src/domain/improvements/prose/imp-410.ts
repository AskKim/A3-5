/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-410, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one entry: `loadImprovementsProse()` dynamic-imports the generated
 * `./index.ts` beside this file, so the ledger renders exactly what this module holds without
 * these strings riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_410: ImprovementProse = {
  summary:
    '`src/App.tsx` carried the whole route table: 23 `lazyNamedRoute` declarations, `ROUTE_LABELS`, `ROUTES` and every route’s JSX inside one 2,475-line shell, so every screen builder edited a boot-locked file and re-pinned `BOOT_ENTRY_LOCK_CHECKSUMS` in the same change. Each route now has a module in `src/components/routes/` — file name is the route id, and it owns the lazy import, the label and the props it renders with — while `routes/index.tsx` holds `ROUTES`, the total `ROUTE_VIEWS` record and `ROUTE_LABELS`, and the shell renders `ROUTE_VIEWS[route].render(routeContext)` inside its one existing error-boundary/Suspense pair. The shell builds a single read-only `RouteRenderContext` (store, snapshot, device capability, hub/health/docs openers, navigation) so a screen cannot reach shell state it does not own. The four app-level modals moved beside the shell in `ShellModals.tsx` because they are chrome, not routes. The hidden-omission parser no longer reads `src/App.tsx`: it reads the route folder, requires each module’s file name to match its declared `id`, and carries the importing module path for the stub rewrite, so a new screen is omittable the moment its module lands. `src/App.tsx` is 1,896 lines and names no screen; adding a route now edits `WorkspaceRoute`, one module and the two index records, and a screen builder never touches the boot lock.',
  userIntent:
    'Every new screen meant editing the shell that boots the app, which is the one file the repository asks agents not to change casually, and each of those edits needed a hash re-pin and a full gate run. A screen should be a file of its own, and the boot file should stop changing because a screen was added.',
  restorePlaybook: [
    'Add or move a screen only inside `src/components/routes/`: the module exports its `id`, label and `render`, and `routes/index.tsx` gains one row in `ROUTE_VIEWS` and `ROUTE_LABELS`. Do not move a `lazyNamedRoute` back into `src/App.tsx`.',
    '`npm run relock:boot` should report `src/App.tsx` as `ok` after a screen change. If it reports `CHANGED`, the screen work reached the boot file and the split was undone somewhere.',
    'The hidden-omission gate needs the route module’s `lazyNamedRoute` screen; a route module with no lazy screen fails the build with the module path, so a hidden screen can never quietly ship.',
  ],
};

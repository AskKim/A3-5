/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-264, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one frozen-part entry: `loadImprovementsProse()` dynamic-imports the
 * generated `./index.ts` beside this file, so the ledger renders the same words without them
 * riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_264: ImprovementProse = {
  summary: 'Adds `const ROUTES = { … } as const satisfies Record<WorkspaceRoute, WorkspaceRoute>` directly under `ROUTE_LABELS` and reads every navigation site through it, so route ids at runtime call sites in `src/App.tsx` fall 143 → 0; only the map definition and the two-branch `\'settings\' | \'development\'` type union still spell a name. Behaviour-neutral: `npx tsc --noEmit` passes and `npm run build` + `npm run verify:chunks` hold 106 chunks, 628 static edges, 25 cycles and the boot closure at 31 chunks / 1,189 KiB. `src/App.tsx` is boot-locked, so `BOOT_ENTRY_LOCK_CHECKSUMS` was regenerated in the same change.',
  userIntent: '`src/App.tsx` spelled each of the 18 screen ids as a bare string at every navigation site: 53 `setRoute(...)` calls, 56 `route ===`/`!==` comparisons, the keyboard-shortcut map, both navigation tables and three species shortcuts. A typo in any one of them type-checked into a screen that renders nothing, and nothing tied a route id to its label.',
  restorePlaybook: [
    '`ROUTES` is the only place `src/App.tsx` spells a route id. Adding a screen means adding it to `WorkspaceRoute`, `ROUTE_LABELS` and `ROUTES`, then using `ROUTES.<name>` everywhere else.',
    'The `satisfies Record<WorkspaceRoute, WorkspaceRoute>` clause is the guard: it fails the typecheck when a route is missing from the map, so do not loosen it to `Record<string, string>`.',
    '`src/App.tsx` is boot-locked — regenerate its SHA-256 in `BOOT_ENTRY_LOCK_CHECKSUMS` in the same change and re-run `npm run build && npm run verify:chunks`, because it sits in the boot closure.',
  ],
};

/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The five small "keep this in step" effects — theme colours, calendar
 * connection, outbox list, diagnostic route and the self-clearing banner — now live in one module
 * instead of being scattered through the giant store hook.
 * PART 2 — FOR AI / DEVELOPERS: IMP-324, allocated from `claims/IMP-324.json` (claimToken below).
 * Registered through `./index.ts`; do not move it into a `registry-part-0N.ts` file.
 */
import type { ImprovementEntry } from '../types';

export const IMP_324: ImprovementEntry = {
  id: 'IMP-324',
  claimToken: '0843470f-d20d-4d28-90e2-4e7d0680e508',
  title: 'The Shell Effects Leave the Store Together',
  category: 'workflow-polish',
  release: 'alpha-3',
  source: 'session',
  decidedOn: '2026-11-30',
  status: 'active',
  userIntent:
    'Batch 2 of the Q7 workspace-store split: the effects left after the reload and idle extractions were each a dozen lines, so the useful unit is all five together — one hook, one gate run, one commit.',
  summary:
    'Moves the route-to-diagnostic-log effect, the Google Calendar auth listener, the route-gated sync-outbox hydration, the theme class/CSS-variable application and the five-second status auto-clear into `src/hooks/workspaceStore/useWorkspaceShellEffects.ts`. Both gates that a refactor can silently invert are now named functions with tests: `shouldTrackGoogleCalendar` (only `google_calendar` starts the client; `offline_ics` and `external_app_or_ics` clear the connection and never import it) and `usesSyncOperationsRoute` (only `dashboard` and `importExport` hydrate the outbox; every other route releases it). `useWorkspaceStore.ts` goes 1,860 to 1,790 lines. The effect bodies are unchanged apart from reading the two predicates.',
  files: [
    'src/hooks/workspaceStore/useWorkspaceShellEffects.ts',
    'src/hooks/__tests__/workspaceShellEffects.test.tsx',
    'src/hooks/useWorkspaceStore.ts',
    'src/hooks/workspaceStore/README.md',
    'src/domain/improvements/claims/IMP-324.json',
    'MODULES.md',
    'IMPROVEMENTS.md',
  ],
  invariants: [
    {
      filePath: 'src/hooks/workspaceStore/useWorkspaceShellEffects.ts',
      requiredSubstrings: [
        'export function shouldTrackGoogleCalendar',
        'export function usesSyncOperationsRoute',
        'useWorkspaceShellEffects',
      ],
      rationale:
        'The two predicates are the whole policy of this file; inlining them back into the effects is how the calendar client gets loaded in ICS mode or the outbox stays resident on the herd screens.',
    },
    {
      filePath: 'src/hooks/__tests__/workspaceShellEffects.test.tsx',
      requiredSubstrings: [
        'never imports the calendar client in ics mode',
        'releases a loaded outbox on a route that does not render it',
      ],
      rationale:
        'These two cases are the only guard against the two regressions the extraction can cause; the rest of the file is arithmetic.',
    },
    {
      filePath: 'src/hooks/useWorkspaceStore.ts',
      requiredSubstrings: ['useWorkspaceShellEffects({'],
      rationale:
        'The store must hand the hook its setters and refs; a second copy of any of these effects in the store would fight the hook for the same document and route state.',
    },
  ],
  restorePlaybook: [
    'Keep the calendar client on a dynamic import inside the effect: a static import puts the Google client in the boot bundle for users who never enable it.',
    'Keep the outbox release path setting `syncOperationsHydratedRef.current = false` before clearing state, so a late load cannot repopulate a route that no longer shows it.',
    'Keep the theme effect writing both the `dark` class and the resolved variables; the CSS reads the variables and only the class switches the palette.',
  ],
};

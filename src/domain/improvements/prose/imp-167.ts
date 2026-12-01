/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-167, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one frozen-part entry: `loadImprovementsProse()` dynamic-imports the
 * generated `./index.ts` beside this file, so the ledger renders the same words without them
 * riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_167: ImprovementProse = {
  summary: 'Adds `src/components/__tests__/weatherDrawer.render.test.tsx`, which mounts the real `BreedingCalendarPanel` with weather enabled at 44.5/-72.9 and a fresh cached bundle seeded in `localStorage`. One test proves the cached strip renders on mount (`Copper Creek`, `Clear Sky · 0%`, `Overcast · 99%`) with `fetch` never called; the other stubs `fetch` to reject with the browser `TypeError`, clicks Refresh, and asserts the plain connection copy appears, the raw `Failed to fetch` string does not, and both cached day lines are still on screen with unchanged text.',
  userIntent: 'IMP-166 fixed the copy in the storage layer and pinned it there, but nothing checked that the drawer actually renders that message or that the cached days survive the failure — a component change could have dropped either promise while the storage test still passed.',
  restorePlaybook: [
    'Seed `pedigree.weatherForecast.cache.v1` with a `fetchedAtIso` of now; that keeps the mount effect from fetching and makes the rendered days deterministic.',
    'Scope day assertions to the strip line (`Clear Sky · 0%`) — the selected-day details also print the label, so a bare label query matches twice.',
    'Build settings from `buildFullPredefinedSampleSnapshot().settings` and override only `weatherForecast`; BarnSettings has too many required fields to hand-write.',
  ],
};

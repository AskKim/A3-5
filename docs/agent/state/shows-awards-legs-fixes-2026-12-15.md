SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Fix the Shows, awards and legs walk defects (2026-12-15)

**Last-Edited Timestamp:** 2026-12-15

## PART 1 — FOR HUMANS

Findings 1–7 of the
[`KEEPER_WALK_SHOWS_AWARDS_AND_LEGS_2026-12-15.md`](../findings/KEEPER_WALK_SHOWS_AWARDS_AND_LEGS_2026-12-15.md)
walk are fixed in code commit `56b6e153e` on branch
`freebuff/3ab91901d2d3ffaa507fc8a0`, merged with `origin/main` `41338ace9` and then `ad351e1b0` before landing, and landed
on `main` as `cdc3c0287`. Each fix started with a test that failed first. Findings 8, 9, 10, 11 and 14 were left
untouched as briefed.

1. **Deleting a show asks once and names what would go.** The control now says `Remove` and,
   when the show holds a placement, award, judge, judge note, leg, certificate, certificate
   number, points entry or show note, one plain sentence appears on the card naming each count
   and ends `keep the show instead.` A show with no results still deletes in one press.
2. **One switch opens E-Legs from the Herd.** `e-legs` now owns both the E-Legs screen and the
   Herd `E-Legs` button. The separate `leg-entry` stub is retired, and with only `e-legs`
   switched on (Shows still off) the Herd showed the button and it opened E-Legs.
3. **One logged leg counts once.** `Log a leg` stores its care-log entry and no longer
   increments `Animal.legsCount`; the single count rule `computeAnimalShowSummary` reads the
   stored leg alongside show legs. A show result leg plus the same leg and date logged in
   E-Legs stayed `1/3 legs to GC (1 judge)`, not `2/3`.
4. **Grand Champion # and GC Eligible need a recorded show with a judge.** A newly typed
   `Grand Champion #` shows `Record a show with a judge before adding a Grand Champion
   number.` beside the field; changing `Show Legs Won` to `3` or more shows `Record a show with
   a judge before claiming GC Eligible.` beside the field, with `aria-invalid` and Save refused.
   Unchanged imported values still save when another field is edited, and a recorded show with
   a judge allows the value.
5. **Add certificate only offers shows the animal is entered in.** The picker lists only those
   shows; an animal in no show sees a disabled button and `Enter this animal in a show before
   adding a certificate.` Saving never adds the animal to a show string.
6. **Shows and E-Legs have their own addresses.** Navigating writes `/shows/` and `/e-legs/`;
   both paths survive a reload. They are listed with copy in the deep-link allowlist, route
   head metadata, prerender copy, sitemap, Android mirror and reflow readers.
7. **Results on a future show date are refused beside Event Date.** `Results cannot be saved for
   a show dated after today.` appears beside the field and Save refuses; an upcoming show with
   no results still saves.

### Follow-up: stale delete test (2026-12-15)

The landing CI found `componentsRoutesAndPanelsTailResiduals.test.tsx` still expected
`Remove Spring ARBA Show` to call `onDeleteShow('s1')` on a show that holds results, awards,
legs, a certificate and notes. The screen correctly refuses that delete now. Test commit
`35c22ad4a` asserts the inline refusal alert and that `onDeleteShow` is not called. Focused file:
1 failed / 11 passed before, 12 passed after. Full `bun run test` on the branch tip: 8019 passed
and 1 failed (`photoHydrationAndWorker.test.ts:1033`, owned by another chat and not touched).

### What I checked

- `npx tsc --noEmit` — exit 0.
- `npm run build` — exit 0 on the merged tree.
- `npm run verify:chunks` — PASS on the keeper build at base `/`: 108 chunks, 622 static
  edges, 0 distinct cycles; largest code chunk 372 KiB (`index-CPv3Gf_m.js`); precache 128
  entries / 4422 KiB; boot 25 chunks / 1205 KiB. Budgets and ceilings were not changed.
- `npm run verify:gates` — PASS after regenerating `KNOWLEDGE_BASE.md`,
  `docs/agent/rules/AGENT_READING_MAP.md` and refreshing the rules receipt.
- Focused tests on the merged tree: 215 passed across 16 files. Red first: findings 1–5 and 7
gave 13 failed / 72 passed across 8 files; finding 6 gave 4 failed tests before the allowlist
and route work. The merge brought main's new `growth`-follows-`breeding` gate; the pre-existing
`keeps its neighbours` case now keeps `breeding` on while hiding `healthReference` so its
Growth Chart assertion still holds, and the conflict in `docs/README.md` kept both index rows
and in `AnimalEditorModal.tsx` kept main's `shows`/`e-legs` gating beside the refusal alert.
- Browser look on the local dev server at 390 × 844 and 1280 × 900 with sandbox overrides
  `shows` and `e-legs` active: Shows delete refusal, future-date result refusal beside Event
  Date, Herd E-Legs door with only `e-legs` active, `/shows/` and `/e-legs/` address bar and
  reload, E-Legs certificate guard for an unentered animal, only entered shows in the upload
  picker, one leg counted once at `1/3`, and both animal-editor refusals beside their fields.

### Screenshots (390 × 844 and 1280 × 900)

Under [`docs/agent/state/shows-awards-legs-fixes-2026-12-15/`](./shows-awards-legs-fixes-2026-12-15/):

- Shows delete refusal: `390-shows-delete-refusal.png`,
  `1280-shows-delete-refusal.png`
- Show results refused on a future date: `390-shows-future-results-refusal.png`,
  `1280-shows-future-results-refusal.png`
- Herd E-Legs door with `e-legs` on: `390-herd-elegs-door.png`,
  `1280-herd-elegs-door.png`
- E-Legs only offers the entered show: `390-elegs-entered-only-show.png`,
  `1280-elegs-entered-only-show.png`
- E-Legs certificate refusal for an unentered animal:
  `390-elegs-no-show-refusal.png`, `1280-elegs-no-show-refusal.png`
- E-Legs one leg counted once: `390-elegs-one-leg-counted-once.png`,
  `1280-elegs-one-leg-counted-once.png`
- Animal editor GC refusal: `390-animal-editor-gc-refusal.png`,
  `1280-animal-editor-gc-refusal.png`
- Animal editor Show Legs Won refusal: `390-animal-editor-legs-refusal.png`,
  `1280-animal-editor-legs-refusal.png`

### What this does not prove

- A real phone, screen reader, another browser or another species.
- Findings 8–11 and 14; they were not part of this pass.
- A data migration; none was made or needed. The retired `leg-entry` stub is not a data table,
  and existing `Animal.legsCount` values were not rewritten.
- That the show-result write path stops maintaining the imported count: it still applies its
  own show-leg delta; this fix stops the care-log path adding to that same field so the one
  recorded leg is not counted twice.

## PART 2 — FOR AI / DEVELOPERS

- **Chat, branch and commits:** chat `3ab91901d2d3ffaa507fc8a0`, branch
  `freebuff/3ab91901d2d3ffaa507fc8a0`, started from `origin/main` `06bf1ac09`; code commit
  `56b6e153e`; docs commit follows on the branch and rides the merge commit with the wire
  entry and `docs/agent/team/LANDED.md` line.
- **Done:** implemented findings 1–7 red-first; generated ledgers and rules receipt refreshed;
  screenshots at 390 × 844 and 1280 × 900 inspected; findings rows marked with the code commit
  and proof; this state page indexed in `docs/README.md`; landed on `main` as `cdc3c0287`
  from queue `queue-1797347156850-b457ee2` at `b457ee23e`.
- **In flight:** follow-up test refresh `35c22ad4a` and this page's record ride the next landing
  through the Merge Train; no app code or gate changed.
- **Waits on whom:** the Merge Train and its post-merge CI. Kim's soft decision rows remain
  open in `src/domain/humanAttentionRegister.ts`: `decision-shows-delete-confirm`,
  `decision-shows-legs-count-rule`, `decision-shows-gc-eligibility-and-copy`,
  `decision-shows-elegs-door-and-certificate-entry`, `decision-shows-module-routes-address`,
  `decision-shows-identity-field-placement`. Nothing in this pass blocks on a person.
- **Files touched (code commit `56b6e153e`):** `src/components/speciesDashboard/SpeciesShowsList.tsx`,
  `src/components/ShowsScreen.tsx`,
  `src/components/speciesDashboard/SpeciesShowFieldsGrid.tsx`,
  `src/components/AnimalEditorModal.tsx`, `src/components/herd/HerdOverlays.tsx`,
  `src/components/HerdScreen.tsx`, `src/components/herd/LegEntryButton.tsx`,
  `src/components/ELegsScreen.tsx`, `src/domain/showResults.ts`,
  `src/domain/models/animalEditorGuards.ts`,
  `src/hooks/workspaceStore/useCareLogActions.ts`, `src/app/moduleHiderIds.ts`,
  `src/app/adminModuleReference.ts`, `src/app/moduleChangelog.ts`,
  `src/app/moduleCrosstalk.ts`, `src/domain/deepLinkRoutes.ts`,
  `src/app/routeHeadMetadata.ts`, `scripts/prerender.ts`,
  `scripts/verify-reflow.ts`, `scripts/verify-reflow-browser.ts`, `public/sitemap.xml`,
  `android-wrapper/app/src/main/java/org/askkim/pedigree/wrapper/MainActivity.kt`,
  `src/domain/humanAttentionRegister.ts`, the 16 changed test files, and generated/updated
  `KNOWLEDGE_BASE.md`, `docs/agent/rules/AGENT_READING_MAP.md`,
  `docs/agent/rules/MODULE_FIELD_HOMES.md`, `docs/agent/state/MODULE_KEEP_OFF.md` and
  `src/components/README.md`. Docs commit adds this page, its screenshot folder, the README
  index row and the marked findings rows.
- **Implementation anchors:**
  - Finding 1: `showDeleteLossMessage` and the local `deleteBlocked` alert in
    `SpeciesShowsList.tsx`; `onDeleteShow(s.id)` remains the empty-show path.
  - Finding 2: `e-legs` owns `MODULE_MOUNTED_PANELS['e-legs']` and
    `ModuleOwned moduleId="e-legs"` in `HerdScreen.tsx`; `leg-entry` removed from
    `CONTENT_MODULE_IDS`, `MODULE_STATUS`, panels, Admin reference, changelog and crosstalk;
    `routeDoors.test.ts` `gatedBy: 'e-legs'`.
  - Finding 3: `useCareLogActions.ts` saves only a CareLog when no weight is present and
    never writes `Animal.legsCount`; `computeAnimalShowSummary` remains the count rule.
  - Finding 4: `GRAND_CHAMPION_NEEDS_SHOW_MESSAGE`, `GC_ELIGIBLE_NEEDS_SHOW_MESSAGE`,
    `grandChampionEntryMessage`, `showLegsEntryMessage`; `hasShowWithJudgeResult` in
    `showResults.ts`; `AnimalEditorModal` takes optional `animalShows` (default `[]`) and
    checks changed-from-initial values only.
  - Finding 5: `enteredShowsFor` in `ELegsScreen.tsx` filters `uploadShows` and the initial
    `uploadShowId`; `enteredAnimalIds` is passed through unchanged on save.
  - Finding 6: `shows` and `e-legs` inserted after `tasks` in `DEEP_LINKABLE_ROUTE_NAMES`;
    `ROUTE_DESCRIPTIONS`, `PRERENDERED_PAGE_COPY`, `ROUTE_LABELS`, `public/sitemap.xml`,
    `SWEPT_ROUTES` and `MainActivity.kt` mirrored; quoted route keys (`'e-legs'`) now read
    by `verify-reflow.ts` and `verify-reflow-browser.ts`.
  - Finding 7: `SHOW_RESULTS_FUTURE_DATE_MESSAGE` and `showResultsAfterTodayMessage` in
    `showResults.ts`; `validateShowDraft` refuses only when clean results are non-empty;
    `SpeciesShowFieldsGrid` takes optional `showDateError`.
- **Proof commands:** focused run was
  `npx vitest run <16 changed test files>` (red first 13 failed / 72 passed across 8 files
  for findings 1–5,7 and 4 failing tests for finding 6; green 215 passed across 16 files on
  the merged tree (`origin/main` `41338ace9`, then `ad351e1b0`); landed `cdc3c0287`); `npx tsc --noEmit` exit 0; `npm run build`
  exit 0; `npm run verify:chunks` PASS on the keeper build at base `/` (108 chunks, 622
  edges, 0 cycles, largest code chunk 372 KiB, precache 128 entries / 4422 KiB, boot 25
  chunks / 1205 KiB); `npm run verify:gates` PASS; landed tip `cdc3c0287` on `main`.
- **Next exact step:** merge `origin/main` and queue this docs-only landed-tip update; no
  further code step remains for findings 1–7.

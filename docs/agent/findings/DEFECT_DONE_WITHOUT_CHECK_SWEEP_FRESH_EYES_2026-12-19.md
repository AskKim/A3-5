SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Done-without-check sweep — fresh eyes (2026-12-19)

**Last-Edited Timestamp:** 2026-12-19

## PART 1 — FOR HUMANS

- **Chat and base:** shape 19 look job on fresh `origin/main`
  `896f91399369e658b3acbafcc74759bdabe987d5` (fetched 2026-12-19). Shape 19 in
  `AskKim/buffy` `agent/IDLE_WORK_SHAPES.md` says: "The defect list swept for anything marked done
  without a check. Done when each one says whether a keeper could still hit it."
- **Defect list read:** `src/domain/humanAttentionRegister.ts` and the repo's short defect list
  [FRIEND_READY_FLOOR.md](../state/FRIEND_READY_FLOOR.md) with every defect/state page it links:
  [audit-tail-2026-12-15.md](https://github.com/AskKim/buffy/blob/main/agent/archive/state/audit-tail-2026-12-15.md),
  [bcs-old-scores-2026-12-15.md](https://github.com/AskKim/buffy/blob/main/agent/archive/state/bcs-old-scores-2026-12-15.md),
  [device-words-and-memo-2026-12-15.md](https://github.com/AskKim/buffy/blob/main/agent/archive/state/device-words-and-memo-2026-12-15.md),
  [first-screen-crowding-2026-12-15.md](https://github.com/AskKim/buffy/blob/main/agent/archive/state/first-screen-crowding-2026-12-15.md),
  [fix-backup-directions-2026-12-14.md](https://github.com/AskKim/buffy/blob/main/agent/archive/state/fix-backup-directions-2026-12-14.md),
  [herd-age-filter-exclusive-2026-12-15.md](https://github.com/AskKim/buffy/blob/main/agent/archive/state/herd-age-filter-exclusive-2026-12-15.md),
  [home-first-screen-2026-12-15.md](https://github.com/AskKim/buffy/blob/main/agent/archive/state/home-first-screen-2026-12-15.md) and
  [release-walk-at-tip-2026-12-15.md](https://github.com/AskKim/buffy/blob/main/agent/archive/state/release-walk-at-tip-2026-12-15.md), plus the two
  restore-prompt pages it names:
  [fix-restore-prompt-stale-count.md](https://github.com/AskKim/buffy/blob/main/agent/archive/state/fix-restore-prompt-stale-count.md) and
  [fix-restore-prompt-marker-only-2026-12-15.md](https://github.com/AskKim/buffy/blob/main/agent/archive/state/fix-restore-prompt-marker-only-2026-12-15.md).
  No page titled "defect index" exists in the repo; `FRIEND_READY_FLOOR.md` is the short list of
  defects and links these pages.
- **Register:** `HUMAN_REGISTER_ITEMS` has 67 items and all 67 are open
  (`HUMAN_REGISTER_OPEN_ITEMS`); none is marked done or fixed. Four open rows name defects or
  gate changes and stay out of the sweep because they are open: `decision-offline-outbox-drain-or-stop`
  (`QUEUE-STALE-1`, `QUEUE-STALE-2`, `QUEUE-UI-3`, "no code changed"),
  `decision-offline-switch-stops-updates` (`OFFLINE-BUILD-UPDATE-ON-1`,
  `OFFLINE-STALE-FRESH-RELOAD-ON-1`, "no code changed"), `device-calendar-final-check`
  (`CAL-BRED-DUE-1` landed at merge `7e4106c74`, but the full 469-event import still waits) and
  `decision-soft-404-gate-direction` (an open direction choice).
- **FLOOR counts:** 32 rows — 29 **CLOSED** (10 musts M1–M10 and 19 can-waits C1–C8, C10, C12–C18,
  C20–C22), 1 open (C11), 2 moot while hidden (C9, C19). M10 and C12 are the same ARBA wording
  defect.
- **Further fixed items in the linked pages (not FLOOR rows):** backup refusal reason sentences
  (`25880e461`), the delete-confirmation `Hub → Backups` path (`193f8cb68`), `CLOCK-WORD-DEVICE-1`
  (`451587a24`), the restore-prompt stale count (`1be8715ff`) and the marker-only recovery card
  (`693e09841`).
- **Result:** 34 done/fixed entries swept (29 closed FLOOR rows plus the 5 linked-page items):
  - **No check for the fixed symptom: 1 entry — M5.** Its phone-width 404 viewport meta has no test
    or gate that reads it; the other half, the base-path links, is checked by
    `verify:site-identity` (PASS). No other entry lacks a check.
  - **No keeper can still hit any swept entry today** on `896f91399`: every check below passes, the
    source has each fix, and the recorded browser numbers are on the linked records. This look job
    did not do a new browser walk; it checked source, tests, gates and the recorded measurements.
  - **No fix commit:** M6 and M7 (browser proofs only), C7 (stale, not a code defect) and C14
    (working as intended).

### The one entry with no check: M5, the 404 page at phone width

- **What was marked done:** M5 says the 404 page laid out at 980 px at phone width and its links
  pointed at `/Pedigree/…` while the build serves at `/`. It is marked **CLOSED** by `2ad0df8db`:
  "the page carries a viewport meta and follows Vite's resolved base (`%SITE_BASE%`)".
- **What is checked:** the link half is checked by `npm run verify:site-identity` (PASS: 10
  canonicals, 10 sitemap URLs, robots.txt and the 404.html redirect all agree on
  `https://askkim.github.io/`, base `/`). `scripts/verify-site-identity.ts` checks that every
  404 redirect target is the build base.
- **What has no check:** no test or gate reads `public/404.html` for
  `<meta name="viewport" content="width=device-width, initial-scale=1">`. A search of tests and
  scripts for viewport meta finds only `src/engine/render/__tests__/htmlDocument.test.ts`. The M5
  row has no gate name and no recorded width measurement; its fix commit changed the meta without
  adding a check for it. A later change that dropped the meta would pass every check.
- **Can a keeper still hit it today? No.** On `896f91399`, `public/404.html:3` carries
  `<meta name="viewport" content="width=device-width, initial-scale=1">`, and every link uses
  `%SITE_BASE%`. This look job did not open the 404 page in a browser. If it came back, the screen
  would be the 404 document at any wrong address; steps to try it: open `/no-such-page` at 390 px.
  The current source has the phone-width meta, so the old 980 px layout does not reproduce there.

### Every done/fixed entry

| Entry | Fix commit on main | Check found (test / gate / recorded measured number) | Keeper can hit today? |
| --- | --- | --- | --- |
| M1 kit as a parent | `2ad0df8db` | Test `breedingScreen.deep.render.test.tsx` › `keeps a kit and a too-young animal out of both parent pickers` | No |
| M2 COI wording | `8f652c051` | Tests `animalProfileView.render.test.tsx` › `reads the exact one-parent-missing sentence at 390px phone width` and `reads the exact no-parents-recorded sentence at 390px phone width`; recorded at 390 and 1280 px | No |
| M3 hidden acquisition cost | `18e46672d` | Test `hiddenModuleFieldHomes.render.test.tsx` (2 of 3 cases failed before; now 3 pass) | No |
| M4 Tasks/Shows/E-Legs dead ends | `05e4a3b15`, `cc1c9ad12`, `56b6e153e` | Gate `verify:hidden-omission` PASS (16 hidden screens absent; 127/133 precache entries, 107/112 chunks); tests `hiddenOmissionPages.test.ts`; recorded at 390 and 1280 px | No |
| M5 404 phone layout | `2ad0df8db` | **No check for the viewport meta** (see above); link/base half gate `verify:site-identity` PASS; no recorded width | No |
| M6 restore backup | none — proof-only row | Recorded measured number: 390 and 1280 px restore of the 293-animal `.ZIP`, toast `Restored 293 animals & 1 photo from ZIP backup.`, workspace back to `293 animals · 3 breedings` | No |
| M7 offline reload | none — proof-only row | Recorded measured number: offline reload at 390 and 1280 px, `/herd/` showed `Active (11)`, `Archived (282)` | No |
| M8 first screen after setup | `b0d9ea3dc` | Recorded measured number: first-animal button y 219 at 390 and y 195 at 1280; test `homeSpeciesScreenFlows.render.test.tsx` › `heads the first-animal card without repeating the button words` | No |
| M9 parent fields hidden | `c822702f4` | Recorded measured number: `Parents` heading y 1061 at 390 and y 554 at 1280 with 0 of 2 details groups opened | No |
| M10 ARBA red card wording | `a9994c64f`, `c493b5015` | Tests `pedigreeScreenModes.render.test.tsx:381,433` and `pedigreeExplorer.render.test.tsx:558` assert `Not eligible for ARBA show registration yet — …`; recorded at 390 (y 647) and 1280 (y 371), `role="status"`, no `workspace-danger` | No |
| C1 first herd row far down | `ae70a828d`, `2ef67af49` (merge `a081c803f`) | Recorded measured number: first row 398–507 at 390 × 844, bottom bar at 788 (281 px gap); tests `activeSpeciesSwitcher.render.test.tsx` › `keeps the label and the select on one row at phone width so the screen below starts higher (C1)` and `herdScreenBulkAndFilters.render.test.tsx` › `compacts the spacing above the list at phone width so the first animal row clears the bottom bar` | No |
| C2 sex/age filter wording | `c79eb9eda`, `0f209f9a5`, `adc939376` | Tests `herdScreenBulkAndFilters.render.test.tsx` › `uses compact sex and age dropdowns, defaults to All and Adults, and removes the Flags label` and `keeps the three dropdowns in one compact block and the age choices add up to Active`; recorded compact selects at 390 and 1280 px | No |
| C3 `Juniors (0)` wraps | `0f209f9a5`, `adc939376` | Same two compact-filter tests plus `herdSelectors.test.ts` › `puts every scoped animal in one age chip, and the age chips add up to the scope`; recorded at 390 and 1280 px | No |
| C4 two add doors on empty herd | `689b7bbd1` (merge `020c15f5e`) | Test `herdScreenBulkAndFilters.render.test.tsx` › `keeps one add door on an empty herd: no toolbar Add button beside Register First` (failed before, passes after); recorded at 390 and 1280 px (`Register First Rabbit` y 695 / 509; `Add Rabbit` 0) | No |
| C5 dashboard Register First stops | `d1378667a` (merge `5058efa40`) | Test `speciesDashboardHub.render.test.tsx` › `asks the herd for the add form before it opens the herd` (failed before, passes after); recorded: opened `Add Rabbit Record` at 390 and 1280 px | No |
| C6 Economics sentence | `5467b1eb8` | Test `breedingScreen.deep.render.test.tsx` pairing-logger case asserts `screen.queryByText(/Economics module/)` is null with economics hidden (passes); source sentence removed | No |
| C7 kindling date quick buttons | none — stale, not a code defect | Test `breedingScreenResiduals.render.test.tsx:260-294` expects the milestone card absent; card is behind hidden `growth` | No |
| C8 record facts far down | `af8029573`, `2ef67af49` | Test `animalProfileView.render.test.tsx` › `keeps Back and the two record moves on one 44 px row above the identifying facts`; recorded 390/1280 name y 301 → 227 and facts y 281 → 209 at 390, name y 261 / facts y 241 at 1280 | No |
| C10 show-leg button unclear | `f57495f1a`, `14598d3bf` | Tests `herdRegistry.render.test.tsx` saved/refused/missing-breed/double-tap cases and `animalProfileView.render.test.tsx` gating cases; recorded at 390 × 844 and 1280 px (count 1 → 2, notice beside button) | No |
| C12 ARBA red card (same as M10) | `a9994c64f`, `c493b5015` | See M10 | No |
| C13 backup banner wrong direction | `25880e461` | Test `backupStatus.test.ts` › `sends a keeper to the Import/Export for the .ZIP button, not to Settings`; recorded at 390 px banner and hub | No |
| C14 Developer launcher does nothing | none — working as intended | Recorded measured number in `audit-tail` (390 and 1280 px coordinates) and release walk step 7: Settings → Developer → Open All Sections → Enable Manual Offline Mode; wired at `SettingsOverviewPanel.tsx:225-235` | No |
| C15 species picker over setup | `293b5d681` (merge `a7a5843b1`) | Test `shellModals.render.test.tsx` › `keeps the species picker off the Getting Started screen (C15)`; recorded at 390 and 1280 px: 0 dialogs, 0 text | No |
| C16 first-run device card jargon | `2ad0df8db` | Tests `DeviceCapabilityCard.test.tsx` › `starts a phone Home visit with what the check found, not just "A phone"` and `shows the new plain tier names and keeps the machinery words off the card` | No |
| C17 marketing before livestock | `0aaa0863d` | Tests `homeSpeciesScreenFlows.render.test.tsx` › `puts page title, notices, species card and Add Species in reading order at ${width} width` (red-first: expected 8 < 6 at 1280) and `keeps the empty livestock area before Add Species when no species exist`; recorded livestock y 449 at 390 and y 843 at 1280 before marketing | No |
| C18 memo backup note | `451587a24` | Test `speciesMemoScreenFlows.render.test.tsx` › `puts the one-line memo before the short backup note and offers the Import/Export door`; red-first 3 files 4 failed / 26 passed, then 30/30 green; recorded 390 and 1280 px (editor raised 77 / 57 px) | No |
| C20 two body-condition scales | `a625acb27` | Red-first tests `benchScreenFlows.render.test.tsx` and `herdRegistry.render.test.tsx` (one 1–9 scale, 9 presets); recorded at 390 × 844 and 1280 × 900 | No |
| C21 desktop top-bar links | `c29e01f9a`, `552e2bc1d` | Test `navBars.render.test.tsx:45` › `gives desktop keepers top-bar doors to Bench and Memo... (C21)`; recorded 1280: `Bench` x 628, `Memo` x 855; Import/Export left out by choice | No |
| C22 old BCS scores wrong scale | `09ee0df91` | Red-first tests in `herdRegistry.render.test.tsx`, `benchScreenFlows.render.test.tsx`, `bench.test.ts`, `reportGenerators.test.ts`, `bcsOldScores.test.ts`, `snapshotRestoreRoundTrip.test.ts`, `schemaMigrations.test.ts` and `careAndBreedingWritesResiduals.test.ts`; recorded 390 × 844 and 1280 × 900 (old 3 → 3/5, new 7 → 7/9, reload persists) | No |
| Backup refusal reason sentences (linked page) | `25880e461` | Gate `verify:import-plain-sentences` (runs `importRestorePlainSentences.test.tsx`, 12 cases); recorded before/after at 390 px | No |
| Delete confirmation `Hub → Backups` (linked page) | `193f8cb68` | Tests `animalsCrud.test.ts`, `animalsCrudResiduals.test.ts` and `animalEditorModal.render.test.tsx:223` assert `Backups: Hub → System Backup.`; passes | No |
| `CLOCK-WORD-DEVICE-1` (linked page) | `451587a24` | Tests `clockWarningWords.test.ts` › `names the real skew number in the title` and `says the edits are safe and points at this device date and time setting`, plus `adminBuildStamp.updateCheck.test.tsx` and `speciesMemoScreenFlows.render.test.tsx`; red-first 4 failed / 26 passed, then 30/30 green; recorded 390 and 1280 px | No |
| Restore-prompt stale count (linked page) | `1be8715ff` (state page records landing at `a9380b8df`) | Current test `tierARecoveryAndEditor.render.test.tsx` › `does not claim the herd was cleared or count records when only the old marker survived` (covers no `prior records` / `20000`; `1be8715ff`'s test was renamed and extended by the marker-only fix), plus existing `offers the surviving OPFS backup with its record count`; recorded look at 390 and 1280 px in the release walk | No |
| Marker-only recovery card (linked page) | `693e09841` | Same `tierARecoveryAndEditor.render.test.tsx` marker-only case (red-first 1 failed / 25 skipped; green 7 suites / 113 tests); recorded fresh look at 390 and 1280 px | No |

### Checks that the record did not name

Several closed rows name no check in `FRIEND_READY_FLOOR.md` but have one now: C6 has the absence
assertion in `breedingScreen.deep.render.test.tsx`; C16 has the plain-tier test in
`DeviceCapabilityCard.test.tsx`; C2/C3 have the compact-filter tests; M2 has the exact-sentence tests
in `animalProfileView.render.test.tsx`; C17 has the ordering tests in
`homeSpeciesScreenFlows.render.test.tsx`; C18 has the memo-order test in
`speciesMemoScreenFlows.render.test.tsx`; and the restore-prompt count and marker-only fixes share
the current marker-only test in `tierARecoveryAndEditor.render.test.tsx`. M5 is the only closed
entry whose fixed symptom still has no test, gate or recorded width.

### What is left out

- **C11** is open, not done or fixed.
- **C9 and C19** are moot while `wool` and `growth` are hidden, not done or fixed; hidden omission
  is checked by `verify:hidden-omission`.
- The register's open defect rows named above are open, not done or fixed; they stay in the
  register for Kim.
- This is a look job: no defect row, code, plan or target page was changed.

## PART 2 — FOR AI / DEVELOPERS

- **Base:** `origin/main` `896f91399369e658b3acbafcc74759bdabe987d5`, fetched 2026-12-19; working
  branch `freebuff/76ea3e02d5a6ef96ebe83198`.
- **Method:** read the register and all eight linked pages; for every row marked **CLOSED**, Fixed
  or done, checked that each fix commit is an ancestor of the base (`git merge-base --is-ancestor`),
  then looked for a test, gate or recorded measured number that pins the fixed behaviour. Ran the
  cited tests and focused gates on this tree. Browser measurements are quoted from the linked
  records; this job did not open a browser.
- **Register check:** `npx tsx -e "import { HUMAN_REGISTER_ITEMS, HUMAN_REGISTER_OPEN_ITEMS } from
  './src/domain/humanAttentionRegister.ts'; …"` printed `items=67 open=67`.
- **Focused tests:** 32 Vitest files passed, 650 tests passed (exit 0), covering the cited test
  files and both restore-card cases.
- **Gates run:** `npm run verify:hidden-omission` PASS (16 hidden screens absent; 127/133 precache
  entries, 107/112 chunks); `npm run verify:site-identity` PASS (10 canonicals, 10 sitemap URLs,
  robots.txt and 404.html redirect agree on base `/`).
- **No-check detail:** no test or `scripts/` check reads `public/404.html` for a viewport meta;
  `rg` hits for `width=device-width` / viewport meta are only `htmlDocument.test.ts`. The M5 state
  cell names no gate and no width, so `FRIEND_READY_FLOOR.md` § *How a floor row is proved* is not
  met for the viewport half. `public/404.html:3` currently has
  `<meta name="viewport" content="width=device-width, initial-scale=1">`; `%SITE_BASE%` links are
  gate-checked.
- **Checks for this pass:** on this branch, `npm run audit:docs -- --check` PASS (4,996 files scanned,
  72 READMEs, 0 findings); `npm run verify:agent-doc-links` PASS (3,348 Markdown links across
  647 files, 140 fragments); `npm run verify:wire` PASS (7 author files, 688 entries, newest
  2026-12-19 05:59 CST by chats); `npm run verify:wire-index` PASS (INDEX matches 688 entries);
  `npm run verify:gates` PASS (every gate in this half green; coverage floor not run by that
  command); `git diff --check` clean. The findings page is linked from the Read this first table in
  [docs/README.md](../../README.md) and the findings table in
  [docs/agent/README.md](../README.md); the wire entry is in
  [docs/agent/team/wire/chats.md](../team/wire/chats.md).

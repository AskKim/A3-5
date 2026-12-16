# State: Home first screen — C17 and C15

**Last-Edited Timestamp:** 2026-12-15

**Branch:** `fix/home-first-screen-2026-12-15`, cut from fresh `origin/main` at
`8337803af` (the merge from the previous job). Merged with fresh `origin/main` at
`8b8230183` (which includes another chat's landed device-words/memo changes) in merge
commit `52d3197f5`.

**Chat label:** `8dc5542` (signed in this file only; no wire entry was written and no
`casey` signature was used).

## PART 1 — FOR HUMANS

### What the brief asked for

- **C17:** put `Your Livestock` above the marketing paragraph and the `Pre-alpha:` warning on
  Home at both widths, keeping the marketing words, pre-alpha note, stats strip and species
  list reachable.
- **C15:** measure whether `Select Livestock Herd` can open over the setup card during
  unfinished onboarding, and fix it if it can.
- Words stay as they are except a heading that has to move; no ceiling, budget, gate or
  deploy file was touched.

### Fresh install, first screen — before and after

Walked on the built app with a fresh browser profile at 390 × 844 and 1280 × 900. The
Getting Started layout did not change in this job; the before measurements are repeated
by the after screenshots.

| Width | Block (in visual order) | y range |
| --- | --- | --- |
| 390 × 844 | Header: `Getting Started · Step 1 of 3`, `Welcome to The Free Pedigree Project` (heading at 101), intro copy, `Been here before?`, first-run clear notice, `1. Farm 2. Species 3. Records` | 76–366 |
| 390 × 844 | Farm-name setup card (`Name your farm…`, `Name` field, `Use My Workspace`, `Continue`) | 386–664 |
| 390 × 844 | `Device Capability & Memory Profile` card (`Large herds and many photos (desktop or laptop)`) | 684–746 |
| 1280 × 900 | Header: same Getting Started step 1 content | 76–302 |
| 1280 × 900 | Farm-name setup card | 322–597 |
| 1280 × 900 | `Device Capability & Memory Profile` card (expanded) | 617–1293 |

Document height: 850 at 390 × 844; 1365 at 1280 × 900. No console or page errors.

### C15 — can `Select Livestock Herd` open over the setup card?

**No, not on fresh `origin/main`.** The question is answered by measurement and by the
existing fix already on main: commit `293b5d681` (`fix(onboarding): keep species picker off
Getting Started (C15)`). `src/components/ShellModals.tsx:109-112` computes
`gettingStartedOpen = evaluateSetupState(snapshot).needsGettingStarted`, closes the picker
flag while that is true, and `:246` skips rendering the picker while setup is unfinished.

Exact browser result on the fresh install, step 1 of 3, before advancing setup:

| Width | Action tried | URL after | Visible page heading(s) | Dialogs | Visible `Select Livestock Herd` text |
| --- | --- | --- | --- | --- | --- |
| 390 × 844 | Press bottom-bar `Herd` button | `/` | `Welcome to The Free Pedigree Project` | 0 | 0 |
| 390 × 844 | Press keyboard `r` | `/` | `Welcome to The Free Pedigree Project` | 0 | 0 |
| 390 × 844 | Press `Herd` again | `/` | `Welcome to The Free Pedigree Project` | 0 | 0 |
| 1280 × 900 | Press top-bar `Herd` link | `/` | `Welcome to The Free Pedigree Project`, `Large herds and many photos (desktop or laptop)` | 0 | 0 |
| 1280 × 900 | Press keyboard `r` | `/` | `Welcome to The Free Pedigree Project`, `Large herds and many photos (desktop or laptop)` | 0 | 0 |
| 1280 × 900 | Second snapshot after setup stayed open | `/` | same two headings | 0 | 0 |

No console or page errors. Existing test
`AppShellModals › keeps the species picker off the Getting Started screen (C15)` in
`src/components/__tests__/shellModals.render.test.tsx` passes (1/1, 9 skipped by the
focused `-t C15` run). The picker still opens after Getting Started; existing C15 proof is
`docs/agent/state/row-fix-f-2026-12-14.md`.

**Decision in one line:** keep the existing "cannot open during onboarding" guard on
`showHerdSpeciesPicker` while `needsGettingStarted` is true, so the setup card is the only
heading stack and the picker still opens normally once setup is finished.

### Keeper with a herd on Home — before

Fresh profile, finish Getting Started, load the sample Rabbit herd (293 sample animals,
327 sample records). The shell's `Loaded sample data for Rabbit (293 sample animals).`
banner sits above the Home root at 76–130 (390) and 76–114 (1280).

#### 390 × 844 — before

Document height 1530; `scrollWidth` = `innerWidth` = 390; no console or page errors.

| Order | Block | y range |
| --- | --- | --- |
| 0 | `Sample data: 327 records across 1 species` notice with `Open Rabbit herd` and `Remove sample data` | 150–339 |
| 1 | `Device Capability & Memory Profile` card | 363–425 |
| 2 | **`Your Livestock (1)`** and `Rabbit` species card (order 6) | **449–996** |
| 3 | Workspace hero: marketing paragraph `The Free Pedigree Project — Multi-Species Management System` / `100% local app ownership — offline-first with zero cloud lock-in.` at 1020, `My Workspace` heading 1060–1100, `Pre-alpha:` note 1106–1156, stats strip `Species 1 · Gestations 1 · Open Chores 5 · Startup Home` (with `Hide strip`) 1236–1343 (order 7) | 1020–1343 |
| 4 | `Week Ahead — Next 7 Days` / `Export Agenda .ICS (2)` (order 8) | 1367–1466 |

**Where `Your Livestock` starts today at 390:** y = **449**, above the marketing block
(1020). Phone already had the C17 order.

#### 1280 × 900 — before

Document height 1681; `scrollWidth` = `innerWidth` = 1280; no console or page errors.

| Order | Block | y range |
| --- | --- | --- |
| 0 | `Sample data: 327 records across 1 species` notice | 134–196 |
| 1 | `Device Capability & Memory Profile` card (expanded, heading `Large herds and many photos (desktop or laptop)` at 261) | 220–819 |
| 2 | Workspace hero: marketing paragraph starts 843, `My Workspace` heading 883–927, `Pre-alpha:` note 933–967, stats strip 1027–1066 (order 6) | 843–1066 |
| 3 | `Week Ahead — Next 7 Days` / `Export Agenda .ICS (2)` (order 7) | 1090–1148 |
| 4 | **`Your Livestock (1)`** and `Rabbit` species card (order 8) | **1172–1615** |

**Where `Your Livestock` starts today at 1280:** y = **1172**, entirely below the 900 px
first screen; the keeper meets the marketing paragraph (843), workspace name (883),
`Pre-alpha:` note (933), stats strip (1027) and agenda (1090) before their herd.

### Keeper with a herd on Home — after

The fix removes the width split in `HomeSpeciesScreen.tsx` and gives `Your Livestock`
order 6, the hero (marketing paragraph, workspace name, `Pre-alpha:` note, stats strip)
order 7, and the agenda order 8 at every width. The marketing line, pre-alpha note,
stats strip, species card, add-species button and import/export button are unchanged.

#### 390 × 844 — after

Document height 1530; `scrollWidth` = `innerWidth` = 390; no console or page errors.
Order and positions are unchanged from before, as expected for the width that already put
the herd first.

| Order | Block | y range |
| --- | --- | --- |
| 0 | Sample data notice | 150–339 |
| 1 | Device Capability & Memory Profile card | 363–425 |
| 2 | **`Your Livestock (1)` / `Rabbit`** (order 6) | **449–996** |
| 3 | Workspace hero: marketing line 1020, `My Workspace` 1060–1100, `Pre-alpha:` 1106–1156, stats strip 1236–1343 (order 7) | 1020–1343 |
| 4 | `Week Ahead — Next 7 Days` (order 8) | 1367–1466 |

#### 1280 × 900 — after

Document height 1681; `scrollWidth` = `innerWidth` = 1280; no console or page errors.

| Order | Block | y range |
| --- | --- | --- |
| 0 | Sample data notice | 134–196 |
| 1 | Device Capability & Memory Profile card | 220–819 |
| 2 | **`Your Livestock (1)` / `Rabbit`** (order 6), `Add Species` and `Open Import / Export Hub` buttons at its foot | **843–1287** |
| 3 | Workspace hero: marketing line starts 1311, `My Workspace` 1351–1395, `Pre-alpha:` 1401–1435, stats strip 1495–1533 (order 7) | 1311–1533 |
| 4 | `Week Ahead — Next 7 Days` (order 8) | 1557–1615 |

**After at 1280:** `Your Livestock` starts at **843** (57 px visible in the 900 px first
screen; top 843 vs 1172 before), the marketing paragraph at 1311, `Pre-alpha:` at 1401 and
the stats strip at 1495 are still on the page and reachable by scrolling (same document
height 1681, no horizontal overflow), and the species list and its buttons stay reachable.
The marketing words and `Pre-alpha:` wording were not edited.

### Browser proof files

Under `docs/agent/state/home-first-screen-2026-12-15/`:

- `before-setup-390.png`, `before-setup-after-herd-390.png`, `before-home-390.png`
- `before-setup-1280.png`, `before-setup-after-herd-1280.png`, `before-home-1280.png`
- `after-setup-390.png`, `after-setup-after-herd-390.png`, `after-home-390.png`
- `after-setup-1280.png`, `after-setup-after-herd-1280.png`, `after-home-1280.png`

Home screenshots are full-page; setup screenshots are the 844 / 900 px first viewport
(the 1280 full document height is measured as 1365 with the expanded device card ending
at 1293).

## PART 2 — FOR AI / DEVELOPERS

### Code change

`src/components/HomeSpeciesScreen.tsx`:

- Removed the phone-only `PHONE_QUERY` / `usePhoneLayout` helper and the now-unused
  `useEffect` import; `useState` and the other hooks remain.
- Hero section `style={{ order: 7 }}` (was `isPhone ? 7 : 6`).
- Agenda section `style={{ order: 8 }}` (was `isPhone ? 8 : 7`).
- `Your Livestock` section `style={{ order: 6 }}` (was `isPhone ? 6 : 8`), with the
  comment updated to say it sits ahead at every width.
- No copy, stats, species-card markup or module-gate changes. No ceiling, budget, gate or
  deploy file was edited.

`src/components/__tests__/homeSpeciesScreenFlows.render.test.tsx`:

- Replaced the old phone-only / desktop-last pair with a `for (const width of [390, 1280])`
  describe containing `C17 puts Your Livestock before the marketing paragraph and pre-alpha
  note at <width> width`. Each test asserts `Your Livestock` has a lower CSS order than the
  hero, the hero lower than the agenda, the `Pre-alpha:` note is present, the marketing
  line is present, and the stats-strip `Hide strip` button is present.
- **Red first** on the branch before the source edit: at 390 the test passed; at 1280 it
  failed with `AssertionError: expected 8 to be less than 6` at
  `homeSpeciesScreenFlows.render.test.tsx:669`.
- Green after: `npm test -- --run src/components/__tests__/homeSpeciesScreenFlows.render.test.tsx`
  (Vitest command run: `npx vitest run src/components/__tests__/homeSpeciesScreenFlows.render.test.tsx`)
  passed **34/34**; `npx tsc --noEmit` exited 0.
- C15 test already on fresh main:
  `npx vitest run src/components/__tests__/shellModals.render.test.tsx -t C15` passed
  **1/1** (9 skipped by the filter), covering `evaluateSetupState(snapshot).needsGettingStarted`
  closing the picker and gating its render. No new C15 code or duplicate test was added
  because the fresh main guard already answers the question.

### Room and checks

- Fresh `origin/main` `8337803af` keeper build before the change:
  `dist/assets/index-DUEC8NSQ.js` = **379,477 B**; room under the unchanged 380,928 B
  (372 KiB) ceiling = **1,451 B**.
- After the change, local keeper build: `dist/assets/index-TFuSHPaJ.js` = **379,477 B**
  (entry chunk unchanged by the edit; home screen code is in its own chunk). Room remains
  **1,451 B** under the same ceiling. No ceiling/budget/gate/deploy file was edited.
- On the merged tree with fresh `origin/main` `8b8230183`, the keeper build is
  `dist/assets/index-D5nak7rs.js` = **379,473 B**: **1,455 B** under the unchanged 380,928 B
  ceiling. The 4 B decrease comes from the other chat's landed commits; this branch adds
  **0 B** to the entry chunk.
- Merged-tree checks: `npx vitest run src/components/__tests__/homeSpeciesScreenFlows.render.test.tsx src/components/__tests__/shellModals.render.test.tsx`
  = **44/44** passed; `npx tsc --noEmit` exit 0; `npm run build` exit 0; `npm run
  verify:bundle-budget` PASS (keeper and dev preview); `npm run verify:chunks` PASS;
  `npm run audit:docs -- --check` 0 findings; `npm run verify:readmes` PASS; `npm run
  preflight:lint` OK; `npm run lint:code` 0 errors (842 existing warnings); `npm run
  verify:gates` PASS; `npm run knowledge:write` written.
- The after screenshots and JSON measurements were re-taken on this merged-tree build:
  390 × 844 and 1280 × 900 keep the same after positions and 0 setup dialogs.

### C15 answer in one line

**Cannot open during onboarding:** `ShellModals.tsx` gates `showHerdSpeciesPicker` on
`!gettingStartedOpen` (and closes it via effect while `needsGettingStarted`), measured in a
fresh browser at both widths as 0 dialogs and 0 `Select Livestock Herd` occurrences after
`Herd` and `r`.

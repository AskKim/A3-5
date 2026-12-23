SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# WALK-BREEDING-1 — Breeding screen keeper walk at 390 × 844 touch and 1280 × 900 — 2026-12-22

**Last-Edited Timestamp:** 2026-12-22
**Job:** `WALK-BREEDING-1`, a keeper walk of the Breeding screen on current `origin/main` at 390 × 844 touch and 1280 × 900 with the Rabbit sample workspace. The keeper is three weeks into rabbit keeping. The keeper opens Breeding to log a pairing, see the due date, record the litter outcome, edit or delete a record, and check the breeding calendar.
**Build walked (before fixes):** local keeper build from fresh `origin/main` `8eb991b6` (`npm run build`, base `/`), served from `dist/` at `http://127.0.0.1:3000/`. `dist/build.json` said `entry assets/index-wr054wnd.js`, `commit 8eb991b6`, `builtAt 2026-12-22T10:24:55.588Z`, `appVersion 0.1.0-alpha.4`, `dev false`. The public preview at `https://askkim.github.io/A3-5/` was not used because it may lag `main`.
**Build walked (after fixes):** rebuilt keeper build at `0bf9567e` (`entry assets/index-s1N3u9FJ.js`, `builtAt 2026-12-22T10:38:58.152Z`), served from the same `dist/` folder.
**Workspace used:** Rabbit sample workspace loaded through Getting Started → `Continue` → `Continue` (Rabbit only) → `Finish setup` (`Explore with a sample herd`, 293 sample animals · 327 sample records). It starts with 3 breeding records: one `Bred` (Copper Creek Crimson Clover × Copper Creek Firestorm, bred Nov 23, 2026, due Dec 24, 2026), one `Kindled` (Ember Cross × Regent, 5 live / 1 stillborn / 0 weaned), and one `Weaned` (Crimson Clover × Firestorm, 6 live / 0 stillborn / 5 weaned, 2 kits in the herd).
**Browser:** Playwright headless Chromium 159 with fresh browser profiles per width; local `dist/` served at `/`. No service worker. Console and page errors were collected: none at either width.
**Screenshots:** `docs/agent/findings/walk-breeding-1-2026-12-22/` (before from the unfixed local build, after from the rebuilt local build).
**Commits:** fix 1 `7462286da` (pairing form clears after save); fix 2 `0bf9567e6` (readable date in the litter outcome save notice); this findings page, screenshots and wire entry in a later docs landing.

## Before and after at a glance

| # | Before (local `8eb991b6`) | After (local `0bf9567e`) |
| --- | --- | --- |
| 1 | ![Saved pairing leaves the pair, date and armed button filled at 390](walk-breeding-1-2026-12-22/before-390-pairing-saved.webp) | ![Saved pairing clears sire, dam, date and disables the button at 390](walk-breeding-1-2026-12-22/after-390-pairing-saved.webp) |
| 2 | ![Saved outcome notice shows raw ISO date 2026-12-22 at 1280](walk-breeding-1-2026-12-22/before-1280-outcome-saved.webp) | ![Saved outcome notice shows Dec 22, 2026 at 1280](walk-breeding-1-2026-12-22/after-1280-outcome-saved.webp) |

## PART 1 — FOR HUMANS

### Findings

| # | Finding | 390 / 1280 | Evidence | Status |
| --- | --- | --- | --- | --- |
| 1 | **BREEDING-FORM-RESET** — After `Log Rabbit Breeding` succeeded, the success notice showed, but the Sire, Dam, Breeding Date and Initial Status stayed filled and `Log Rabbit Breeding` stayed enabled. A second tap would log the same pairing again and schedule another set of tasks. The existing test named "then clears the form" only checked notes and fee direction. | Both widths. After save at 390 the Sire and Dam selects still showed the saved pair, date `12/20/2026`, status `Bred`, button enabled. At 1280 the Schedule tasks preview for the saved pair stayed on screen. | Before `before-390-pairing-saved.webp`; after `after-390-pairing-saved.webp`, `after-1280-outcome-saved.webp` | **Fixed** in `7462286da`. Seen in local browser at 390 and 1280: Sire `""`, Dam `""`, Breeding Date back to today, Initial Status `Bred`, button disabled. |
| 2 | **BREEDING-OUTCOME-DATE-FORMAT** — The litter outcome save notice printed the shift date as raw ISO `2026-12-22`, while the dialog above it reads `Dec 22, 2026`. | Both widths. Notice read `Litter updated & 3 kit records created (shifted 3 post-birth tasks to 2026-12-22).` | Before `before-390-outcome-gapwarning.webp` (dialog readable date) and 1280 outcome save notice; after `after-390-outcome-saved.webp`, `after-1280-outcome-saved.webp` | **Fixed** in `0bf9567e6`. Seen in local browser at both widths: `Litter updated & 3 kit records created (shifted 3 post-birth tasks to Dec 22, 2026).` |

### Owner note — litter live count (not fixed here; definition call)

**BREEDING-LITTER-LIVE-COUNT.** The dialog's `Born (kits)` count is total born before stillbirths: the dialog says `3 kit records will be added` for Born 5, Stillborn 2, and 3 kits are created. In one line: Born 5, Stillborn 2 shows `5 live / 2 stillborn` but only 3 kits were added. But the Breeding ledger then shows `5 live / 2 stillborn / 0 weaned · 3 kits in the herd`, and the calendar selected-date card shows `5 live, 2 stillborn`. Other parts of the app read the stored `liveCount` the other way: growth analytics computes `liveCount / totalBorn` as live-birth rate with `totalBorn = liveCount + stillbornCount`, and the ledger/certificate wording says `live`. So the same saved litter reads as 5 live with 2 stillborn (7 born) on the ledger and produces 3 kits. This is a saved-data and analytics definition call, not a one-screen wording fix, so it was left for the owner. Evidence at 390 and 1280: `before-1280-outcome-filled.webp` (Born 5, Stillborn 2, 3 kit records), `before-1280-outcome-saved.webp` and `after-1280-outcome-saved.webp` (ledger says 5 live / 2 stillborn, 3 kits in the herd), `before-390-calendar.webp` and `before-1280-calendar-jan.webp` (calendar says 4 live / 5 live). Register row: `decision-breeding-litter-live-count`.

### What I saw and left as notes

- **No Edit pairing control on the Breeding screen.** A saved pairing row offers `Record births / counts`, `Breeding Certificate` and the delete trash only. Editing the pairing itself (parents, bred date, status) exists only from the Dashboard hub, which sets the edit-pairing session key and scrolls the Breeding logger back into edit mode. Outcome editing (`Record births / counts` → prefilled `Update Kindling` dialog → `Save kindling outcome`) works on this screen and was walked. This is a placement choice, left as a note.
- **Fostered count box sits lower than its neighbours.** At 390 and 1280 the label `Fostered kits (use + for in, − for out)` wraps to three lines, so its input starts below the other three count boxes. No text is clipped or overlapped and the label sits directly above its box. Cosmetic; left alone. See `before-390-outcome-open.webp` and `before-1280-outcome-filled.webp`.
- **`Born (kits)` label wording** is tied to the live-count question above: the field counts all born kits including stillborn, shown by the helper line under the count boxes. The owner call should settle label and stored meaning together.

### Checked and clean (no defect reported)

- **Screen as it opens:** at 390 the species switcher, pairing logger, `Schedule tasks` hint, disabled `Log Rabbit Breeding` (until both parents are picked), `Breeding Calendar` and the ledger `(3)` render with no sideways scroll (`scrollWidth` 390 at 390, 1280 at 1280). At 1280 the logger takes the full width with the genetics panel off in the keeper build. `before-390-opens.webp`, `before-1280-opens.webp`.
- **Adding a pairing:** Sire and Dam pickers list only the active Rabbit adults (2 bucks, 5 does in the sample). Picking Firestorm × Ivy on Dec 20, 2026 previewed `Schedule 6 tasks (Expected Kindling: Jan 20, 2027)` with six dated rows; `Log Rabbit Breeding` saved, the success notice said `Logged Copper Creek Rabbitry Ivy × Copper Creek Firestorm and scheduled 6 tasks.`, and the ledger count went 3 → 4 with `Bred Dec 20, 2026 · Due Jan 20, 2027`.
- **Date fields:** the Breeding Date input is a native date field with label, 316 px wide at 390 and 44 px high, default today. The outcome dialog's Kindling date and Weaning Date are labelled and readable. A kindling date before the breeding date is refused with `Kindling cannot come before the breeding date. Pick a later date.` and the dialog stays open. A kindling date 29 days before the due date saves with the warning `Dec 22, 2026 is 29 days before the due date (Jan 20, 2027). Check both dates.` (`before-390-outcome-invalid-save.webp`, `before-390-outcome-gapwarning.webp`).
- **Saving a record and the litter outcome dialog:** `Record births / counts` opens `Update Kindling: <Dam> × <Sire>` with Status, Kindling date, Weaning Date, four count boxes, optional scan fold, notes, `Add these kits to the herd` and `Review Kit Names, Ear Numbers & Sex`. The helper text updates as counts are typed (`3 kit records will be added to your herd.`). Saving creates the 3 placeholder kits, adds `Added 3 kits to the herd.` with `Go to the Herd page`, and updates the row to `Kindled · Bred Dec 20, 2026 · Due Jan 20, 2027 · Kindling: Dec 22, 2026 · 4 live / 1 stillborn / 0 weaned · 3 kits in the herd` (the live wording is the owner note above).
- **Editing a record:** reopening `Record births / counts` for the saved litter prefills status, birth date, counts, notes and the three existing kit rows (`3 kit records in your herd will be updated.`). Changing to `Weaned`, a weaning date and `3` weaned saved and showed `Weaned · ... · Weaned Feb 2, 2027`. No duplicate IDs surfaced.
- **Deleting a record:** the trash button opens the inline two-press prompt `Delete the pairing of <Dam> and <Sire> bred Dec 20, 2026? Its linked post-birth tasks are removed too. This cannot be undone.` with `Yes, delete` and `Keep`. `Yes, delete` removed the row, returned the ledger to `(3)` and showed `Breeding & linked tasks removed.` (`before-390-delete-confirm.webp`).
- **Calendar for a saved bred and due date:** opening `Breeding Calendar` after a fresh Bred pairing showed `Bred` on Dec 20, 2026 at 390 and `Bred: Copper Creek Rabbitry Tansy × Copper Creek Firestorm` on Dec 21, 2026 at 1280; the next month (January 2027) showed `Due` on Jan 20 at 390 and `Due (Kindling): Copper Creek Rabbitry Tansy × Copper Creek Firestorm` on Jan 21 at 1280. The selected kindling day showed the Kindling event line. The calendar closes back to the `Breeding Calendar` button and has no sideways scroll at 390. `before-1280-calendar-jan.webp`, `after-390-calendar-jan.webp`.
- **Focus:** opening the Breeding Calendar moves focus to `Close breeding calendar` and Tab stays inside the dialog; closing returns focus to `Breeding Calendar`. Opening the outcome dialog focuses `Close Update Kindling dialog` and closing returns focus to the `Record births / counts` button. No focus landed nowhere.
- **Touch targets and clipping:** all leaf text was readable at 390 and 1280; no overlapping text, no off-screen controls, no dead buttons seen. No page-level horizontal scroll at either width.

### Checks run

- Focused test `src/components/__tests__/breedingScreen.deep.render.test.tsx` — 1 failed / 44 passed before fix 1 (red), 45/45 passed after.
- Focused test `src/hooks/__tests__/breeding.test.ts` — 1 failed / 49 passed before fix 2 (red), 50/50 passed after.
- `npx tsc --noEmit` — PASS.
- `npm run verify:gates` — PASS (see final landing note).
- `npm run build` — PASS (keeper build `assets/index-s1N3u9FJ.js`, `0bf9567e`).
- `npm run verify:human-register` — PASS after adding the owner row.
- Browser after-check on the rebuilt local keeper build at 390 × 844 touch and 1280 × 900, same seed, console open: 0 console or page errors.

## PART 2 — FOR AI / DEVELOPERS

**Scope:** Breeding screen only (`/breeding/`, its calendar modal and litter outcome dialog). No change to boot-locked files, prompts, rules pages, deploy files, memory or bundle ceilings. One finding per landing; each fix is its own commit through the Merge Train.

**Code anchors:**
- `src/components/breeding/useBreedingBindings.tsx`: `handleLogSubmit` non-edit success branch now resets `sireId`, `damId`, `bredDateIso` (today), `status` (`Bred`) and the quick-add flags along with the existing notes/fee reset.
- `src/hooks/workspaceStore/useBreeding.ts`: `updateBreedingOutcomeAction` save notice now calls `formatReadableDate(patch.actualBirthDateIso)`.
- Tests: `src/components/__tests__/breedingScreen.deep.render.test.tsx` ("logs a selected pair with status, fee and notes, then clears the form" now asserts the cleared selects, date, status and disabled button); `src/hooks/__tests__/breeding.test.ts` (shifted-chore notice expects `Jan 30, 2026`).
- Owner note source anchors: `src/domain/litterKitCount.ts` (`liveBornCount = Math.max(0, countValue(bornCount) - countValue(stillbornCount))`), `src/components/breeding/BreedingLedgerSection.tsx` (`${b.liveCount} live / ${b.stillbornCount} stillborn / ${b.weanedCount} weaned`), `src/domain/growthAnalytics.ts` (`liveCount / totalBorn`).

**Before state (local `8eb991b6`, fresh seed, both widths):**
- After clicking `Log Rabbit Breeding`, DOM read `sire` value non-empty, `dam` non-empty, bred date `2026-12-20` (390) / `2026-12-21` (1280), status `Bred`, button enabled; the Schedule tasks preview still listed six tasks for the saved pair.
- Saving an outcome with a shifted birth date notified `Litter updated & 3 kit records created (shifted 3 post-birth tasks to 2026-12-22).`

**After state (local `0bf9567e`, fresh seed, both widths):**
- After save: `{"sire":"","dam":"","date":"2026-12-22","status":"Bred","logDisabled":true}` at both 390 and 1280.
- Outcome save notice: `Litter updated & 3 kit records created (shifted 3 post-birth tasks to Dec 22, 2026).`
- Calendar cells from the saved Bred pairing: 390 Dec `20 … Bred` and Jan `20 … Due`; 1280 Dec `21 … Bred: Copper Creek Rabbitry Tansy × Copper Creek Firestorm` and Jan `21 … Due (Kindling): …`.

SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# MESSY-1, MESSY-4 and MESSY-6 fresh-eyes check — 2026-12-16

**Last-Edited Timestamp:** 2026-12-16
**Chat:** `freebuff/eb1817f7da4c6597e81cca3a`
**Branch:** `check/messy-fixes-2026-12-16`
**Base:** `origin/main` at `d21529d81` (fresh main at commit time `4149e5cfa`, headings still old)
**Defects:** MESSY-1, MESSY-4 and MESSY-6 in `MESSY_DATA_2026-12-16.md` — retired 2026-12-18; fixed in `93e65e2e6`; see docs/agent/state/findings-retirement-landed-2026-12-18.md
**Follow-up:** [`messy-1-6-followup-2026-12-16.md`](./messy-1-6-followup-2026-12-16.md) records the later fresh-main check after `6cd288c4e`, where MESSY-1 and MESSY-6 passed at both widths.

## PART 1 — FOR HUMANS

- **Chat and plan:** fresh-eyes check only. No plan file was claimed. I polled fresh
  `origin/main` about once a minute for about 8 minutes. MESSY-4 landed as `7a9b9cde9`; MESSY-1 and
  MESSY-6 were still not marked fixed on main at `d21529d81`. I walked and recorded only MESSY-4.
- **Done — MESSY-4 passes at 390 × 844 and 1280 × 900:** fresh build from `d21529d81`
  (`assets/index-CZND-6zE.js`, 378,394 B, `dev: false`), fresh Rabbit sample herd (293 animals),
  `Review a Calendar (.ICS) File`, fixture `calendar-defects.ics`. The review read
  `5 entries in calendar-defects.ics · 3 matched · 3 ready · 2 skipped`. The timed row
  `Bred - Firestorm x Ember Cross` showed `2026-12-22` and `Adds 6 chores: ...` from Jan 5 through
  Mar 5, 2027. `Create 3 pairings` gave `Created 3 breeding records. 2 entries skipped.` Hub read
  `293 animals · 6 breedings` and `1 species · 25 chores`. The Breeding ledger read
  `Copper Creek Rabbitry Ember Cross × Copper Creek Firestorm · Bred · COI 25.00%` with
  `Bred Dec 22, 2026 · Due Jan 22, 2027`. Tasks listed all six Ember Cross chores: Jan 5, Jan 19,
  Jan 22, Feb 12, Feb 19 and Mar 5, 2027. No page errors at either width.
- **OPEN — MESSY-1:** the findings heading on fresh main `d21529d81` still reads
  `#### MESSY-1 — Two untagged animals with one name become one animal, and the receipt says 0 left out`.
  It is not marked fixed on main, so I did not walk `same-name-no-tag.csv`. Fresh main at commit
  time `4149e5cfa` still has the same heading.
- **OPEN — MESSY-6:** the findings heading on fresh main `d21529d81` still reads
  `#### MESSY-6 — An impossible calendar date is called "date window left out"`. In the same
  `calendar-defects.ics` review at both widths the dialog still read
  `The date window left out 1 entry.` It is not fixed on main. Fresh main at commit time
  `4149e5cfa` still has the same heading.
- **In flight:** remote queue branches `queue-1797440469696-8a8f766` and
  `queue-1797440533169-873178d` existed during the wait, but neither had landed on main when the
  wait ended. The earlier queue was parked as `failed-1797440171119-3d30e2f`. Before commit,
  `queue-1797440469696-8a8f766` landed as `4149e5cfa` without changing the MESSY-1 or MESSY-6
  headings.
- **Tests:** `npx vitest run` on six calendar import files passed 6 files, 78 tests:
  `calendarImportMessy4.test.ts` (2), `icsReader.test.ts` (8), `calendarImportMatching.test.ts`
  (32), `calendarImportApply.test.ts` (9), `calendarImportTasks.test.ts` (8) and
  `calendarImportModal.render.test.tsx` (19).
- **Files touched:** this page, its 12 screenshots under
  `docs/screenshots/messy-4-check-2026-12-16/`, and the two README index rows. No app code, no
  findings verdict and no `TAG_READINESS` file was changed.
- **Next exact step:** when MESSY-1 and MESSY-6 are marked fixed on main, walk
  `same-name-no-tag.csv` and the impossible-date wording in `calendar-defects.ics` at both widths.

## PART 2 — FOR AI / DEVELOPERS

- **Build:** `npm run build` on `d21529d81` passed; `dist/build.json` read
  `entry: assets/index-CZND-6zE.js`, `commit: d21529d8`, `builtAt: 2026-12-16T17:05:17.118Z`,
  `dev: false`; entry size 378,394 B. Preview served at `http://127.0.0.1:3025/` with
  `npx vite preview --port 3025 --host 127.0.0.1 --strictPort --bypass-lock`.
- **Walk setup:** Playwright Chromium, fresh context per width, service workers blocked, onboarding
  org `Messy Fix Check`, sample mode, then `/import-export/`, `Review a Calendar (.ICS) File`,
  `#calendar-import-file` set to `docs/fixtures/import-samples/messy-2026-12-16/calendar-defects.ics`,
  `Show every calendar entry` checked. Both widths produced the same review, creation, Hub, ledger
  and Tasks text; `errs` was `[]` at both widths.
- **MESSY-4 evidence:** review row `Bred - Firestorm x Ember Cross` / `2026-12-22` / `Adds 6 chores`
  with dates `2027-01-05`, `2027-01-19`, `2027-01-22`, `2027-02-12`, `2027-02-19`, `2027-03-05`;
  button `Create 3 pairings`; receipt `Created 3 breeding records. 2 entries skipped.`; Hub
  `293 animals · 6 breedings` and `1 species · 25 chores`; ledger
  `Copper Creek Rabbitry Ember Cross × Copper Creek Firestorm · Bred · COI 25.00%` and
  `Bred Dec 22, 2026 · Due Jan 22, 2027`; Tasks listed the six Ember Cross chores with due dates
  Jan 5, Jan 19, Jan 22, Feb 12, Feb 19 and Mar 5, 2027.
- **MESSY-6 observation:** the same review still showed `The date window left out 1 entry.` at both
  widths. This is the old wording, not the fixed wording.
- **Screenshots (390 × 844 and 1280 × 900):**
  - [`m4-review-top-390.png`](../../screenshots/messy-4-check-2026-12-16/m4-review-top-390.png),
    [`m4-review-top-1280.png`](../../screenshots/messy-4-check-2026-12-16/m4-review-top-1280.png)
  - [`m4-review-390.png`](../../screenshots/messy-4-check-2026-12-16/m4-review-390.png),
    [`m4-review-1280.png`](../../screenshots/messy-4-check-2026-12-16/m4-review-1280.png)
  - [`m4-created-390.png`](../../screenshots/messy-4-check-2026-12-16/m4-created-390.png),
    [`m4-created-1280.png`](../../screenshots/messy-4-check-2026-12-16/m4-created-1280.png)
  - [`m4-hub-390.png`](../../screenshots/messy-4-check-2026-12-16/m4-hub-390.png),
    [`m4-hub-1280.png`](../../screenshots/messy-4-check-2026-12-16/m4-hub-1280.png)
  - [`m4-ledger-390.png`](../../screenshots/messy-4-check-2026-12-16/m4-ledger-390.png),
    [`m4-ledger-1280.png`](../../screenshots/messy-4-check-2026-12-16/m4-ledger-1280.png)
  - [`m4-chores-390.png`](../../screenshots/messy-4-check-2026-12-16/m4-chores-390.png),
    [`m4-chores-1280.png`](../../screenshots/messy-4-check-2026-12-16/m4-chores-1280.png)
- **Checks:** docs checks recorded in the landing handoff for this branch. No prompt, scorecard,
  deploy file, budget, ceiling, keep-off list or `AskKim/Pedigree` file was touched.

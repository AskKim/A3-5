SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Screen reader on, one flow walked: Herd list, one animal, one care note, back

Build walked: production keeper build **ee5f3914 / index-8rlZJ6Vi.js**, `builtAt`
`2026-12-29T11:05:40.608Z` (`dist/build.json`, `dev false`, base `/`). The stamp applies to every
exact word quoted below. No app code changed.

## PART 1 — FOR HUMANS

The cloud VM has no screen reader, so the announcements below are read from the browser's own
accessibility tree (Chromium at 1024 × 693 in the Cloud browser). Role and accessible name are
quoted exactly as that tree gives them.

I walked one flow only: the Herd list, opened one animal (`Copper Creek Firestorm`), added one care
note (entry type `Journal Note`, short note `Coat check`, more details `Brushed and checked ears.`),
saved it, and pressed Back to the Herd list. The sample Rabbit herd was loaded first through
Getting Started (11 active animals).

### Numbered rows — screen reader announcements that read badly

1. **[ee5f3914 / index-8rlZJ6Vi.js] Herd list — animal row, role `button`.**
   Reads: `Open Copper Creek Firestorm, button`. Wrong: the name drops every visible row detail
   (`NZR-201`, `Sample`, `Buck · New Zealand — Red · Active`, `1y 4m`, `3G: 14/14`,
   `10 lb 4 oz`, `COI 0.0% · 14/14`); they read as nothing because the button's `aria-label`
   replaces the row text (the browser exposes the button's children as presentational). Every row
   does this (`Open Cinnamon Hollow Ember`, `Open Copper Creek Blaze`, and so on). **This is the
   one-attribute row: drop the row button's `aria-label` (or point `aria-describedby` at the row
   details) and the details are spoken. I named it and stopped; it was not changed.**

2. **[ee5f3914 / index-8rlZJ6Vi.js] Herd list — row checkbox, role `checkbox`.**
   Reads: `Select Copper Creek Firestorm, checkbox, not checked`. Wrong: name missing the ear
   number (`NZR-201`), so two animals with the same name cannot be told apart when selecting rows.

3. **[ee5f3914 / index-8rlZJ6Vi.js] Animal screen — Production Scorecard, `Last litter` value,
   role `definition`.**
   Reads: `95d ago`. Wrong: the unit is the bare letter `d`, read as a letter, not the word
   `days` (`95 days ago`).

4. **[ee5f3914 / index-8rlZJ6Vi.js] Animal screen — care form, `Entry date` field, role `Date`.**
   Reads its three spinbuttons as `Month Month`, `Day Day`, `Year Year`, and its picker button as
   `Show date picker Show date picker`. Wrong: each name is spoken twice. These names come from
   the browser's native date control, not from app markup.

5. **[ee5f3914 / index-8rlZJ6Vi.js] Animal screen — `Back`, role `button`.**
   Reads: `Back, button`. After activation, focus lands on the page body (`BODY`) and the screen
   reader announces nothing for the returned Herd screen except the polite live region
   `11 animals`; the `Herd` and `Herd list` headings are not announced. Wrong: reads as nothing;
   focus is lost after Back.

### What read cleanly in this flow

Header links and icon buttons, the `Species:`, `Herd Status`, `Sex`, `Age`, `Sort herd list` and
`Herd breed view` comboboxes with their selected options, the search textbox name, `Save View`
(expanded state given), `Sample only (11)` and `No Photo Yet (10)` (`pressed` state given), `Bench`,
`Add Rabbit`, `Select All Shown (11)`, the `Previous animal` and `Next animal` labels (`Prev` and
`Next` text overridden by clear names), `Move to Archived`, `Move to Species`, `Pedigree`,
`Print or save PDF`, `Birth Certificate`, `Edit`, the parent and offspring buttons, the
`Lifetime Highlights` filter buttons (`aria-pressed` given) and the `Newest first` button (its name
states the current order), the `Edit` and `Delete` care-entry buttons, and the care form labels
`Care or weight log entry type`, `Entry date`, `Weight`, `Weight unit`, `Short note (optional)`,
`More details (optional)`, `Cancel` and `Save Entry`. `Save Entry` closes the form, returns focus to
`Log weight or care`, and announces `Journal Note logged.` in a status region.

### Count

- Numbered rows: **5**.
- Rows that read badly: **5 of 5** (the numbered rows list only what read badly).
- One-attribute row named, not changed: **row 1** (Herd list row button `aria-label`).
- Other flows opened: **none**.

## PART 2 — FOR AI / DEVELOPERS

### Walk method

- Build: `npm run build` on local HEAD `ee5f3914` (`origin/main` fetched first,
  `ee5f391455419e57cd123933e0bf0ac9ddb1cb74`). `dist/build.json` records entry
  `assets/index-8rlZJ6Vi.js`, `builtAt` `2026-12-29T11:05:40.608Z`, `dev false`; the page ran the
  same entry file.
- Served `dist/` with `python3 -m http.server 3003 --bind 0.0.0.0` through the chat preview
  hostname. Cloud browser Playwright tab at 1024 × 693; app opened at `/herd/`.
- Setup only: seeded the sample Rabbit herd through Getting Started (`Continue`, `Continue`, sample
  mode, `Finish setup`), which added 11 animals.
- Walked: Herd link (`/herd/`) → focused the `Open Copper Creek Firestorm` row button and pressed
  Enter (focus moved to the level-2 heading `Copper Creek Firestorm`) → `Log weight or care` →
  selected `Journal Note` in `Care or weight log entry type` → filled `Short note (optional)` with
  `Coat check` and `More details (optional)` with `Brushed and checked ears.` → `Save Entry`
  (status `Journal Note logged.`, focus back on `Log weight or care`) → `Back` (focus on `BODY`;
  live region `11 animals`).
- Announcements: Chromium DevTools Protocol `Accessibility.getFullAXTree` (role, accessible name,
  description, `pressed`/`expanded`/`selected`/`checked` properties); focus read from
  `document.activeElement`; live regions read from `[role="status"],[role="alert"],[aria-live]`.
- No screenshots, no automated test, no app code changed.

### Source anchors

- Herd row button and checkbox `aria-label`: `src/components/herd/HerdListCard.tsx` lines 277
  (`Select ${a.name}`) and 288 (`Open ${a.name}`).
- `Last litter` value: `src/components/herd/ParentScorecardCard.tsx` line 55
  (`` `${scorecard.daysSinceLastLitter}d ago` ``).
- Care form date input and fields: `src/components/herd/HerdCareJournal.tsx` (date input with
  `id="care-log-date"` and label `Entry date`; native date control supplies the repeated
  sub-control names).
- Back button and focus: `src/components/herd/animalProfile/AnimalProfileTop.tsx` line 61 calls
  `store.setSelectedAnimalId(null)` through `src/components/BackControl.tsx`; no focus target is
  restored, so focus falls to `BODY`. Herd list live region `11 animals`:
  `src/components/herd/HerdListCard.tsx`.
- Timeline filter group and sort button: `src/components/herd/AnimalTimelineSection.tsx` lines
  114–125 (`Newest first` / `Oldest first`) and 130–145 (`aria-pressed` filter buttons).
- Rule for the page's index row: `docs/README.md`; live-docs line: `docs/agent/LIVE_DOCS.txt`.

### Limits

- One flow only (Herd list → one animal → one care note → back), one animal, one fresh sample
  Rabbit workspace, one viewport (1024 × 693). Other flows and other entry types (`Weight Check`,
  `Health / Vet`, and the rest) were not walked.
- The browser's accessibility tree is the stand-in for a real screen reader; VoiceOver, NVDA,
  TalkBack and phone width were not used.
- The repeated date-field names in row 4 are Chromium's native date input behaviour, not app
  markup; they may differ in another browser or screen reader.
- No screenshots were taken, per the job.

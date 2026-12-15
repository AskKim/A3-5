SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Screens only the audit build can open

## PART 1 — FOR HUMANS

Admin is a developer toolkit. A shipping build has no Admin room at all: its module word is `hidden`,
so the build leaves the room, its launcher and its code out. Nobody needs it, and a keeper must never
see it.

That makes some screens impossible to look at in the normal build. There is one honest way to look:
build the app with the audit switch on, which ships every hidden module, and open the screens in that
build only. This page records the 2026-12-13 look and what it found, plus the 2026-12-15 Storage Stress
keeper browser walk (U4).

**The short answer: the Admin room works, and Storage Stress is present and walked.** On 2026-12-13
the Admin room worked and the Storage Stress page was absent. The page has since landed in the tree
(`src/components/StorageStressPage.tsx`), and on 2026-12-15 it was walked in the audit build at
390 × 844 and 1280 × 900; the walk and screenshots are below.

| Screen | Could I open it? | Why |
|---|---|---|
| Admin | Yes, on a phone width and a desktop width | Settings → Admin. Rendered, nothing ran off the side. |
| Admin → Storage Stress | Yes, on a phone width and a desktop width | Settings → Admin → Storage Stress. Landed in the tree; walked 2026-12-15 (U4); see below. |
| Feed & Lot Ledger | Yes | Rabbit Hub → "Feed & Lot Ledger", with sample data loaded. |
| Client CRM & Deposits | Yes | Rabbit Hub → "Client CRM & Deposits". |
| Judge's Notebook | Yes, on a phone width and a desktop width | Rabbit Hub → "Judge's Notebook" under default settings when the `judge` module is on. The screen opens its own activation page with the Enable button. Fixed 2026-12-15 (U5). |
| Genetics Lab | No | Its button lives only in the empty-species panel, so a workspace with animals has no door. |
| Calendar | No | Nothing in the app opens the Calendar route, even with its module on. |

**What needs a decision or a fix**

1. **Storage Stress — present and walked, closed 2026-12-15 (U4).** The 2026-12-13 look found the
   page missing. It has since landed through pull request #27
   (`src/components/StorageStressPage.tsx`, commits `2608387f6` through `1cb568c01`). The stale absence
   notes in `docs/decisions/decisions.json` and `src/app/moduleHiderIds.ts` now name the page as
   present, and `scripts/verify-dev-preview-admin.ts` already names it in its PASS line. The keeper
   browser walk is recorded below and in
   `docs/agent/state/storage-stress-u4-walk-2026-12-15.md`; `npm run verify:chunks` passes on the tip.
   No budget, gate, floor or allowlist moved.
2. **The Judge's Notebook had no door by default — fixed 2026-12-15 (U5).** The Rabbit Hub (empty
   species card and pulse strip) now shows the Judge's Notebook door whenever the `judge` module is
   on, under default settings and with no judging records. Clicking it opens the screen's own
   activation page with the Enable button. Measured in the audit build with `judge` active in the
   browser-local override at 390 and 1280: button shown, no sideways scroll, no page error. Re-checked
   2026-12-15 on `4bd14acb` with 6 screenshots under
   `docs/agent/state/unreachable-u5-2026-12-15/`; state page
   `docs/agent/state/unreachable-u5-2026-12-15.md`.
3. **The audit sweep's reach into the Notebook is written down (U6).** The sweep opens `judge`
   through Rabbit Hub; `scripts/fixtures/reflow-seed.json` sets `enableJudgeNotebook: true`, and since
   U5 the door no longer needs that switch, so the door is also there under default settings.

## PART 2 — FOR AI / DEVELOPERS

### The switch, and what it really does

- `npm run build:audit` is `PEDIGREE_HIDDEN_AUDIT=1 vite build`. It is an inspection path, not a second
  release path: `scripts/vite-plugin-omit-hidden-screens.ts` runs with `apply: 'build'` and skips the
  stubbing when the audit flag is set.
- Proof from the build itself, this run: `dist/hidden-omitted.json` read
  `{"auditBuild": true, "hiddenModuleIds": []}`, the log ended `precache 152 entries (6093.80 KiB)`, and
  `dist/build.json` read `commit=e4a7f1e2`, `dev=false`, `appVersion=0.1.0-alpha.3`.
- The build ships the code; the **runtime** switch is still `hidden` for `admin`. The audit look turned
  it on only inside the test browser, through the app's own key
  `pedigree.dev.moduleStatusOverrides.v1`, set to `{"admin":"active","feed":"active","crm":"active","judge":"active","genetics":"active","calendar":"active"}`
  before the first script ran. No keeper build changed, and no source line changed.
- `?route=admin` does not open it: the app answered "A link asked for Admin, which cannot be opened
  from a link alone, so the app opened its usual first screen". The door is Settings (key `s`) → Admin.

### What the Admin room looked like

- Header: "Admin — The owner's tools in one room. Nothing here changes your records, and nothing here
  switches a module off."
- Cards, in order: project state strip (Free 10 / Claimed 3 / Gated 7 / Done today 1), Prompts
  directory, Suggestion backlog, Workflows, Human attention, Lost & Found, Run page, Hide Module
  Helper, Pre-release verification, Agent expectations, plus "All owner rows" and "Back to Settings".
- Phone 390 × 844: `scrollWidth 380 = clientWidth 380`, no sideways scroll, no element past the
  viewport, no page error. Desktop 1280 × 900: `scrollWidth 1270 = clientWidth 1270`, same.
- Console: no page errors. Two host errors, not the app's: the preview proxy answered 403 for
  `/manifest.webmanifest` (the file is in `dist/`), and its CSP blocked
  `static.cloudflareinsights.com/beacon.min.js`.

### Storage Stress: landed, and walked on 2026-12-15 (U4)

The 2026-12-13 look recorded the page absent: `src/components/StorageStressPage.tsx` did not exist,
`grep -rlo "Storage Stress" dist` returned nothing, and `git log --all -- '*StorageStress*'` was
empty. That was true on that tree. Pull request #27 has since merged, and the page file has ten
commits from `2608387f6` through `1cb568c01`.

The 2026-12-15 keeper browser walk ran on the audit build of the merged tree
`be4d6ccbe0e0fd4f470e93969ae0a44cfe9d79da`:

- Build: `npm run build:audit` at that tip; `dist/hidden-omitted.json` read
  `{"omitted":[],"auditBuild":true,"stubs":[]}` and `dist/build.json` read `commit=be4d6ccb`,
  `appVersion=0.1.0-alpha.3`; served with `npx vite preview --port 4173`. The release build at the
  same tip passed `npm run build` and `npm run verify:chunks`: 109 chunks, 628 static edges, largest
  code chunk 372 KiB, precache 129 entries / 4404 KiB, boot 26 chunks / 1197 KiB on the final
  merged tree (the walk build measured 1196 KiB).
- Browser: Chromium headless via Playwright, service workers blocked, fresh contexts at 390 × 844
  and 1280 × 900, empty workspace after setup, runtime override `{"admin":"active"}` under
  `pedigree.dev.moduleStatusOverrides.v1`. Door: `s` → Settings → Admin → Storage Stress. No page
  errors at either width; `scrollWidth = clientWidth` at 390 (390 = 390) and 1280 (1280 = 1280).
- Before any run: heading `Storage Stress`; `Workspace: Storage Stress` with `Keeper rows found there:
  0. Rows Clear will remove now: 0.`; `Write a set` with `Tier 5 · Desktop / Laptop · ~8 GB browser
  RAM · 4 CPU threads · 3586 MB JS heap limit`; the four size cards (Small default, Medium, Large,
  Detonate); `Find the edge`; `Export the bloat workspace`; `Clear the marked rows` greyed. At 390
  the cards stack in one column; at 1280 they pair in two columns (Small/Medium, Large/Detonate) and
  the page reads without sideways scroll.
- Small, Medium and Large were run one at a time with Clear between each:
  - Small: 361 rows in 0.2 s at both widths (1,473 rows/s at 390, 1,467 at 1280); 3.5 MiB of
    database writes; space 2.7 MiB; Clear question `Remove 361 marked rows?`; `Cleared — Removed 361
    rows and 12 KiB in 170 ms` at 390 and 211 ms at 1280.
  - Medium: 1,771 rows in 0.5 s at 390 and 0.6 s at 1280; 16 MiB of writes; space 9.1 MiB; Clear
    question `Remove 1,771 marked rows?`; `Cleared — Removed 1,771 rows and 0 B in 372 ms` at 390
    and 421 ms at 1280.
  - Large: 5,901 rows in 1.4 s at both widths; 55 MiB of writes; space 29 MiB; Clear question
    `Remove 5,901 marked rows?`; `Cleared — Removed 5,901 rows and 0 B in 1.0 s` at 390 and 1.1 s
    at 1280. The `0 B` reading is the one already recorded in `docs/agent/PHONE_TEST_LIST.md` step
    6; it is a browser estimate reading, not a new failure.
  - After the third Clear, `Rows Clear will remove now: 0` and the Clear button was disabled.
- Refusal: before pressing Detonate, `navigator.storage.estimate` was set in the test page to 100 MiB
  free (test-page override only, no source change and no data written). The Detonate question read
  `Write the Detonate set? It writes 23,501 rows and needs about 189 MiB...`; pressing `Yes, write
  Detonate` showed `Not started. This device has 100 MiB free and this set needs about 189 MiB; clear
  the marked rows or run a smaller set.` and left `Rows Clear will remove now: 0`.
- Cap: the merged tree carries the new Find the edge cap. Opening its question (then cancelling, so
  nothing was written) read `Find where this phone stops? It writes up to 93,031 rows in 13 growing
  batches of 200 to 25,973 animals (about 946 MiB on disk if it reaches that size), and stops the
  moment the browser refuses or reaches the tool's cap: 100,000 rows or 2.0 GiB written by the run,
  whichever comes first.` The full growth run is left to the phone test list.
- Screenshots (14) are under `docs/agent/state/`:
  `shots-storage-stress-{390,1280}-{before,small,medium,large,cleared,refusal,edge-question}.png`.

### The five cut screens, door by door

Reached means the screen's own heading rendered in the audit build, with the sample herd loaded
(326 records, 293 animals) where a door needs records.

- `feed` — reached. Rabbit Hub → "Feed & Lot Ledger"; screen reads "Rabbit Feed Inventory & Lot
  Ledger". 390 and 1280: no sideways scroll.
- `crm` — reached. Rabbit Hub → "Client CRM & Deposits"; screen reads "Rabbit Buyer CRM — Client CRM,
  Waitlist & Deposits". 390 and 1280: no sideways scroll.
- `judge` — reached through Rabbit Hub under default settings since 2026-12-15 (U5). The empty
  species card in `src/components/SpeciesDashboardScreen.tsx` and both tiles in
  `SpeciesPulseStrip.tsx` render the Judge's Notebook door whenever `isAppRouteEnabled('judge')` is
  on; `settings.enableJudgeNotebook` no longer gates the door. The seeded fixture still sets
  `enableJudgeNotebook: true`, so the sweep still opens it the same way. Measured in the audit build
  at 390 and 1280 with default settings: the door is present on the empty and seeded hub, clicking it
  opens the Judge's Notebook activation page with the Enable button, `scrollWidth = clientWidth` at
  both widths, no page error.
- `genetics` — not reached. The door exists only in the empty-species panel, which is the `limit`
  `scripts/reflow-app-routes.ts` already records; a seeded species has none.
- `calendar` — not reached. No control sets the route (`scripts/reflow-app-routes.ts` `limit`, plan row
  U3). A `/Calendar/i` click on the hub hit the "Downloaded 1 calendar event (.ICS)" toast instead,
  which is why a name match is not proof of a door.

### The sweep, re-run on 2026-12-13

`REFLOW_AUDIT=1 npm run verify:reflow-browser` was blocked on the first try: `BROWSER: BLOCKED — system
library libglib-2.0.so.0 is missing`. `npx playwright install chromium` plus
`sh scripts/setup-browser-libs.sh` fixed it with no root, and the re-run printed:

```
PASS (AUDIT BUILD — hidden modules on, not the shipping build) — 10 link-openable route(s) x 3
viewport(s) plus 6 in-app route(s) x 4 widths = 54 rendered measurements ...
AUDIT BUILD ONLY: 3 screen(s) (feed, crm, judge)
```

So the plan's 47 figure was stale: that run measured **54**, and the run after the Admin switch below
measures **70**. Six screens were opened through their own door on the first run: `tasks`, `shows`,
`feed`, `crm`, `judge`, `development`. `calendar` and `genetics` were named as unmeasurable for their
usual reasons.

**Four screens the sweep could not measure, and the one-word fix.** `admin`, `prompts`, `suggestions`
and `workflows` each failed at `door step 2 of 2 did not run on "Settings — The Free Pedigree Project"`.
The door is the Admin button in Settings, and it renders only when `admin` is `active`;
`REFLOW_AUDIT=1` turned on the five cut modules through `pedigree.dev.moduleStatusOverrides.v1` but not
`admin`, so the button was not there to click. The fix is one line in `AUDIT_MODULE_OVERRIDES`
(`scripts/reflow-app-routes.ts`): `admin: 'active'`, written into the test browser only.
`src/app/moduleHiderIds.ts` is untouched, every keeper build still reads `admin` as `hidden`, and
`prompts`, `suggestions` and `workflows` were already `active` modules whose routes their owner gates.

**The re-run, 2026-12-13, after that line:**

```
PASS (AUDIT BUILD — hidden modules on, not the shipping build) — 10 link-openable route(s) x 3
viewport(s) plus 10 in-app route(s) x 4 widths = 70 rendered measurements ...
AUDIT BUILD ONLY: 7 screen(s) (feed, crm, judge, admin, prompts, suggestions, workflows)
```

Zero retries. Doors opened: `tasks`, `shows`, `feed`, `crm`, `judge`, `development`, `admin`,
`prompts`, `suggestions`, `workflows`. Only `calendar` and `genetics` stay unmeasured, each for its own
missing door.

**What the four Admin screens look like.** Read in the hosted browser at 390 × 844 and at 1280 × 900,
in the audit build with `admin` on:

**Genetics Lab, measured.** Its door exists only on a species that holds no animals: the hub's
empty-species panel carries the `Genetics Lab` button, and a species with animals has none. The sweep
now seeds that state — it imports `scripts/fixtures/reflow-seed.json` with the animals lifted out
(`emptySpeciesSeed()`, written to the temp folder, never into the repo) — and the run reaches it. Read
at 390 and at 1280 with no animals: title `Genetics Lab`, heading `Genetics Lab — Rabbit`, sections
`Carrier status & genotypes` and `Multi-Candidate Pairing Comparison Matrix`, `sideways 0` at both
widths, no page error. A keeper reaches the same door by opening a species that has no animals yet.

**Calendar is a cut screen, not a hole.** Unlike Admin, its blocker is not the module word: no control
in the app sets the calendar route, so there is no button to press in any build. That is deliberate.
The owner decided on 2026-12-12 that Feed, Client CRM, Judge's Notebook, Genetics Lab and Calendar stay
`hidden` and come back as a group when the importers and exporters restore full MVP, recorded as
`2026-12-12-five-hidden-modules-stay-off-as-a-group` in `docs/decisions/decisions.json`. Calendar has
no door because the module is off, so the sweep's line now reads `not shipped, by decision` and names
that row. The door is built in the same pass that turns the five modules back on — not before, because
a button for a hidden screen cannot be seen and fights the omission gates.

**Superseded 2026-12-14.** Kim corrected the bundling part of that row: the five stay `hidden` by her
decision, but they are not a bundle, and nothing requires them to return together. The live row is
`2026-12-14-five-hidden-modules-are-not-a-bundle`; everything above stays as the record of that day.

| Screen | Its own heading | Sideways at 390 | Sideways at 1280 | Page errors |
|---|---|---|---|---|
| Admin | "Admin" · Project state | 0 | 0 | none |
| Prompts directory | "Repository Prompts Directory" | 0 | 0 | none |
| Suggestion backlog | "Suggestion Backlog & Idea Capture" | 0 | 0 | none |
| Workflows | "Workflows" | 0 | 0 | none |

No control was dead. The Suggestion backlog shows three disabled buttons — `Copy / Export Ideas`,
`Export .MD`, `Export .JSON` — because its backlog is empty, which is the right state, not a bug. One
real wording break came out of the look and is fixed: all four open under a shared `This workspace is
empty` band that said "this page fills in once the workspace has records", and none of the four ever
fills in from records. The band's second sentence now reads "Pages that list your animals fill in once
the workspace has records; the owner's tools read this repository." Seen rendering at 390 and at
1280 on a pre-setup deep link, and absent once setup is finished or the workspace has records, so it
is not wrong in either state. The words cost no boot bytes: the release build measures 29 boot chunks
and fits the boot closure budget with no raise, and two longer drafts were trimmed back for exactly
that reason — the first read 1,214 KiB against a 1,213 KiB budget.

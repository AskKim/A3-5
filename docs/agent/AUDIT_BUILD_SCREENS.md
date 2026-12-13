SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Screens only the audit build can open

## PART 1 — FOR HUMANS

Admin is a developer toolkit. A shipping build has no Admin room at all: its module word is `hidden`,
so the build leaves the room, its launcher and its code out. Nobody needs it, and a keeper must never
see it.

That makes some screens impossible to look at in the normal build. There is one honest way to look:
build the app with the audit switch on, which ships every hidden module, and open the screens in that
build only. This page records one such look, on 2026-12-13, and what it found.

**The short answer: the Admin room works, and Storage Stress is not there.** The project describes a
Storage Stress page in three places, but the page was never merged. No build can show it, so nobody
can look at it, and the description is wrong until one of those two things changes.

| Screen | Could I open it? | Why |
|---|---|---|
| Admin | Yes, on a phone width and a desktop width | Settings → Admin. Rendered, nothing ran off the side. |
| Admin → Storage Stress | **No** | The page does not exist in the tree. |
| Feed & Lot Ledger | Yes | Rabbit Hub → "Feed & Lot Ledger", with sample data loaded. |
| Client CRM & Deposits | Yes | Rabbit Hub → "Client CRM & Deposits". |
| Judge's Notebook | No | Its button appears only when the Notebook is switched on in settings. Default settings show no door. |
| Genetics Lab | No | Its button lives only in the empty-species panel, so a workspace with animals has no door. |
| Calendar | No | Nothing in the app opens the Calendar route, even with its module on. |

**What needs a decision or a fix**

1. **Storage Stress is promised and missing.** `docs/decisions/decisions.json`,
   `src/app/moduleHiderIds.ts` and `scripts/verify-dev-preview-admin.ts` all say the dev preview opens
   "the build stamp, the queue and the Storage Stress page". The page is not in the tree, and no commit
   in this repository ever added it. Either land it, after the browser look the project requires, or
   stop naming it.
2. **The Judge's Notebook has no door by default.** A keeper who never hunted through settings cannot
   open it, even when its module is on.
3. **The audit sweep's reach into the Notebook is not written down.** The plan's U2 row says the audit
   run measured `judge`. This run could not reach it on default settings, so the sweep must be doing
   something the row does not name.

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

### Storage Stress: absent, proven three ways

- `src/components/StorageStressPage.tsx` does not exist, and no file under `src/` mentions it.
- `grep -rlo "Storage Stress" dist` returns nothing in the audit build, which ships every hidden
  module. The one mention in `src/` is a comment in `src/app/moduleHiderIds.ts`.
- `git log --all -- '*StorageStress*'` is empty. The page lives only in the open pull request #27 that
  `docs/agent/PR_REVIEW_27_AND_31.md` reviews, so the review's findings are still the only record.

### The five cut screens, door by door

Reached means the screen's own heading rendered in the audit build, with the sample herd loaded
(326 records, 293 animals) where a door needs records.

- `feed` — reached. Rabbit Hub → "Feed & Lot Ledger"; screen reads "Rabbit Feed Inventory & Lot
  Ledger". 390 and 1280: no sideways scroll.
- `crm` — reached. Rabbit Hub → "Client CRM & Deposits"; screen reads "Rabbit Buyer CRM — Client CRM,
  Waitlist & Deposits". 390 and 1280: no sideways scroll.
- `judge` — not reached. `src/components/SpeciesDashboardScreen.tsx:826` renders the button only when
  `settings.enableJudgeNotebook` is on; `SpeciesPulseStrip.tsx:297` does the same. Default settings
  have no door, and the plan's U2 claim that the sweep measured `judge` therefore depends on a fixture
  setting the row does not name.
- `genetics` — not reached. The door exists only in the empty-species panel, which is the `limit`
  `scripts/reflow-app-routes.ts` already records; a seeded species has none.
- `calendar` — not reached. No control sets the route (`scripts/reflow-app-routes.ts` `limit`, plan row
  U3). A `/Calendar/i` click on the hub hit the "Downloaded 1 calendar event (.ICS)" toast instead,
  which is why a name match is not proof of a door.

### What this run did not do

`REFLOW_AUDIT=1 npm run verify:reflow-browser` is the sweep that measures these screens, and it needs
Chromium on the machine. This run had no local browser, so it used the hosted cloud browser and this
page's numbers come from that browser, not from the sweep. The sweep itself was not re-run, and the
plan's 47-measurement figure is unchanged and unverified here.

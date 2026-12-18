SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Idle work job 8 — the keeper walk with the network cut and storage loaded, 2026-12-16

**Last-Edited Timestamp:** 2026-12-16

## PART 1 — FOR HUMANS

Idle job 8 of `docs/agent/state/IDLE_WORK.md` (now `AskKim/buffy` `agent/IDLE_WORK_SHAPES.md`): "The same walk with the network cut and storage near
full. Done when each stall is named with the screen and what the keeper saw."

**What was walked.** The main keeper path at **390 × 844**, twice: open the app, open the herd, open
one animal, add a weigh-in, log a breeding, open the calendar, export one document. Each run used a
fresh Rabbit workspace with two animals: Bramble (Doe, tag `J8-1`, New Zealand Red) and Hazel (Buck,
tag `J8-2`, New Zealand Red).

- **Run 1 — network cut after the app loaded.** The service worker was registered online, then the
  browser network was cut and the whole path was walked offline.
- **Run 2 — storage loaded with the app's own Storage Stress tool.** The same path was walked online
  with the database loaded by `Find the edge`.

**Build and method.** Fresh `origin/main` at `10664298f` (fetched 2026-12-16). The walk used
`npm run build:audit` because the keeper build omits Admin and Storage Stress. Build stamp:
`assets/index-CdbpkXMJ.js`, 391,587 B, `commit: 10664298`, `dev: false`. The build was served by
`vite preview` on port 3026 and walked in the cloud browser tab at 390 × 844 with Chrome 158 on
Windows (desktop user agent, not a phone, not touch emulation). Admin was turned on only in the
browser through the app's own browser-local module switch
(`pedigree.dev.moduleStatusOverrides.v1` = `{"admin":"active"}`) so the Storage Stress page could be
opened. No app code or copy was changed.

### Run 1 — network cut after the app loaded

**Offline reload works.** With the network cut, reload of `/` opened Home in **137 ms** with heading
`Job 8 Herd — All Species` and title `All Species — The Free Pedigree Project`. After the saves,
reload of `/import-export/` opened the Import / Export Hub with `All Records 2 animals · 1 breeding`
and `1 species · 6 chores`. Bramble still showed `Weights & Care Journal (1 entry)`, `Offline weigh
5 lb 12 oz`, and `Bramble × Hazel`, `Bred`, `Bred Dec 16, 2026 · Due Jan 16, 2027`. The page came
from the installed cache, the records survived, and nothing needed the network. The browser console
showed failed background requests for `version.json`, `status.json` and `build.json`
(`net::ERR_INTERNET_DISCONNECTED` / `net::ERR_FAILED`); no message reached the screen and nothing
stalled.

| Step | Control used | Time | What the keeper saw |
| --- | --- | --- | --- |
| Open the app | Reload at `/` with network cut | 137 ms | `Job 8 Herd — All Species`; Home and bottom nav shown |
| Open the herd | `Herd` bottom-nav button | loaded within about 1 s | `Active (2)`, `Archived (0)`, `Bucks (1)`, `Does (1)`; rows `Bramble` / `J8-1` and `Hazel` / `J8-2` |
| Open one animal | Bramble row | 205 ms | Bramble record: `J8-1 · Rabbit · Active`, `Doe · New Zealand Red · DOB Jan 10, 2024`, `Weight 5 lb 8 oz` |
| Add a weigh-in | `Log Weight / Care` → `Save Entry` | form opened 298 ms; saved 237 ms | Form opened inline; toast `Weight Check logged.`; journal `Weights & Care Journal (1 entry)` / `Offline weigh 5 lb 12 oz` / `Dec 16, 2026 · Weight Check · Weighed with network cut` |
| Log a breeding | `Start a breeding` → `Log Rabbit Breeding` | opened 560 ms; saved 219 ms | Went to `/breeding/` with Dam `Bramble (J8-1)` already chosen; chose Sire `Hazel (J8-2)` and note `Offline pairing`; ledger `Rabbit Breeding & Kindling Ledger (1)` / `Bramble × Hazel · Bred · COI 0.00%` / `Bred Dec 16, 2026 · Due Jan 16, 2027` / `Offline pairing` |
| Open the calendar | `Breeding Calendar` | 366 ms | Dialog `Breeding Calendar — Rabbit`, `December 2026`, `Month Events: 2`, `Bred: 1`, day 16 `Bred: Bramble × Hazel` |
| Export one document | `i` shortcut → `Herd Records Spreadsheet (.CSV)` | hub 113 ms; download 175 ms | Hub `All Records 2 animals · 1 breeding`; downloaded `job-8-herd-export-2026-12-16.csv`; toast `Saved job-8-herd-export-2026-12-16.csv to your browser's Downloads folder — 2 animal row(s) as a spreadsheet. A CSV opens in any spreadsheet app but cannot restore the workspace; keep a .JSON or .ZIP backup for that.` |

**Stalls in Run 1:** none seen. Nothing showed blank, no error a keeper could not act on appeared,
and no typed text was lost.

### Run 2 — storage loaded with the app's own Storage Stress tool

**How it was filled.** `Settings` → `Admin` → `Storage Stress` → `Find the edge` → `Yes, find the
edge`. The page finished with:

```
The tool stopped at its cap
Stopped at the tool's cap; this phone did not refuse.
The cap is 100,000 rows or 2.0 GiB written by the run, whichever comes first.
11 of 13 batches written in 42.4 seconds. Bytes written by this run (includes rewrites): 2.0 GiB.
Space this app uses in this browser: 269 MiB from navigator.storage.estimate().
```

The browser's `navigator.storage.estimate()` read **9,790,049 B used of 10,747,208,289 B quota**
before the run, **281,905,176 B (about 269 MiB) used of 11,019,323,416 B (about 10.3 GiB) quota**
after the run, and **307,707,365 B used of 11,045,125,605 B quota** after the walk. That is about
**2.4% to 2.8% of the quota**, not a device near full. The app's own Storage Stress tool stopped at
its 2.0 GiB-written cap before the browser refused, and it has no larger fill. Therefore **the
device-nearly-full condition was not reached in this run**. A real near-full pass needs a phone or
profile with a much smaller quota; this job did not use a browser hack to fake the quota.

**What the loaded storage did to the walk.**

| Step | Control used | Time | What the keeper saw |
| --- | --- | --- | --- |
| Open the app | Reload | 475 ms to load | Settings screen with banner `This workspace holds 41,074 rows. Opening it took 2 seconds on this device.` and controls `Open Recovery & Backups` / `Dismiss` |
| Open the herd | `Herd` bottom-nav button | 589 ms until rows visible | `Active (2)`, `Bucks (1)`, `Does (1)`; species picker lists `Rabbit` and `Storage Stress` |
| Open one animal | Bramble row | 250 ms | Bramble record shown with `Weights & Care Journal (0 entries)` |
| Add a weigh-in | `Log Weight / Care` → `Save Entry` | form opened 309 ms; saved **about 8.0 s** | Form opened inline; after pressing `Save Entry` the button showed a spinner and `Saving...` for about 8.0 seconds; then toast `Weight Check logged.` and journal `Weights & Care Journal (1 entry)` / `Full-storage weigh 5 lb 12 oz` / `Dec 16, 2026 · Weight Check · Weighed with storage filled` |
| Log a breeding | `Start a breeding` → `Log Rabbit Breeding` | opened 712 ms; saved **about 9.5 s** | Entered `/breeding/`, chose Sire `Hazel (J8-2)`, typed note `Full-storage pairing`; after pressing `Log Rabbit Breeding` the button showed a spinner and `Saving Rabbit Breeding…` for about 9.5 seconds while the ledger still read `Rabbit Breeding & Kindling Ledger (0)` / `No rabbit pairings recorded yet.`; then ledger `(1)` showed `Bramble × Hazel · Bred · COI 0.00%` / `Bred Dec 16, 2026 · Due Jan 16, 2027` / `Full-storage pairing` |
| Open the calendar | `Breeding Calendar` | 399 ms | Dialog `Breeding Calendar — Rabbit`, `December 2026`, `Month Events: 2`, `Bred: 1`, day 16 `Bred: Bramble × Hazel` |
| Export one document | `i` shortcut → `Herd Records Spreadsheet (.CSV)` | hub 210 ms; download 466 ms | Hub `All Records 34228 animals · 3424 breedings`, `2 species · 6 chores`, `Stored Photos 3423 photos · 160.45 MB`; downloaded `job-8-full-herd-export-2026-12-16.csv`; toast `Saved job-8-full-herd-export-2026-12-16.csv to your browser's Downloads folder — 34228 animal row(s) as a spreadsheet. A CSV opens in any spreadsheet app but cannot restore the workspace; keep a .JSON or .ZIP backup for that.` |

The Hub counts and the 34,228 exported rows include the `Storage Stress` species made by the test
tool. A keeper build cannot create that species, so this is a test-tool artifact, not a keeper
defect.

### The stalls found, worst first

1. **Worst — Breeding screen (`Rabbit Pairing & Breeding Notes`), `Log Rabbit Breeding` button.**
   After choosing Sire `Hazel (J8-2)` and typing `Full-storage pairing`, the keeper pressed `Log
   Rabbit Breeding`. The button changed to a spinner and `Saving Rabbit Breeding…` and the screen
   did nothing else for about **9.5 seconds**. The ledger below still said `Rabbit Breeding &
   Kindling Ledger (0)` and `No rabbit pairings recorded yet.` Then the ledger showed `(1)` and the
   pairing. Nothing typed was lost and no error appeared.
2. **Herd → Bramble animal record, `Weights & Care Journal`, `Save Entry` button.** After typing
   `5.75` in `Weight (lbs)`, `Full-storage weigh` in `Short summary`, and `Weighed with storage
   filled` in `Optional notes`, the keeper pressed `Save Entry`. The button changed to a spinner and
   `Saving...` and the screen did nothing else for about **8.0 seconds**. Then the toast `Weight
   Check logged.` appeared and the journal listed the entry. Nothing typed was lost and no error
   appeared.

Both stalls were waits with a visible busy label on the button; neither showed a blank screen, an
error, or lost typing. They happened only in Run 2 on the loaded database (Run 1 saved the same two
entries in 237 ms and 219 ms).

**Errors a keeper cannot act on:** none seen in either run.

### What was not proven / left open

- **The device was not really near full.** Run 2 reached about 269 MiB of an 11.0 GiB quota (about
  2.4%) and `Find the edge` stopped at its 2.0 GiB-written cap. No quota refusal, no device-full
  message and no save failure were seen. The strongest stalls a truly full device would show are
  still unmeasured here.
- The cloud browser at 390 × 844 is Chrome on Windows (desktop user agent), not a phone or an
  installed PWA; there was no touch emulation, no 1280 pass, no print (one CSV export was done), and
  no real airplane mode.
- The audit build was used only because Admin and Storage Stress are absent from the keeper build.
  The release keeper build from the same commit was `assets/index-B49vioCb.js`, 379,555 B; it was not
  walked.
- The background update checks still failed offline in the console (`version.json`, `status.json`,
  `build.json`), with no visible message. The tunnel's blocked Cloudflare beacon appeared only on
  online reload and is not an app fault.
- **Slow saves were closed on 2026-12-16:** the two Run 2 saves (8–9.5 s) are fixed in
  `docs/agent/findings/SLOW_SAVE_LOADED_STORE_2026-12-16.md` § *What changed* — same workspace
  image, `Save Entry` 3,448 ms and `Log Rabbit Breeding` 3,237 ms.

### Screenshot files

All under `docs/agent/state/job-8-network-and-full-storage/`, viewport captures at 390 × 844, 25
files:

- Run 1 (offline): `a01-setup-herd-390.png`, `a02-offline-reload-home-390.png`,
  `a03-offline-herd-390.png`, `a04-offline-animal-390.png`, `a05-offline-weigh-form-390.png`,
  `a06-offline-weigh-saved-390.png`, `a07-offline-breeding-form-390.png`,
  `a08-offline-breeding-logged-390.png`, `a09-offline-calendar-390.png`,
  `a10-offline-hub-390.png`, `a11-offline-csv-export-390.png`,
  `a12-offline-reload-after-saves-390.png`.
- Run 2 (loaded storage): `b01-storage-stress-before-390.png`,
  `b02-find-edge-question-390.png`, `b03-find-edge-cap-390.png`, `b04-full-open-390.png`,
  `b05-full-herd-390.png`, `b06-full-animal-390.png`, `b07-full-weigh-midsave-390.png`,
  `b08-full-weigh-saved-390.png`, `b09-full-breeding-midsave-390.png`,
  `b10-full-breeding-saved-390.png`, `b11-full-calendar-390.png`, `b12-full-hub-390.png`,
  `b13-full-csv-export-390.png`.

## PART 2 — FOR AI / DEVELOPERS

- **Base and build:** fresh `origin/main` `10664298f0367e1d92480b1fcd16d07f74de29af`; `npm run
  build:audit` -> `dist/build.json` `{"entry":"assets/index-CdbpkXMJ.js","appVersion":"0.1.0-alpha.3",
  "builtAt":"2026-12-16T07:36:46.903Z","commit":"10664298","dev":false}`, entry 391,587 B,
  `dist/hidden-omitted.json` `auditBuild: true`; `npm run build` on the same base -> keeper entry
  `assets/index-B49vioCb.js`, 379,555 B (not walked).
- **Server and browser:** `npx vite preview --host 0.0.0.0 --port 3026 --strictPort --bypass-lock`
  with `PREVIEW_ALLOWED_HOSTS` set to the chat preview host; cloud browser tab driven by
  `preview_playwright` (Chrome 158 on Windows). `page.setViewportSize({width:390,height:844})` was
  set in every script; screenshots are 390 × 844. Fresh app state per run via the app's own
  Settings → `Erase everything in this browser` (type `ERASE EVERYTHING`). Getting Started farm
  names: `Job 8 Herd` (Run 1) and `Job 8 Full Herd` (Run 2); Rabbit only; empty mode; two animals
  added through `Add Rabbit`.
- **Run 1 network cut:** service worker registered (`navigator.serviceWorker.getRegistrations()`
  length 1); `context.setOffline(true)` after the app loaded and at the app root while online. Note
  `navigator.onLine` read `true` immediately after `setOffline(true)`, yet requests failed with
  `net::ERR_INTERNET_DISCONNECTED`, so the browser's offline mode did cut the network. Reloads were
  real `page.reload()` calls while offline (`/` and `/import-export/`). Download captured with
  `page.waitForEvent('download')`: `suggestedFilename()` `job-8-herd-export-2026-12-16.csv`, no
  failure.
- **Run 2 storage fill:** `localStorage.setItem('pedigree.dev.moduleStatusOverrides.v1',
  JSON.stringify({admin:'active'}))` then reload, so the app's own browser-local module switch
  showed `Admin` under Settings quick launchers; no source change. Storage Stress → `Find the edge`
  run took 42.4 s and stopped at cap at 11 of 13 batches: 41,083 rows, 2.0 GiB written, 269 MiB
  reported by the page. `navigator.storage.estimate()` was 281,905,176 B / 11,019,323,416 B after
  the run and 307,707,365 B / 11,045,125,605 B at the end. `Rows Clear will remove now` read 41,083
  after the run; after reload `Last run` read `Size: Find the edge. Last heartbeat: ... with 41,083
  rows written in 43.3 s.` (the earlier 1024-wide exploratory run was 43.3 s; the 390 walk run was
  42.4 s). No `Clear` was pressed, so the stress rows stayed for the walk.
- **Timings:** measured with `Date.now()` around the click and the first matching visible state
  (`getByText(...).waitFor` or `getByRole(...).waitFor`). Save times: Run 1 weigh 237 ms, breeding
  219 ms; Run 2 weigh about 8.0 s, breeding about 9.5 s. Mid-save screenshots (`b07`, `b09`) were
  taken 600 ms after the save click and show the spinner labels `Saving...` and `Saving Rabbit
  Breeding…`. Console errors seen only: the blocked Cloudflare beacon on online loads, the offline
  update-check request failures in Run 1, and no errors during saves. No page errors.
- **Change set:** docs and screenshots only — this findings page,
  `docs/agent/state/job-8-network-and-full-storage-2026-12-16.md`, 25 PNGs under
  `docs/agent/state/job-8-network-and-full-storage/`, `docs/README.md` rows, and the wire entry.
  No source, test, plan, copy, budget, ceiling, gate, deploy, decision, scorecard or keep-off file
  changed. `prompts/master_system_prompt.md`, `AskKim/Pedigree` and deploy files were not touched.
- **Main was red at the base:** GitHub Actions run `49712005183` on `10664298f` (CI) failed in job
  `Test, Typecheck & Build` at step `Verify every screen reflows at 400% and 200% zoom`; build and
  size jobs passed. The branch was pushed and kept off the Merge Train, per the brief.

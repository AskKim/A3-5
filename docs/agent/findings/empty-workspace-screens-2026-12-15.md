SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Empty-workspace screens after a site-data clear at tip — 2026-12-15

**Last-Edited Timestamp:** 2026-12-15
**Job:** EMPTY-WORKSPACE-SCREENS-AT-TIP-1
**Branch:** `proof/empty-workspace-screens-2026-12-15`, cut from fresh `origin/main`
`66faac30e6485edb931f1aa299fb3f15a5c33213`.
**Build walked:** local keeper preview from `npm run build`; `dist/build.json` is
`commit 66faac30`, entry `assets/index-BlwjHLXT.js` (379,555 B), `builtAt 2026-12-16T02:45:02.106Z`,
`dev: false`. Served from `dist` with `npm run preview -- --host 0.0.0.0 --port 3012`. This is
headless Chromium at 390 × 844 and 1280 × 900, not a phone.

## PART 1 — FOR HUMANS

### The answer first

**No, the concern is not real on this built keeper tip.** After a full browser-origin clear and a
reload on `/breeding/`, a keeper lands on `/` and sees **Getting Started · Step 1 of 3**, the clear
sentence, and the `Been here before?` door. Every screen a keeper can press at either width — the
bottom nav on a phone, the top-bar nav on a wide screen, `Settings`, the brand wordmark, and the
shortcuts help — stays on that same Getting Started screen. None shows a blank list, a screen full
of zeros, a crash, data-pretending rows, or an empty-workspace screen with no warning. Each of those
held screens still shows the clear sentence and the door.

One small oddity, not the concern: the address bar and the active nav highlight follow the link
pressed (`/dashboard/`, `/herd/`, `/breeding/`, `/pedigree/`, `/bench/`, `/memo/`, `/settings/`)
while the page content stays on Getting Started. A reload sends the address back to `/`. The tab
title also stayed `Breeding — The Free Pedigree Project` after reloading `/breeding/` and landing on
`/`. No keeper data was lost in this walk; the app-offered Complete Archive `.ZIP` was saved before
the clear. No app code, wording, tests, gate, workflow, ceiling, budget, decision row or `prompts/`
file was changed.

### What was put at risk first

At each width in a fresh browser context: a new Rabbit-only workspace named `Clear Walk Farm`
(empty setup, so nothing was preloaded), then three rabbits added through **Add Rabbit**:

- `Juniper Clear` — `ECW-101` — Doe
- `Flint Clear` — `ECW-102` — Buck
- `Clover Clear` — `ECW-103` — Doe

Herd showed `Active (3)`, the three names above, and `Viewing 1–3 of 3`. Through
**Dashboard → Open Chores → Add a chore**, one chore was added: `Check water line`. The Tasks screen
read `Tasks — Rabbit`, `1 open · 0 done. Overdue chores first; tick one off or link it to an animal.`,
and the row `Check water line` / `Today: Dec 16, 2026` / `Care`.

### The backup taken before the clear

Before closing the app, at each width, the keeper pressed Home → **Open Import / Export Hub (Backups,
Restore & Sync)** → **System Backup** → **Complete Archive (.ZIP)**. Both downloads finished and were
saved outside the browser origin:

| Width | Suggested filename | Saved bytes | Contents checked |
| --- | --- | --- | --- |
| 390 × 844 | `pedigree-archive-2026-12-16-025834.zip` | 4,024 B | `pedigree-backup.json` (`workspaceSummary.counts.animals: 3`, `tasks: 1`), `records/animals.csv`, `photos/manifest.json`, `README.txt` |
| 1280 × 900 | `pedigree-archive-2026-12-16-025912.zip` | 4,023 B | same structure; 3 animals, 1 task |

The backups are scratch files in `/tmp`, not committed. The saved `.ZIP` was **not** restored in this
walk; the way back was tested through the door and the app's import loader.

### How the clear was done

The keeper navigated to **Breeding** (`/breeding/`, showing the populated workspace) and the page was
closed. With no app page open, the browser engine cleared the local test origin
`http://127.0.0.1:3012` through the DevTools Protocol:
`Storage.clearDataForOrigin({ origin, storageTypes: 'all' })`. This is not the live preview origin,
not Kim's browser, and not the app's Factory Reset. This is the same whole-origin clear used by the
2026-12-15 first-run proof; Android Chrome's address-bar UI was not reproduced.

Storage readings before the clear (both widths, same shape):

- IndexedDB: `pedigree_diagnostics_v1`, `pedigree_local_db`, `pedigree_rolling_backups`,
  `pedigree_sync_v1`.
- OPFS: `/db/pedigree_master.sqlite` (323,584 B), `/backups/vault-index.json` (591 B),
  `/backups/monthly-2026-12-20261216…vault.zip` (about 2 KB), `/tmp/archive-…zip` (the downloaded
  archive scratch), plus `/tmp`, `/cold`, `/backups` folders.
- Cache Storage: `workbox-precache-v2-http://127.0.0.1:3012/`, `pedigree-share-inbox`.
- Service workers: 1 registration. localStorage had the usual route, prior-use sentinel, backup
  meta, device id, boot log, heartbeat, crash ring, write epoch and logical counter keys.

After the clear, on the static `/404.html` page before the app was reopened, both widths read:
IndexedDB `[]`; OPFS `[]`; Cache Storage `[]`; service workers `0`; localStorage `[]`;
sessionStorage `[]`. The app then reopened on the URL the keeper was on, `/breeding/`.

### The first screen, word for word

Requested `/breeding/`; the app landed on `http://127.0.0.1:3012/`. No farm name, rabbit name, or
task from the old workspace was visible. No recovery dialog, no `This workspace is empty`, and no
`Browser Storage Cleared` / `Could Not Find Your Herd` words were present. Zero console messages and
zero page errors during the whole walk. The main Getting Started region read exactly:

> GETTING STARTED · STEP 1 OF 3
>
> Welcome to The Free Pedigree Project
>
> Everything stays on this device. Nothing is uploaded, and no account is needed. Three short steps
> and the app is ready.
>
> Been here before?
>
> If the browser cleared this site's data, your records on this device are gone, and you can load
> them back only from a backup you exported and saved outside this browser.
>
> Step 1 of 3. 0 done.
>
> 1. Farm — current
> 2. Species — next
> 3. Records — next
>
> Name your farm so it appears on your dashboard and printed pedigrees, and you can change it any
> time in Settings.
>
> Use My Workspace
>
> Name
>
> Leave this blank to keep My Workspace.
>
> Back   Continue
>
> Desktop or laptop · plenty of room for large herds   Details

The existing Device Setup Check panel is also on that first screen (open on 1280 × 900 with heading
`Large herds and many photos (desktop or laptop)`, a `Close` button, and the same device details as
before a clear; at 390 × 844 it is the compact `Desktop or laptop · plenty of room for large herds` /
`Details` row). It is not a clear warning or a herd screen. It was closed after the first screenshot
so the following screenshots are clean.

**Where it sent the keeper:** straight to Home with Getting Started step 1 of 3, one clear sentence
and the door above the fold. It did not open Herd, Breeding, Tasks, Settings, or any other normal
screen. The first screen carried `Been here before?`, the clear sentence, and no old records.

### Every screen a keeper could press

At 390 × 844 the bottom bar shows `All Species`, `Dashboard`, `Herd`, `Breeding`, `Pedigree`; the top
bar shows the brand and `Settings`. At 1280 × 900 the top bar shows `All Species`, `Dashboard`,
`Herd`, `Bench`, `Breeding`, `Pedigree`, `Memo`, the `?` keyboard-shortcuts button and `Settings`.
There is no hamburger or drawer menu in this build.

Every control below was pressed in the cleared workspace. **Every one showed the same Getting
Started step 1 screen quoted above**, with the exact clear sentence visible and the
`Been here before?` door visible. None showed a blank list, zeros, a crash, or rows pretending to
have data. `Tasks`, `Reports` and `Health` are not in either nav; see below.

| Width | Control pressed | Where it went | What it showed | Way back on it |
| --- | --- | --- | --- | --- |
| 390 | Bottom nav `All Species` | `/` | Getting Started step 1; quoted block; clear sentence yes; door yes | `Been here before?` |
| 390 | Bottom nav `Dashboard` | `/dashboard/` | Getting Started step 1; quoted block; clear sentence yes; door yes | `Been here before?` |
| 390 | Bottom nav `Herd` | `/herd/` | Getting Started step 1; quoted block; clear sentence yes; door yes | `Been here before?` |
| 390 | Bottom nav `Breeding` | `/breeding/` | Getting Started step 1; quoted block; clear sentence yes; door yes | `Been here before?` |
| 390 | Bottom nav `Pedigree` | `/pedigree/` | Getting Started step 1; quoted block; clear sentence yes; door yes | `Been here before?` |
| 390 | Top bar `Settings` | `/settings/` | Getting Started step 1; quoted block; clear sentence yes; door yes | `Been here before?` |
| 390 | Top bar brand `The Free Pedigree Project` | `/` | Getting Started step 1; quoted block; clear sentence yes; door yes | `Been here before?` |
| 390 | Top bar `?` shortcuts help | — | Not visible at this width (`hidden sm:inline-flex` in the shell) | — |
| 1280 | Top bar `All Species` | `/` | Getting Started step 1; quoted block; clear sentence yes; door yes | `Been here before?` |
| 1280 | Top bar `Dashboard` | `/dashboard/` | Getting Started step 1; quoted block; clear sentence yes; door yes | `Been here before?` |
| 1280 | Top bar `Herd` | `/herd/` | Getting Started step 1; quoted block; clear sentence yes; door yes | `Been here before?` |
| 1280 | Top bar `Bench` | `/bench/` | Getting Started step 1; quoted block; clear sentence yes; door yes | `Been here before?` |
| 1280 | Top bar `Breeding` | `/breeding/` | Getting Started step 1; quoted block; clear sentence yes; door yes | `Been here before?` |
| 1280 | Top bar `Pedigree` | `/pedigree/` | Getting Started step 1; quoted block; clear sentence yes; door yes | `Been here before?` |
| 1280 | Top bar `Memo` | `/memo/` | Getting Started step 1; quoted block; clear sentence yes; door yes | `Been here before?` |
| 1280 | Top bar `Settings` | `/settings/` | Getting Started step 1; quoted block; clear sentence yes; door yes | `Been here before?` |
| 1280 | Top bar brand `The Free Pedigree Project` | `/` | Getting Started step 1; quoted block; clear sentence yes; door yes | `Been here before?` |
| 1280 | Top bar `?` shortcuts help | `/` (dialog over screen) | Opens modal `Keyboard Shortcuts & Navigation` over Getting Started; the clear sentence, door and wizard stay behind it | Behind the modal, `Been here before?` |

`Tasks` is not in the top bar or bottom bar. On a populated workspace its door was Dashboard's
`Open Chores`, which is how the one chore was created before the clear. With the cleared workspace
there is no Dashboard / species hub to press, so the direct `/tasks/` address was tried instead:
**it landed on `/` and showed the same Getting Started step 1 screen, clear sentence and door.**
No `Tasks — Rabbit` heading or empty chore list appeared.

`Health` and `Reports` are **not visible** in this keeper build (the module status marks
`healthReference` and `reports` hidden, and `dist/` has no `/health/` or `/reports/` folder). There
is no keeper control to press for either. A fresh direct request to `/reports/` or `/health/` in
this preview loaded the app and landed on `/` with Getting Started; they are hidden-module paths,
not normal empty screens. Neither is a screen a keeper can press after the clear.

### The way back on those screens

Every held screen is the same Getting Started screen, so every one of them has the same door,
`Been here before?`, and the same clear sentence. Pressing the door at both widths opened the
`Welcome back` panel. Exact words:

> Welcome back
>
> If the browser cleared this site's data, the only copy left is a backup you saved outside the
> browser.
>
> What happened?
>
> I cleared or reset my data by accident
> I have a backup file
> I moved to a new phone
>
> I'm new — set me up

Pressing `I cleared or reset my data by accident` showed:

> Your browser's backups
>
> This browser has no backup to list.
>
> If you saved a backup file outside this browser, open it below.
>
> Open backup file
>
> I'm new — set me up

That empty list is honest: the whole-origin clear removed the OPFS backups and rolling snapshots.
The saved `.ZIP` from before the clear lives outside the browser. Pressing `I'm new — set me up`
returned to the first screen with the clear sentence and door still present; nothing was saved,
wiped, imported or completed. Reopening the door, pressing `I have a backup file` showed:

> Load a backup file
>
> Open the backup file you saved. It can be a .ZIP, .JSON or .SQLITE file.
>
> Open backup file
>
> I'm new — set me up

Pressing `Open backup file` moved to `/import-export/`; the main area showed
`Workspace ready. Choose a file or platform to import your records.` and the Imports section with
`Merge (.JSON / .ZIP)`, `Restore / Replace (.JSON / .ZIP)`, `Load .SQLITE File`, and
`Import Herd Roster (.CSV)`. That is the restore offer reached from the door on every held screen.
The saved `.ZIP` was not uploaded in this walk; restoring it is the next step if anyone wants a
full restore receipt on this tip.

### Is the concern still real?

**No.** On this keeper build at this tip, a keeper cannot reach a normal screen with no data and no
warning after a full origin clear. Every visible navigation control, the top bar, `Settings`, the
brand link, shortcuts help, and a direct `/tasks/` address all stay on Getting Started step 1 with
the clear sentence and the `Been here before?` door. None shows a blank list, zeros, a crash, or
data-pretending rows. The door is on every one of those screens and leads to the backup-file loader.
The only way into a normal empty workspace is the deliberate setup path (`Use My Workspace` /
Continue / finish setup), not the clear path.

Because the concern is not real on this tip, **no fix is proposed and no red-first tests are
needed for it**. The existing `f7fe64a24` rule is doing its job: `shouldShowFirstRunWizard(_route,
needsGettingStarted)` returns `needsGettingStarted` for every route, `firstRunLandingRoute` returns
Home, and `resolveStartupLanding` applies that on boot. No app, wording or test file was changed in
this job.

### Small side observations (not the concern, no fix made)

- The address bar and active nav highlight follow pressed links even though the render is held on
  Getting Started: `/dashboard/`, `/herd/`, `/breeding/`, `/pedigree/`, `/bench/`, `/memo/`,
  `/settings/`. On reload the address returns to `/`. At 390 × 844 the bottom-nav highlight moves
  to `Herd` while the Herd content is still the held Getting Started screen.
- After reloading `/breeding/` and landing on `/`, the browser tab title stayed
  `Breeding — The Free Pedigree Project` instead of changing to the Home title.
- The top-bar `?` shortcuts button is hidden at 390 × 844 and opens the
  `Keyboard Shortcuts & Navigation` modal at 1280 × 900 over the held Getting Started screen.

### What was not proved

- Real Chrome on Android site-data clear (Cricket Icon 5 or any phone) was not run. This is
  headless Chromium on Linux against a local `vite preview`.
- A real restore from the saved `.ZIP` was not completed; only the door, the honest empty browser
  backup list, the file-answer copy and the `/import-export/` loader were walked.
- Safari, Firefox, a cold browser process after an Android kill, and iOS storage eviction were not
  tested.

### Screenshots

All 16 are viewport shots under
[`docs/screenshots/empty-workspace-screens-2026-12-15/`](../../screenshots/empty-workspace-screens-2026-12-15/).

Before the clear:

- [`390x844-before-clear-herd.png`](../../screenshots/empty-workspace-screens-2026-12-15/390x844-before-clear-herd.png) — Herd with the three rabbits.
- [`1280x900-before-clear-herd.png`](../../screenshots/empty-workspace-screens-2026-12-15/1280x900-before-clear-herd.png) — same at desktop width.
- [`390x844-before-clear-tasks.png`](../../screenshots/empty-workspace-screens-2026-12-15/390x844-before-clear-tasks.png) — Tasks with `Check water line`.
- [`1280x900-before-clear-tasks.png`](../../screenshots/empty-workspace-screens-2026-12-15/1280x900-before-clear-tasks.png) — same at desktop width.
- [`390x844-before-clear-breeding.png`](../../screenshots/empty-workspace-screens-2026-12-15/390x844-before-clear-breeding.png) — populated Breeding screen before closing.
- [`1280x900-before-clear-breeding.png`](../../screenshots/empty-workspace-screens-2026-12-15/1280x900-before-clear-breeding.png) — same at desktop width.

After the clear:

  - [`390x844-after-clear-first-screen.png`](../../screenshots/empty-workspace-screens-2026-12-15/390x844-after-clear-first-screen.png) — Home Getting Started step 1 with the clear sentence and door.
- [`1280x900-after-clear-first-screen.png`](../../screenshots/empty-workspace-screens-2026-12-15/1280x900-after-clear-first-screen.png) — same at desktop width with the Device Setup Check card.
- [`390x844-after-clear-herd-held.png`](../../screenshots/empty-workspace-screens-2026-12-15/390x844-after-clear-herd-held.png) — after pressing Herd, still Getting Started with the warning and door.
- [`1280x900-after-clear-herd-held.png`](../../screenshots/empty-workspace-screens-2026-12-15/1280x900-after-clear-herd-held.png) — same at desktop width.
- [`390x844-after-clear-welcome-back.png`](../../screenshots/empty-workspace-screens-2026-12-15/390x844-after-clear-welcome-back.png) — the `Welcome back` door.
- [`1280x900-after-clear-welcome-back.png`](../../screenshots/empty-workspace-screens-2026-12-15/1280x900-after-clear-welcome-back.png) — same at desktop width.
- [`390x844-after-clear-no-browser-backup.png`](../../screenshots/empty-workspace-screens-2026-12-15/390x844-after-clear-no-browser-backup.png) — the honest empty browser backup list.
- [`1280x900-after-clear-no-browser-backup.png`](../../screenshots/empty-workspace-screens-2026-12-15/1280x900-after-clear-no-browser-backup.png) — same at desktop width.
- [`390x844-after-clear-import-loader.png`](../../screenshots/empty-workspace-screens-2026-12-15/390x844-after-clear-import-loader.png) — the backup-file loader at `/import-export/`.
- [`1280x900-after-clear-import-loader.png`](../../screenshots/empty-workspace-screens-2026-12-15/1280x900-after-clear-import-loader.png) — same at desktop width.

## PART 2 — FOR AI / DEVELOPERS

- **Build and server.** Fresh `origin/main` `66faac30e`; `npm run build` exit 0; `dist/build.json`
  `commit 66faac30`, `entry assets/index-BlwjHLXT.js` (379,555 B), `dev: false`; `vite preview` on
  `127.0.0.1:3012`. No dev server. Headless Chromium via Playwright with local libs.
- **Clear method.** Created the workspace and data through the UI, downloaded the app's Complete
  Archive `.ZIP` through Home → Import / Export Hub → System Backup, opened `/breeding/`, closed the
  page, then used a CDP session on `about:blank` to call
  `Storage.clearDataForOrigin({origin:'http://127.0.0.1:3012', storageTypes:'all'})`. Verified on
  `/404.html` that IndexedDB, OPFS, Cache Storage, service workers, localStorage and sessionStorage
  were empty before reopening `/breeding/`.
- **Held screens.** `src/hooks/workspaceStore/workspaceRoutes.ts` `shouldShowFirstRunWizard` and
  `firstRunLandingRoute`, and `resolveStartupLanding` in `useStartupHydration.ts`; boot-locked
  `src/App.tsx` unchanged. Every visible nav/control press kept the App's first-run wizard render;
  URLs and active nav highlight followed the pressed route, and `document.title` kept the requested
  `/breeding/` title (`Breeding — The Free Pedigree Project`) after landing `/`.
- **Hidden routes.** `src/app/moduleHiderIds.ts` marks `reports: 'hidden'` and
  `healthReference: 'hidden'`; `dist/` has no `reports` or `health` directory. `/tasks/` is a built
  route (`dist/tasks`) but not in the top/bottom nav; direct `/tasks/` with the cleared workspace
  landed `/` and showed Getting Started.
- **Door path.** `WelcomeBackPanel` inside `GettingStartedScreen`; local backup summary read
  `This browser has no backup to list.` after the clear; the file answer's `Open backup file`
  calls the existing `finish('import')` loader and reaches `/import-export/`.
- **No changes.** Docs and screenshots only. No app source, test, config, budget, ceiling, gate,
  deploy, workflow, `prompts/` or decision row changed. No keeper data used; local test origin
  `127.0.0.1:3012` only. Scratch backups and results stayed under `/tmp`.
- **Checks.** `npm run build` exit 0; docs checks listed in the landing record.

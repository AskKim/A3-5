# Documentation Index

Where to read and where to write. The top-level `README.md` is the front door; this page is the map
for everything behind it.

## PART 1 — FOR HUMANS

What the app is, and how to run it: [the front page](../README.md).

What ships in V3: `AskKim/buffy` `V3_SHIPPABLE_SURFACE.md`.

What still needs a person before V3: [FRIEND_READY_FLOOR.md](https://github.com/AskKim/buffy/blob/main/agent/FRIEND_READY_FLOOR.md).

What only you can decide: [the human queue](../HUMAN_QUEUE.md).

The rules every assistant follows: [the rules pages](./agent/rules/).

## PART 2 — FOR AI / DEVELOPERS

## Read this first

| Document | What it answers |
| --- | --- |
| [`agent/state/DOCS-ONLY-CI-NARROW-2027-01-01.md`](./agent/state/DOCS-ONLY-CI-NARROW-2027-01-01.md) | Ready patch for narrowing the docs-only CI shortcut: literal path globs, the new Docs & Secret Checks job, CI minutes cost, and the quoted `ci.yml` patch; `ci.yml` is not changed pending Kim's decision. |
| [`agent/state/T1-TRANSFER-SHAPES-WALK-2027-01-01.md`](./agent/state/T1-TRANSFER-SHAPES-WALK-2027-01-01.md) | T1 transfer shapes fresh two-device walk on `origin/main` `1038eabbd`: full `.JSON` backup restored 293 animals, 3 breedings, 7 tasks and 1 photo on a fresh profile; Animal Transfer File preview showed both landed sentences, startup repair unlinked both missing parents with both profile sentences and notes labels, the seller species memo landed on the animal notes and the buyer Memo Pad stayed empty; QR handoff not walked because keeper hides `pedigree-cards` and the QR scope questions wait on Kim; docs only, no app code changed. |
| [`agent/state/PEDIGREE-TASKS-TAG-SYNC-2027-01-01.md`](./agent/state/PEDIGREE-TASKS-TAG-SYNC-2027-01-01.md) | Sync checklist for the next `@askkim/pedigree-tasks` release on `origin/main` `f7d8a133d`: pin lines in `package.json`, `package-lock.json`, generated knowledge and notices tables, and `public/privacy.html`; the exact install, regeneration, `verify:plugin-packages` gate and title-matching tests; app-side `findCoveringTask` stays until cutover; docs only, no code, pin, version, lockfile or published package changed. |
| [`agent/state/CLOUD-OAUTH-OFFLINE-CALLBACK-2027-01-01.md`](./agent/state/CLOUD-OAUTH-OFFLINE-CALLBACK-2027-01-01.md) | Cloud OAuth sign-in callback guard on fresh `origin/main` `db31b2de6`: `consumeCloudOAuthPkceCallback` now checks `getEffectiveOnlineStatus()` before the token exchange and sends no request while Manual Offline Mode is on, returning a plain keeper sentence that the callback effect shows instead of the generic failure line; broader offline switch, Google Calendar transport and Windows updater untouched. |
| [`AskKim/buffy/agent/archive/state/npm-package-extraction-prep-2026-12-27.md`](https://github.com/AskKim/buffy/blob/main/agent/archive/state/npm-package-extraction-prep-2026-12-27.md) | Moved to `AskKim/buffy` in Batch 27, 2026-12-28. Prep notes for installing `admin` and the 7 route-less plugins from npm under `node_modules/@askkim/*`: the Tailwind `@source`, the compiled `.js`/`.d.ts` resolver changes, and the gates that still stop at `src/`. |
| [`agent/state/OWNER-CALLS-2026-12-23.md`](./agent/state/OWNER-CALLS-2026-12-23.md) | Live owner-call list on fresh `origin/main` `626699ea8`, taking over from `OWNER-CALLS-2026-12-21.md`: every state page dated 2026-12-22 or 2026-12-23 worked against main, 65 open calls grouped by screen with shortest first, each with one-word question, raising page and line, touched file and line, cost and date; 12 raised items dropped with what settled each; docs only, no decision made. |
| [`agent/state/windows-shell-phase2-2026-12-21.md`](./agent/state/windows-shell-phase2-2026-12-21.md) | Windows shell Phase 2/3 workorder by `buffy`: first-group extras built on Linux (start-minimized setting, Jump List tasks, `.json` file associations, drag-and-drop import queue); browser build unchanged, Windows runtime checks still open. |
| [`AskKim/buffy/agent/archive/state/failed-1798411915244-b33bfd4-2026-12-27.md`](https://github.com/AskKim/buffy/blob/main/agent/archive/state/failed-1798411915244-b33bfd4-2026-12-27.md) | Moved to `AskKim/buffy` in Batch 27, 2026-12-28. Quarantined branch `failed-1798411915244-b33bfd4` (`b33bfd4bf`) resolved: rejected for an add/add conflict on `src/domain/__tests__/suggestionsBacklog.test.ts`, then found fully superseded because `b33bfd4bf` and all 97 paths it added are on `main`; the branch can be deleted. |
| [`AskKim/staging/agent-archive/findings/KEEPER-ERROR-MESSAGES_2026-12-20.md`](https://github.com/AskKim/staging/blob/main/agent-archive/findings/KEEPER-ERROR-MESSAGES_2026-12-20.md) | Archived from A3-5 in the after-tag tidy. Keeper error and warning message walk on fresh `origin/main` `06734cdb9`: 64 message families that already tell the keeper the next step and 36 named dead ends (`ERR-DEADEND-*`) that do not (1 common, 25 uncommon, 10 only when something is broken), each with screen, action, cause and a plain sentence to add; Admin, Developer, dev preview and hidden modules excluded; report-only, no app code changed. |
| [`AskKim/staging/agent-archive/findings/OFFLINE-SWITCH-NETWORK-WALK_2026-12-20.md`](https://github.com/AskKim/staging/blob/main/agent-archive/findings/OFFLINE-SWITCH-NETWORK-WALK_2026-12-20.md) | Archived from A3-5 in the after-tag tidy. Read-only offline-switch network walk on fresh `origin/main` `f984f5928`: every outbound request with sender, trigger, switch check and no-network result; 9 named defects, 4 reachable in keeper V3 (`OFFLINE-SW-BROWSER-UPDATE-1`, `OFFLINE-GCAL-READ-1`, `OFFLINE-GCAL-TOKEN-1`, `OFFLINE-EXTERNAL-LINKS-1`) and 5 in dev/Admin/audit-only code; weather, cloud folder sync, installer builds and app-driven update checks are held; no app code changed. |
| [`app/README.md`](./app/README.md) | Documents the app itself reads, with the admin ones under `admin/`; Kim's 2026-12-19 ruling: these pages are app requirements, so they stay in A3-5 while their reader needs them. |
| [`repo/README.md`](./repo/README.md) | The repo-admin pages that cannot move: one line per load-bearing page, its reader and why it stays in A3-5, plus where docs pages sit. |
| [`AskKim/staging/plans/two-device-handoff-2026-12-19.md`](https://github.com/AskKim/staging/blob/main/plans/two-device-handoff-2026-12-19.md) | Moved to the staging plans home; work orders and handoffs live there. |

| [`app/admin/IPHONE_UPDATE_PAGE_NOT_FOUND_2026-12-17.md`](./app/admin/IPHONE_UPDATE_PAGE_NOT_FOUND_2026-12-17.md) | Kim's 2026-12-17 09:17 CST iPhone stale-update report on fresh `origin/main` `e578e205b`: offline Admin/Developer stale route replaced the recovery notice with near-blank `Page not found` and showed `could not fetch .`; three defects fixed (`STALE-NOTICE-REPLACED-BY-404-1`, `STALE-CHUNK-BLANK-FILENAME-1`, `STALE-ADMIN-DEV-BOUNDARY-1`) with red-first tests (7 files / 77 tests), keeper base / boot closure trimmed to 1,242,095 B under the 1,213 KiB limit, same-origin A/B build reproduction at 390 × 844, fixed notice with `Reload to update` and plain network wording, screen-by-screen Settings/Import-Export/Developer/Admin evaluation, and the budget/online-only decision needed before precaching Admin or cold Developer. |
| [`app/admin/OFFLINE_SWITCH_BUILD_UPDATE_2026-12-17.md`](./app/admin/OFFLINE_SWITCH_BUILD_UPDATE_2026-12-17.md) | Idle job 44's second walk in the Cloud browser on fresh `origin/main` `987e91267`, production keeper build A `assets/index-ZqIqeck9.js` (`builtAt` `2026-12-17T16:12:53.820Z`, `commit` `987e9126`, `dev: false`, base `/`, 378,402 B, sha256 `6d17fcef06904b669e13f087249ab9d8c4f9f3f69268ac80aa84089e576a69ae`) against same-origin marker builds B `assets/index-Br7Dmc7F.js`, C `assets/index-B6xPLt8g.js` and D `assets/index-CvClg4PJ.js`: Manual App Offline Mode ON (`Status: Manual App Offline Mode`, pill `Manual Offline — work saved here`, `pedigree_manual_offline_v1` `true`), B deployed and a reload at `/settings/` updated the app A → B (`Settings (second build) — The Free Pedigree Project`, banner `App Update Ready Offline`), and a stale-shell 404 with the switch ON forced a `?fresh=` reload B → C (`Settings (third build) — The Free Pedigree Project`); switch OFF and D deployed: focus updated C → D once (`Settings (fourth build) — The Free Pedigree Project`) and a second reload and focus kept D with no loop; defects `OFFLINE-BUILD-UPDATE-ON-1` and `OFFLINE-STALE-FRESH-RELOAD-ON-1`, done condition NOT met on the reload path, no code fixed. |
| [`app/admin/NETWORK_BACK_AFTER_QUEUE_CLOUD_WALK_2026-12-17.md`](./app/admin/NETWORK_BACK_AFTER_QUEUE_CLOUD_WALK_2026-12-17.md) | Idle job 48 cloud-browser walk on fresh `origin/main` `cff50d4ea`, production keeper build `assets/index-DTwc90wU.js` (`builtAt` `2026-12-17T15:31:38.601Z`, `commit` `cff50d4e`, `dev: false`, base `/`, entry sha256 `12ba38300c3558247845aba016d74cc246c48f527c190157e83f4934a2af832d`, 378,402 B, precache 128 entries / 4407.78 KiB): cloud Chrome 158 at 1024 × 693 with in-page offline emulation; seeded sample Rabbit, queued 16 outbox ops across 8 offline items (`Job48 Queue Edited`/`Q48-ADD`, weight `Job48 offline weight`, breeding + 6 cascaded chores, `Job48 offline chore`, `Job48 Queue Farm`, Google Calendar mode + auto-add, `Job48 calendar probe`), then brought the network back and disabled Manual Offline Mode: **nothing arrived, was written, or was shown twice**; all 8 queued items did not drain (`QUEUE-STUCK-1`–`QUEUE-STUCK-8`, 16 ops left in IndexedDB, no sync request), plus `QUEUE-STALE-1` (Development shows `Outbox: 0` / `0 ops` until `Reload Sync Outbox State` shows 16), `QUEUE-STALE-2` (stale `Manual App Offline Mode active — network actions held locally.` after disable) and `QUEUE-UI-3` (`Open Sync & Delta Channel UI` lands on Import / Export Hub with no Sync section); complementary to the earlier headless walk `NETWORK_BACK_AFTER_QUEUE_2026-12-17.md`; no code fixed; limits: Cloud browser only, in-page offline emulation, 1024 × 693 only, native folder picker aborted. |
| [`ORPHAN_DOCS_AND_RETIRED_WAKE_CARDS.md`](./agent/rules/ORPHAN_DOCS_AND_RETIRED_WAKE_CARDS.md) | The orphan docs and retired wake cards rule: the weekly workflow, how orphans and live chat labels are derived, the rolling issue labelled `orphan-docs-retired-cards`, that it only reports and never edits files or pushes `main`, and what to do when findings arrive. |
| [`OWNER_QUEUE_DIGEST.md`](./agent/rules/OWNER_QUEUE_DIGEST.md) | The daily human queue digest rule: the job runs `verify:human-register` and `owner:queue`, lists open hard and soft rows with one-line asks, flags moved evidence anchors or closed tracked plans, updates one rolling issue and never edits the human queue or any file. |
| [`WEEKLY_DOC_SWEEP.md`](./agent/rules/WEEKLY_DOC_SWEEP.md) | The weekly doc sweep rule: the workflow exists, what it checks each Sunday, the rolling issue labelled `weekly-doc-sweep`, that it only reports and never edits files or pushes `main`, and what to do when findings arrive. |
| [`READING_CYCLE.md`](./agent/rules/READING_CYCLE.md) | The reading cycle: pointer passes over four groups in two days, with the pointer sheet on `AskKim/buffy` `agent/team/WARM_POINTERS.md`, every page's current path, the on-demand list, the daily awareness check, and the queue rule with the two Central slot times. |
| [`POLL_LIST.md`](./agent/rules/POLL_LIST.md) | The poll read list from lesson 11: the pages read at the start of every poll or wake, the newest lines of your own wire file and `chats.md`, and the plain fact that no automated check enforces the list today. |
| [`app/admin/CALENDAR_BRED_DUE_2026-12-17.md`](./app/admin/CALENDAR_BRED_DUE_2026-12-17.md) | Defect CAL-BRED-DUE-1 on Kim’s real 469-event calendar: old-style `Dam - Bred (Sire)` and `Dam bred (Sire)` parsing, dam-first unprefixed titles with missing animals and fallback species, Bred + Due same-pairing dedupe, one-per-batch missing-animal creation, `?` parent skip, due-duplicate consumption after create, awaited 77-task bulk clear on Tasks screen, and the new Task List Spreadsheet (.CSV) exporter; 24-event real excerpt browser walk at 1280 × 900 and 390 × 844, 315 animals / 19 breedings / 103 chores, 77 overdue cleared with 24 open + 2 done left, CSV before/after check; real file not committed. |
| [`app/admin/DOCS_MOVE_INVENTORY_2026-12-17.md`](./app/admin/DOCS_MOVE_INVENTORY_2026-12-17.md) | Inventory only, no file moved: every candidate for the move from `AskKim/A3-5` to `AskKim/buffy` under `WORKING_TOGETHER.md` rule 8 — team prose docs, old walk and audit reports (including archive reports and proof), and the five `AskKim/staging` staging folders — each with what it is, what names it, and a MOVE, STAY on dev or UNCLEAR call; MOVE batches grouped, check-read docs named, and the unclear calls listed for Kim. |



| [`app/admin/screenshot-cleanup-2026-12-16.md`](./app/admin/screenshot-cleanup-2026-12-16.md) | State page for the 2026-12-16 screenshot cleanup on branch `chore/screenshot-cleanup-2026-12-16` from fresh `origin/main` `a2bed0189`: backup branch `backup/screenshots-before-cleanup-2026-12-16` at `a2bed0189cd2ec8a38f7f032ddbb933c55a43291` cut first; recount found `1,948` images, `1,509` referenced, `439` unreferenced; deleted `437` unreferenced images, restored two fastlane phone screenshots that `verify:android` requires, kept five emptied folders with `.gitkeep`, listed every dropped path in the commit message; no referenced image, `export/`, `import/`, `upload/`, `old/`, prompt, scorecard, deploy, budget, ceiling, keep-off or `AskKim/Pedigree` file touched. |
| [`app/admin/QR_HANDOFF_2026-12-16.md`](./app/admin/QR_HANDOFF_2026-12-16.md) | Idle-work job 13 look-and-record walk on fresh `origin/main` `11d57db23`: made the Shareable Pedigree Card QR at 3, 5 and 8 generations in seeded workspace `Job 13 QR Herd` (subject `Deep Root 8G`, `D8T-256`), decoded each QR PNG with zxing-cpp 3.2.2 (all three are the same QR Code v6-M text `http://127.0.0.1:3013/pedigree/?route=herd&species=Rabbit&animalId=univ-rabbit-ixyniv`, 6,222 B SVG / 3,941 B PNG), card files 14,994 / 17,361 / 18,204 B carry the depth's pedigree and open offline, but the QR carries no pedigree data and does not stop at any depth (`PEDIGREE_QR_GENERATIONS = 3` unused by the card; still printed at 8); buyer fresh phone online shows Getting Started and never the scan notice, buyer with own workspace shows `Scanned animal profile was not found in local records on this device…` for 5 s, fresh offline phone gets Chrome `ERR_INTERNET_DISCONNECTED`, seller's own phone opens Herd profile of Deep Root 8G; keeper build hides `pedigree-cards` so the QR was made on `build:audit` with local override; 13 images under `agent/state/job-13-qr-handoff-2026-12-16/`; no code or copy changed. |
| [`AskKim/staging/plans/job-13-qr-handoff-2026-12-16.md`](https://github.com/AskKim/staging/blob/main/plans/job-13-qr-handoff-2026-12-16.md) | Moved to the staging plans home; work orders and handoffs live there. QR images stay in A3-5. |
| [`app/admin/KEEPER_WALK_REPORTS_ECONOMICS_2026-12-15.md`](./app/admin/KEEPER_WALK_REPORTS_ECONOMICS_2026-12-15.md) | The 2026-12-15 keeper walk of Reports and Economics at 390 × 844 and 1280 × 900 on a fresh Rabbit workspace with both modules turned on through Settings → Admin: empty and populated states, exact report and ledger figures, six red-first fixes (CSV failure alert, receipt count date window, CSV/Print search footer, hidden Shows metric, hidden 4-H/FFA header copy, raw `lbs_oz` label), seven human queue rows and 70 screenshots. |
| [`app/admin/KEEPER_WALK_HERD_2026-12-15.md`](./app/admin/KEEPER_WALK_HERD_2026-12-15.md) | The 2026-12-15 keeper walk of the Herd screen at 390 × 844 and 1280 × 900 on a local production build (fresh Rabbit workspaces): every control fit without sideways scroll, empty/one/ten/fifty-five-animal states, search, chips, sorts, breed view, Archived scope, bulk archive/restore and delete, the Sold/Deceased offload prompt, three fixed copy-truth defects red-first (`Active hides` now names Archived-status records, Archived empty copy names them, `Tick Sheet (up to 12)`), and seven open findings with human queue rows, with 38 screenshots. |
| [`agent/team/wake/README.md`](./agent/team/wake/README.md) | The wake home page: the live route is one append-only ping file per seat in `AskKim/buffy` `agent/team/wake/<seat>.md` (`date time — who — what`, newest at the bottom, no work in it), which wakes that seat through a GitHub `Repository Content Changed` watcher; the per-chat wake card here was retired on 2026-12-20 and this folder holds no cards; `TEMPLATE.md` is kept only because `npm run verify:wake-cards` still requires it. |
| [`agent/WORKER_UPDATE.md`](./agent/rules/WORKER_UPDATE.md) | `npm run check:worker-update`: builds two versions, serves the first, then the second at the same address, and says whether a reload picks the new build up, whether the old one stays in the cache, which build opens the deep links offline, and what a first visit does when the worker cannot install. Not in the gates, and why. |
| [`agent/DOC_CLAIMS.md`](./agent/rules/DOC_CLAIMS.md) | The removed doc-claims check: what `npm run check:doc-claims` read, why it was never in the gates, and that the npm script, runner and test were removed in `78c9839bf` while `scripts/lib/doc-claims.ts` remains with no runner and no importer. |
| [`agent/OFFLINE_DEEP_LINKS.md`](./agent/rules/OFFLINE_DEEP_LINKS.md) | `npm run check:offline-deep-links`: from a real build, opens every deep-linkable route with the network cut and checks the page rendered, the title, the `page-title` heading and that nothing reached the network. Not in the gates, and why. |
| [`app/admin/KEEPER_WALK_SHOWS_AWARDS_AND_LEGS_2026-12-15.md`](./app/admin/KEEPER_WALK_SHOWS_AWARDS_AND_LEGS_2026-12-15.md) | The first end-to-end keeper walk of Shows, awards and legs on the dev build at 390 × 844 and 1280 × 900: the exact doors from the Herd, the show/award/leg flows, the awkward states (no show, no date, no animals, delete after leg), ARBA registration surviving hidden modules, the promises the screens do not keep, two small landed fixes (hub Shows card gated on judge; spaces-only name saving in silence), and six human queue rows raised. |
| [`app/admin/spaghetti-w6-coat-explorer-allele-options.md`](./app/admin/spaghetti-w6-coat-explorer-allele-options.md) | Row W6 of the spaghetti-shape residuals plan: the Coat Explorer's two allele selects now share one local option renderer; ClientCrmScreen re-scanned and left as wiring only. |
| [`agent/MEASURING.md`](./agent/rules/MEASURING.md) | One command per quoted number, with the base, the direction and the file it lands in. |
| [`../README.md`](../README.md) | What the app is, how to run it, the verification commands, the workflow list. |
| [`agent/SHAPES_AND_WORDS.md`](./agent/rules/SHAPES_AND_WORDS.md) | The app's shapes and words, for anyone designing a module or the engine: the ten groupings, the two shapes the engine is missing, item versus event, the two kinds of file, and Kim's cull vocabulary. |
| [`agent/MODULES_AND_OVERLAPS.md`](./agent/rules/MODULES_AND_OVERLAPS.md) | The module plan and where modules meet, the companion to `SHAPES_AND_WORDS.md`: which module holds each thing, which module owns it, the calendar versus the breeding calendar, the three Admin charts, and the corrections that cross-check made. |
| [`../ARCHITECTURE.md`](../ARCHITECTURE.md) | The three-layer boundaries, the hybrid wrapper rule, and the domain guardrails. |
| [`WIRING_GUIDE.md`](./WIRING_GUIDE.md) | The joints: how boot, storage, the native bridge, routes, the registry, the service worker, prompts and the importer registry are plugged into each other, and the gate each seam answers to. |
| [`../AGENTS.md`](../AGENTS.md) | Binding rules for every assistant, including the full-sweep routine and the receipts report. |
| [`AGENT_READING_MAP.md`](./agent/rules/AGENT_READING_MAP.md) | What an assistant should read on a coding task, in what order, what to skip, and where each rule lives. |
| [`PEDIGREE_FROM_BACKUP.md`](./agent/rules/PEDIGREE_FROM_BACKUP.md) | The engine-with-no-browser proof: `npm run pedigree:from-backup` prints a four-generation tree from a backup file, and what that does and does not prove. |
| [`PEDIGREE_EXPRESS_PLAN.md`](./agent/rules/PEDIGREE_EXPRESS_PLAN.md) | Kim's plan for the core copy, the second and much lighter app: its five preconditions, the fork-and-strip start, the V5–V6 window, the go/no-go that bins it, and the line that "lean" is the AI Studio workaround and not this product. |
| [`team/wire/INDEX.md`](./agent/team/wire/INDEX.md) | The wire's generated index: one row per author file, its newest entry's date, and a gist of it. Author files: [`bea.md`](./agent/team/wire/bea.md), [`bo.md`](./agent/team/wire/bo.md), [`terry.md`](./agent/team/wire/terry.md), [`jamie.md`](./agent/team/wire/jamie.md), [`frank.md`](./agent/team/wire/frank.md), [`casey.md`](./agent/team/wire/casey.md), [`dana.md`](./agent/team/wire/dana.md), [`nora.md`](./agent/team/wire/nora.md), [`chats.md`](./agent/team/wire/chats.md) (the one wire file an agent chat may write, signed with its own chat label). |
| Buffy team pages (Batch 4, 2026-12-18) | Moved out of A3-5 to `AskKim/buffy`: `agent/START_AS_A_NEW_ASSISTANT.md`, `agent/START_FAST.md`, `agent/WORKING_TOGETHER.md`, `agent/RECAP.md`, `agent/MEMORY_AND_JUDGEMENT.md`, `agent/WHAT_AN_ASSISTANT_CAN_DO.md`, [`agent/team/CHANNEL.md`](https://github.com/AskKim/buffy/blob/main/agent/team/CHANNEL.md), `agent/team/STATE_OF_PLAY.md`, `agent/team/RULINGS_2026-12-13.md`, `agent/team/OWNERSHIP.md`, `agent/team/LANDED.md`, [`agent/team/MISC_BRIDGE.md`](https://github.com/AskKim/buffy/blob/main/agent/team/MISC_BRIDGE.md), `agent/team/WIRE_HOWTO.md`; `agent/HOUSEKEEPING.md` now lives at [`docs/user-terms/HOUSEKEEPING.md`](./user-terms/HOUSEKEEPING.md); see [`AskKim/buffy` `agent/MOVED_FROM_A3_5.md`](https://github.com/AskKim/buffy/blob/main/agent/MOVED_FROM_A3_5.md). |
| [`team/HANDS_OFF.md`](./agent/team/HANDS_OFF.md) | The hands-off list: one row per path a chat holds (a gate, the chunk budget, the merge train, a plan file), who holds it and until when. |
| [`team/README.md`](./agent/team/README.md) | The team folder's front door: what it holds, the landing rule, and how to keep it current. |
| [`team/ASK.md`](./agent/team/ASK.md) | The ask line's signpost: the questions moved into one append-only file per author under `ask/`, and this page says where to write, with which command, and how an answer names its question. |
| [`team/ask/INDEX.md`](./agent/team/ask/INDEX.md) | The ask line's generated index: one row per author file, its newest entry, how many of that author's questions are still open, and a gist. Author files: [`bea.md`](./agent/team/ask/bea.md), [`bo.md`](./agent/team/ask/bo.md), [`terry.md`](./agent/team/ask/terry.md), [`jamie.md`](./agent/team/ask/jamie.md), [`frank.md`](./agent/team/ask/frank.md), [`casey.md`](./agent/team/ask/casey.md), [`dana.md`](./agent/team/ask/dana.md), [`nora.md`](./agent/team/ask/nora.md). |
| [`FRIEND_TEST_KIT.md`](./agent/rules/FRIEND_TEST_KIT.md) | The Alpha 3 keeper test for someone who does not use the repo: one page a friend follows on a phone in about fifteen minutes — two animals, a weight, a breeding, a pedigree, a backup out and that backup back in — what to see at each step, what to write when it fails, five questions in words, no account or telemetry, and the three things it cannot cover. |
| [`SITE_FIELD_GUIDE.md`](./agent/state/SITE_FIELD_GUIDE.md) | A dated snapshot of the shipped app for a team assistant: every route, what each screen reads and writes, the data layer and domain modules, the module switches, the gates, and the oddities seen in a real click-through. Re-check it against `main` before quoting it. |
| [`OLD_DEVICE_AND_BROWSER_FLOOR.md`](./agent/rules/OLD_DEVICE_AND_BROWSER_FLOOR.md) | The three browser floors, why they disagree, the five things we overlook for old devices and browsers with a severity for each, and the API-floor gate that keeps the newest one from returning. |
| [`LANDING.md`](./user-terms/LANDING.md) | How a landing works now and what the train really runs: `npm run land` enqueues a `queue-*` branch, the single-writer Merge Train merges it, runs its four checks and fast-forwards `main`, what a quarantine means, and the merge-integrity drop defect with the five legs of its guard. |
| [`WORK_ORDER_PROTOCOL.md`](./user-terms/WORK_ORDER_PROTOCOL.md) | The startup `PLANS:` check, handoff YAML schema, decision-ledger milestone, resume and clear rules. |
| Shared timings | The shared timings page now lives in [`AskKim/buffy` `agent/TIMINGS.md`](https://github.com/AskKim/buffy/blob/main/agent/TIMINGS.md). |
| [`ASSISTANT_ROUND.md`](./agent/rules/ASSISTANT_ROUND.md) | The brief rule that briefs vary what shape of work they ask for, then the `AR:` and `WO:` assistant-round reply shapes: when the owner-facing block is dropped and how a `WO:` round replies. The vary-briefs rule is not machine-checked: briefs are not stored in the repo. |
| [`HIDE_MODULE.md`](./agent/rules/HIDE_MODULE.md) | The 4-part `hide-module` system (runtime filter, Vite screen/panel stubber, payload pruner, changelog sync) vs `hider-helper`. |
| [`fixtures/import-samples/README.md`](./fixtures/import-samples/README.md) | The import samples: each file with where it came from, the sentence that none of them has ever come out of Evans Software or Everbreed, and defect FX-1 with the check that keeps the label (`npm run verify:fixtures`). |
| [`MODULE_KEEP_OFF.md`](./agent/state/MODULE_KEEP_OFF.md) | The keep-off list: the modules that may not quietly come back, the ruling or unproven claim behind each, and defect KOFF-1 with the check that proves it (`npm run verify:keep-off`, in the normal gates). |
| [`MODULE_FIELD_HOMES.md`](./agent/rules/MODULE_FIELD_HOMES.md) | The rule that a field or a button belongs to the module that displays it, its three homes, and the audit of what is still floating. |
| [`NIGHTLY_UPKEEP.md`](./agent/rules/NIGHTLY_UPKEEP.md) | The nightly upkeep rule: the workflow exists, what it does each night, that it reports by a GitHub issue labelled `nightly-upkeep` and wakes Bo, and what to do when one arrives. |
| [`LIVE_HOSTING_AND_TOPOLOGY.md`](./agent/rules/LIVE_HOSTING_AND_TOPOLOGY.md) | Branch topology, the live-hosting lock and how to report a blocked check. |
| [`BROWSER_EVIDENCE.md`](./agent/rules/BROWSER_EVIDENCE.md) | Three browser pages in one: the rootless recipe that lets `verify:reflow-browser` run without root, how to drive a real screen in the chat browser and trust the result, and the observed click-through run with its throwaway library prefix and blocked-browser contract. |
| [`app/admin/V4_ENGINE_SHAPE_SURVEY.md`](./app/admin/V4_ENGINE_SHAPE_SURVEY.md) | Where the code already holds the V4 engine shape and where it drifts, measured 2026-12-12; the records the survey work order writes and the stale V4 counts it corrects. |
| [`../ROADMAP.md`](../ROADMAP.md) | Milestones, the current release scope, and the extraction strategy. |
| [`../EXTRACTION_INVENTORY.md`](../EXTRACTION_INVENTORY.md) | File-by-file classification of what is content-agnostic and what is pedigree domain. |
| [`../MODULES.md`](../MODULES.md) | Generated module split: every non-test source file, classified. |

## Knowledge base

[`../KNOWLEDGE_BASE.md`](../KNOWLEDGE_BASE.md) is the link tree into the knowledge base, written for a
person and an assistant at once. The prose lives in the chapters below, and each chapter carries its
own generated facts, so edit the chapter — never the render — and run `npm run knowledge:write`;
`npm run verify:knowledge-base` fails when the link tree or a generated block is stale.

- [`../KNOWLEDGE_BASE.md`](../KNOWLEDGE_BASE.md) — the eleven-link index (start here).
- [`knowledge/01-system-overview.md`](./knowledge/01-system-overview.md) — what the product is, the stack, the layers, the request path and the footprint.
- [`knowledge/02-frontend.md`](./knowledge/02-frontend.md) — boot, routes, screens, the store contract, design tokens, accessibility and performance posture.
- [`knowledge/03-data-and-storage.md`](./knowledge/03-data-and-storage.md) — the SQLite schema, persistence routing, OPFS, backups, restore order, sync and memory budgets.
- [`knowledge/04-domain-engines.md`](./knowledge/04-domain-engines.md) — every entity, COI/pedigree maths, genetics, calendars, analytics, shows, import/export and the improvement registry.
- [`knowledge/05-engine-features-app.md`](./knowledge/05-engine-features-app.md) — the content-agnostic engine, feature modules, composition root, ports, module hiding and the browser edge.
- [`knowledge/06-platform-build-release.md`](./knowledge/06-platform-build-release.md) — every Vite plugin, chunking, the service worker, prerendering, native wrappers, CI and release identity.
- [`knowledge/07-engineering-system.md`](./knowledge/07-engineering-system.md) — dependencies, scripts, every gate, conventions, and how to add each kind of thing.
- [`knowledge/08-history-and-hard-lessons.md`](./knowledge/08-history-and-hard-lessons.md) — the past bugs that produced today's invariants.
- [`knowledge/09-evaluation-and-review.md`](./knowledge/09-evaluation-and-review.md) — the dated evidence pass: what was run, what passed, what was found and what was not checked.
- [`knowledge/10-live-and-dev-repositories.md`](./knowledge/10-live-and-dev-repositories.md) — the live repo versus this dev copy, which Pages site is the product, and who starts each deploy.
- [`knowledge/11-first-hour.md`](./knowledge/11-first-hour.md) — the first-hour path for a newcomer's AI assistant: what to point at and in what order, the commands to build and check, the folders a newcomer may change, and the files that carry a promise.

## Working documents

### Agent pages, by folder

- [`agent/README.md`](./agent/README.md) — the index of the four folders below, and the page to open when you want one page that lists them all.

`state/` is what is true now; read a page there only when a run needs it. `rules/` is the detail behind one-line rules.
A page under `rules/` is never deleted alone: deleting it deletes a rule's explanation.

#### `state/` — read only when a run needs one of these pages

- [`SITE_FIELD_GUIDE.md`](./agent/state/SITE_FIELD_GUIDE.md) — A dated snapshot of the shipped app for a team assistant: every route, what each screen reads and writes, the data layer and domain modules, the module switches, the gates, and the oddities seen in a real click-through. Re-check it against `main` before quoting it.
- [`V4_ENGINE_SHAPE_SURVEY.md`](./app/admin/V4_ENGINE_SHAPE_SURVEY.md) — Where the code already holds the V4 engine shape and where it drifts, measured 2026-12-12; the records the survey work order writes and the stale V4 counts it corrects.
- [`calendar-import-bred-due-2026-12-17.md`](./app/admin/calendar-import-bred-due-2026-12-17.md) — Defect CAL-BRED-DUE-1: Kim’s real calendar title shapes (dam-first `Bred`/`Due`, old-style `Dam - Bred (Sire)`, `Dam bred (Sire)`, inside-bracket sire, date- and note-prefixed titles), Bred + Due dedupe, one-per-batch animal creation, `?` parent skip, Tasks screen Clear overdue tasks with counted named confirmation, Task List Spreadsheet CSV export, browser walk numbers and CSV checks.
- [`MODULE_KEEP_OFF.md`](./agent/state/MODULE_KEEP_OFF.md) — The keep-off list: the modules that may not quietly come back, the ruling or unproven claim behind each, and defect KOFF-1 with the check that proves it (`npm run verify:keep-off`, in the normal gates).
- [`REMAINING_WORK.md`](./agent/state/REMAINING_WORK.md) — signpost: plans, work orders and handoffs live in `AskKim/staging` `plans/`; an open plan is claimed on the wire.
- [`V3_TAG.md`](./agent/V3_TAG.md) — what the V3 tag means now: Kim's 2026-12-14 gate (a friend imports their own herd through CSV, uses the app a day without a dead end, gets data out and in whole; CSV in and out fully at V3), the Evans and Everbreed importers after V3 and before V4, Admin/Developer durability and Back Up Now, the device bar and the 2026-12-19 firm offline-fix tag block with Kim's one phone check not yet done, the testing to the end, and what is already proved and what is not. The tag is cut and published 2026-12-21 on `AskKim/Pedigree` `release` at `baadeb2`; rows that waited for it can start.

#### `rules/` — the detail behind a one-line rule

- [`AGENT_READING_MAP.md`](./agent/rules/AGENT_READING_MAP.md) — What an assistant should read on a coding task, in what order, what to skip, and where each rule lives.
- [`AI_STUDIO_FAST_BOOT.md`](./agent/rules/AI_STUDIO_FAST_BOOT.md) — the AI Studio import fast-boot facts and the three-line boot reply, moved out of `AGENTS.md` §0.
- [`ALPHA_3_RELEASE_READINESS.md`](./agent/rules/ALPHA_3_RELEASE_READINESS.md) — what `main` said about alpha.3, the dated release-gate record, the dispatch commands and the after-checks; `v0.1.0-alpha.3` was tagged and published 2026-12-21.
- [`ARCHITECTURE_PASS.md`](./agent/rules/ARCHITECTURE_PASS.md) — the merged architecture-pass page: the routine (layer order, finding bar, record and proof shape) and pass 1 as its first dated record.
- [`BROWSER_EVIDENCE.md`](./agent/rules/BROWSER_EVIDENCE.md) — the merged browser page: the rootless browser-library recipe, how to drive a real screen in the chat browser, and the observed click-through run.
- [`COVERAGE.md`](./agent/rules/COVERAGE.md) — the merged coverage page: the dark lines closed by tests and the ones unreachable by design, plus the measured 2026-12-10 post-split baseline on both sides of the engine split.
- [`DOC_CLAIMS.md`](./agent/rules/DOC_CLAIMS.md) — the removed doc-claims check: what `npm run check:doc-claims` read, why it was never in the gates, and that the npm script, runner and test were removed in `78c9839bf` while `scripts/lib/doc-claims.ts` remains with no runner and no importer.
- [`DOC_INDEX_ROWS.md`](./agent/rules/DOC_INDEX_ROWS.md) — The daily doc index row check: every state and findings page has its row in the `docs/agent/README.md` tables and its entry in `docs/README.md`, no row is stale, every page a rule names exists, reports to one rolling `doc-index-check` issue and never edits a file.
- [`OWNER_QUEUE_DIGEST.md`](./agent/rules/OWNER_QUEUE_DIGEST.md) — The daily human queue liveness digest: runs `verify:human-register` and `owner:queue` on fresh `main`, lists open hard and soft rows with one-line asks, flags moved evidence anchors or closed tracked plans, updates one rolling `owner-register-digest` issue and never edits the human queue or any file.
- [`ENGINE_DIGEST.md`](./agent/rules/ENGINE_DIGEST.md) — the 2,500 B digest of non-negotiables that every generated primer for a platform without `AGENTS.md` auto-load embeds.
- [`ENGINE_REPO_SETUP.md`](./agent/rules/ENGINE_REPO_SETUP.md) — the existing `engine` and `starter` repositories, how to change them, the settings that matter and the command that proves the switch.
- [`FRIEND_TEST_KIT.md`](./agent/rules/FRIEND_TEST_KIT.md) — The Alpha 3 keeper test for someone who does not use the repo: one page a friend follows on a phone in about fifteen minutes — two animals, a weight, a breeding, a pedigree, a backup out and that backup back in — what to see at each step, what to write when it fails, five questions in words, no account or telemetry, and the three things it cannot cover.
- [`FULL_SWEEP_RUNBOOK.md`](./user-terms/FULL_SWEEP_RUNBOOK.md) — The full-sweep routine moved out of `AGENTS.md`: Phase 1 gate table, guardrails, launcher steps, report contract and the live-hosting hard stop.
- [`GUARDRAILS.md`](./agent/rules/GUARDRAILS.md) — the hard stops for every agent: off-limits files, architecture and types, data and storage safety, gates and budgets, git and live hosting, secrets and untrusted text, reading and token limits, and the exit contract.
- [`HIDE_MODULE.md`](./agent/rules/HIDE_MODULE.md) — The 4-part `hide-module` system (runtime filter, Vite screen/panel stubber, payload pruner, changelog sync) vs `hider-helper`.
- Buffy team pages (Batch 4, 2026-12-18) — moved out of A3-5 to `AskKim/buffy`: `agent/START_AS_A_NEW_ASSISTANT.md`, `agent/START_FAST.md`, `agent/WORKING_TOGETHER.md`, `agent/RECAP.md`, `agent/MEMORY_AND_JUDGEMENT.md`, `agent/WHAT_AN_ASSISTANT_CAN_DO.md`, [`agent/team/CHANNEL.md`](https://github.com/AskKim/buffy/blob/main/agent/team/CHANNEL.md), `agent/team/STATE_OF_PLAY.md`, `agent/team/RULINGS_2026-12-13.md`, `agent/team/OWNERSHIP.md`, `agent/team/LANDED.md`, [`agent/team/MISC_BRIDGE.md`](https://github.com/AskKim/buffy/blob/main/agent/team/MISC_BRIDGE.md), `agent/team/WIRE_HOWTO.md`; `agent/HOUSEKEEPING.md` now lives at [`docs/user-terms/HOUSEKEEPING.md`](./user-terms/HOUSEKEEPING.md); see [`AskKim/buffy` `agent/MOVED_FROM_A3_5.md`](https://github.com/AskKim/buffy/blob/main/agent/MOVED_FROM_A3_5.md).
- [`HOUSEKEEPING.md`](./user-terms/HOUSEKEEPING.md) — What an assistant keeps clean during the work and after it: during-work tree rules, handoff cleanup, quarantined `failed-*` branches and the unmerged report.
- [`IOS_STORAGE_ROUTING.md`](./agent/rules/IOS_STORAGE_ROUTING.md) — WebKit eviction, the native-SQLite bridge route and desktop parity.
- [`LANDING.md`](./user-terms/LANDING.md) — the merged landing page: `npm run land`, the `queue-*` branch, the single-writer Merge Train and its four checks, quarantine, the merge-integrity drop defect and the five legs of its guard.
- [`LIVE_HOSTING_AND_TOPOLOGY.md`](./agent/rules/LIVE_HOSTING_AND_TOPOLOGY.md) — Branch topology, the live-hosting lock and how to report a blocked check.
- [`MEASURING.md`](./agent/rules/MEASURING.md) — One command per quoted number, with the base, the direction and the file it lands in.
- [`MODULES_AND_OVERLAPS.md`](./agent/rules/MODULES_AND_OVERLAPS.md) — The module plan and where modules meet, the companion to `SHAPES_AND_WORDS.md`: which module holds each thing, which module owns it, the calendar versus the breeding calendar, the three Admin charts, and the corrections that cross-check made.
- [`MODULE_FIELD_HOMES.md`](./agent/rules/MODULE_FIELD_HOMES.md) — The rule that a field or a button belongs to the module that displays it, its three homes, and the audit of what is still floating.
- [`OFFLINE_DEEP_LINKS.md`](./agent/rules/OFFLINE_DEEP_LINKS.md) — `npm run check:offline-deep-links`: from a real build, opens every deep-linkable route with the network cut and checks the page rendered, the title, the `page-title` heading and that nothing reached the network. Not in the gates, and why.
- [`OLD_DEVICE_AND_BROWSER_FLOOR.md`](./agent/rules/OLD_DEVICE_AND_BROWSER_FLOOR.md) — The three browser floors, why they disagree, the five things we overlook for old devices and browsers with a severity for each, and the API-floor gate that keeps the newest one from returning.
- [`PEDIGREE_EXPRESS_PLAN.md`](./agent/rules/PEDIGREE_EXPRESS_PLAN.md) — Kim's plan for the core copy, the second and much lighter app: its five preconditions, the fork-and-strip start, the V5–V6 window, the go/no-go that bins it, and the line that "lean" is the AI Studio workaround and not this product.
- [`PEDIGREE_FROM_BACKUP.md`](./agent/rules/PEDIGREE_FROM_BACKUP.md) — The engine-with-no-browser proof: `npm run pedigree:from-backup` prints a four-generation tree from a backup file, and what that does and does not prove.
- [`PLATFORM_RULES_FINDINGS.md`](./agent/rules/PLATFORM_RULES_FINDINGS.md) — what each assistant platform loads and the cap it enforces, the ten rule primers and their sizes, the Freebuff mechanics, and what is left to fix.
- [`PLATFORM_SHELLS.md`](./agent/rules/PLATFORM_SHELLS.md) — the browser, Android WebView, Apple and desktop shells and the `@engine/bridge/*` contract each one implements.
- [`RULE_DETAILS.md`](./agent/rules/RULE_DETAILS.md) — late-biting rule detail moved out of `AGENTS.md`: coverage timing, baseline builds, budget re-records, skill publishing, landing follow-through.
- [`SHAPES_AND_WORDS.md`](./agent/rules/SHAPES_AND_WORDS.md) — The app's shapes and words, for anyone designing a module or the engine: the ten groupings, the two shapes the engine is missing, item versus event, the two kinds of file, and Kim's cull vocabulary.
- [`SILENT_CATCH_REASONS.md`](./agent/rules/SILENT_CATCH_REASONS.md) — the durable classification of silent `catch` clauses.
- [`SWEEP_RULED_OUT_AND_PHASES.md`](./agent/rules/SWEEP_RULED_OUT_AND_PHASES.md) — the merged sweep page: every landed fix and ruled-out surface with its evidence, plus the Phase 2 repo-inventory and Phase 3 live-environment tables.
- [`USER_TERMS.md`](./user-terms/USER_TERMS.md) — the owner's words for how work runs here: Work order, Full sweep, Merge Train and Housekeeping, each with one plain sentence and a link to the page that owns the detail.
- [`WORKER_UPDATE.md`](./agent/rules/WORKER_UPDATE.md) — `npm run check:worker-update`: builds two versions, serves the first, then the second at the same address, and says whether a reload picks the new build up, whether the old one stays in the cache, which build opens the deep links offline, and what a first visit does when the worker cannot install. Not in the gates, and why.
- [`WORK_ORDER_PROTOCOL.md`](./user-terms/WORK_ORDER_PROTOCOL.md) — The startup `PLANS:` check, handoff YAML schema, decision-ledger milestone, resume and clear rules.
- [`ASSISTANT_ROUND.md`](./agent/rules/ASSISTANT_ROUND.md) — The brief rule that briefs vary what shape of work they ask for, then the `AR:` and `WO:` assistant-round reply shapes: when the owner-facing block is dropped and how a `WO:` round replies.

### Per-platform deltas

These pages are not rules of their own: each is the short delta that a generated primer for one
assistant embeds. Edit the page, never the primer.

- [`agent/platforms/freebuff.md`](./agent/platforms/freebuff.md) — Freebuff-only delta: one-line verdict, five-minute shell, sandbox reset, single Cloud browser, `cloud_git`.
- [`agent/platforms/gemini.md`](./agent/platforms/gemini.md) — Gemini / AI Studio / Antigravity delta: startup check, plan claims, auto-handoff schema, resume and cleanup.
- [`agent/platforms/claude.md`](./agent/platforms/claude.md) — Claude Code delta, embedded after the engine digest in `CLAUDE.md`.
- [`agent/platforms/copilot.md`](./agent/platforms/copilot.md) — GitHub Copilot delta, embedded after the engine digest in `.github/copilot-instructions.md`.
- [`agent/platforms/cursor.md`](./agent/platforms/cursor.md) — Cursor delta, the body of `.cursor/rules/project.mdc`.
- [`agent/platforms/windsurf.md`](./agent/platforms/windsurf.md) — Windsurf delta, embedded after the engine digest in `.windsurfrules`.
- [`agent/platforms/cline.md`](./agent/platforms/cline.md) — Cline delta, embedded after the engine digest in `.clinerules`.
- [`agent/platforms/roo.md`](./agent/platforms/roo.md) — Roo Code delta, embedded after the engine digest in `.roorules` and its byte-identical twin `.roo/rules/project.md`.
- Generated primers (`GEMINI.md`, `FREEBUFF.md`, `CLAUDE.md`, Copilot, Cursor, Windsurf, Cline, Roo) are rendered from these pages by `npm run regen:agent-config`; edit the page, never the primer.

### Contracts

- [`contracts/store-contract.md`](./contracts/store-contract.md) — the `useWorkspaceStore`
  public surface, its 205-key snapshot and the required changelog. `npm run verify:contract` fails
  when the snapshot and this file disagree.

### Security and owner checks

- [`THREAT_MODEL.md`](./THREAT_MODEL.md) — the durable asset, adversary, trust-boundary and
  hardening baseline; the sweep's `hardening-check` re-verifies it.
- The human queue lives in one markdown file: [`HUMAN_QUEUE.md`](../HUMAN_QUEUE.md), with an
  explicit `hard`/`soft` tier on each row. `src/domain/humanAttentionRegister.ts` mirrors it for
  the Admin page, `npm run owner:queue` and the daily digest, and `npm run verify:human-register`
  fails when the markdown and the code list disagree.

### Decisions (ADRs)

- [`decisions/0001-destructive-restore.md`](./decisions/0001-destructive-restore.md) — every
  destructive restore goes through one orchestrator, in one order.
- [`decisions/0002-platform-depth-gates.md`](./decisions/0002-platform-depth-gates.md) — what each
  depth gate fails on, and the two rules that keep its ceilings honest.
- [`decisions/0003-retire-pre-rename-storage-names.md`](./decisions/0003-retire-pre-rename-storage-names.md)
  — the old names are retired outright: no compatibility readers, no copy migration.
- [`decisions/0004-defer-history-rewrite.md`](./decisions/0004-defer-history-rewrite.md) — the
  historical spelling stays in git history; deferred indefinitely, for stated reasons.
- [`decisions/INDEX.md`](./decisions/INDEX.md) — short index of the decision ledger, one line per row.
- [`decisions/decisions.json`](./decisions/decisions.json) — the decision ledger: every settled
  cross-cutting choice as a `soft`, `rule` or `gated` row, seeded from the four ADRs above plus the
  repo-wide boundaries. `gated` rows name the npm gate that fails when the decision is undone, and
  `npm run verify:decisions` checks the whole file (schema, ids, dates, `supersededBy`, paths, gates
  and the on-disk invariants). Build-excluded: only `tsx` reads it.

### Plans and handoffs

- Work orders, handoffs and plans live in `AskKim/staging` `plans/`. They are read-only from A3-5;
  a plan edit goes on the wire for an assistant to apply.
Claims and plan files live with the plans in `AskKim/staging` `plans/`.
- [`plans/suggestions-backlog.md`](./plans/suggestions-backlog.md) — the owner's scratch pad of
  unimplemented suggestions, worked one entry at a time.

### Release and operations

- [`HOW_TO_UPDATE_RELEASE_FROM_MAIN.md`](./HOW_TO_UPDATE_RELEASE_FROM_MAIN.md) — promoting `main`
  to the frozen `release` presentation branch.
  and which local gate it mirrors.
- [`DEPLOY_WHAT_PUBLISHES_WHAT.md`](./DEPLOY_WHAT_PUBLISHES_WHAT.md) — the three copies of
  `deploy-pages.yml` side by side: what starts each, what each publishes, its URL, whether search
  engines may index it, its base path, and the rule that the live `release` and `main` stay Kim-only.
- [`../.github/WORKFLOWS_GUIDE.md`](../.github/WORKFLOWS_GUIDE.md) — the same workflows as a
  beginner's click-by-click guide.
- [`FULL_SWEEP_SKILL.md`](./FULL_SWEEP_SKILL.md) — the portable audit routine mirrored by
  `AGENTS.md` §"Full sweep".
- [`RECEIPTS_SKILL.md`](./RECEIPTS_SKILL.md) — the portable, non-blocking evidence-report rule
  mirrored by `AGENTS.md` §"Receipts" and pasted into prompts outside this repo.
- [`AGENT_RULES_GENERATED_FILES.md`](./AGENT_RULES_GENERATED_FILES.md) — the ledger merge plumbing,
  the claim pairing and the entry-id procedure that used to sit in `AGENTS.md` §6.

## Generated files: never hand-edit

| File | Regenerate with |
| --- | --- |
| `../MODULES.md` | `npx tsx scripts/list-modules.ts --write` |
| `../dist/robots.txt`, `../dist/sitemap.xml` | `npm run build` (values come from `package.json#homepage`) |

`npm run verify` re-renders the generated documents from their sources and reports every line that
drifts, so a hand edit cannot survive a gate run. A prompt guardrail or an app-wide decision is a row
in [`decisions/decisions.json`](./decisions/decisions.json), gated by `npm run verify:decisions`.

## Operator pages shown in Admin

[`PRE_RELEASE_DEVICE_VERIFICATION.md`](../src/app/adminDocs/PRE_RELEASE_DEVICE_VERIFICATION.md) is the pre-release browser and
device sweep: the external test tools, the legacy engine matrix, the offline and storage round-trip
checks, and the sign-off gate before merging to `release`. It is the owner's process document and is
shown at **Admin → Pre-release verification**, bundled with the Admin chunk only.

The Admin **Run** page (`src/components/RunPage.tsx`) reads three short pages from the same folder:
[`RUN_RULES.md`](../src/app/adminDocs/RUN_RULES.md) (what one run does, and the two facts the decision
table does not hold), [`SOURCES_AND_TRAPS.md`](../src/app/adminDocs/SOURCES_AND_TRAPS.md) (the source
ladder and the traps), and [`RUN_PERMISSIONS.md`](../src/app/adminDocs/RUN_PERMISSIONS.md) (whose
permissions the page talks about, and where each list lives). They point at
`decisions/decisions.json` instead of copying it.

## Agent expectations

[`AGENT_EXPECTATIONS.md`](../src/app/adminDocs/AGENT_EXPECTATIONS.md) is the one-page how-to for picking up work —
where the queue is, how to claim an order and read its heartbeat, the four commands in order, landing on
`main` and looking at the changed screen, which repo is live, and what needs the owner (the release pin and the
`[OWNER]` rows) — plus the two rules every agent here is held to: verification is reported as one line, and
pushback is expected rather than tolerated. The binding text is in `../prompts/master_system_prompt.md` §1 and `../AGENTS.md` §1, pinned
by `PRM-015` and `PRM-016`; the Admin screen shows this page in a modal, so it ships with the Admin
chunk and stops being requested when the admin module is hidden.

[`MISSION_GOALS.md`](./MISSION_GOALS.md) is the paste-ready goal template for `/mission` runs: the
handoff it names, the gates and the landing that close a block, the self-solve default and the
conditions that still stop a run, and why the claim comes after the branches are clean.

## Module-level documentation

The layer and folder READMEs describe the code inside them:

- [`../sites/README.md`](../sites/README.md) — the hosted-build staging folder: manifest, Worker and the gitignored `public/` copy of `dist/`.
- [`../src/README.md`](../src/README.md) — the source root, the boot-locked entry files, and every layer.
- [`../src/app/README.md`](../src/app/README.md) — composition root and wiring.
- [`../src/app/ports/README.md`](../src/app/ports/README.md) — the capability ports screens are allowed to use.
- [`../src/components/README.md`](../src/components/README.md) — screens and shared UI pieces.
- [`../src/components/breeding/README.md`](../src/components/breeding/README.md) — the breeding module: screens, pairings and calendar parts.
- [`../src/components/coatExplorer/README.md`](../src/components/coatExplorer/README.md) — the Coat Explorer Sandbox split parts: the single-genotype editor, its data owner, its module id and its import rules.
- [`../src/components/diagnostics/README.md`](../src/components/diagnostics/README.md) — the crash-log and support panel parts: the binding hook, the nine cards, the support bundle and log transfer hooks, the types, the scoped cache reset and the herd tidy wizard.
- [`../src/components/facility/README.md`](../src/components/facility/README.md) — the facility pen editor parts: the inline pen editor, its draft state and save flow, its data owner, its module id and its import rules.
- [`../src/components/feed-ledger/README.md`](../src/components/feed-ledger/README.md) — the feed ledger re-export shim: the types and bindings re-exported from `@askkim/pedigree-feed`, its data owner, its module id and its import rules.
- [`../src/components/founderAndHeritability/README.md`](../src/components/founderAndHeritability/README.md) — the founder and heritability panel parts: the cohort chart and the pedigree founder section, its data owner, its module id and its import rules.
- [`../src/components/gettingStarted/README.md`](../src/components/gettingStarted/README.md) — the Getting Started split parts: the three steps, the start-mode form, the shared types and class strings, the screen hook, its data owner, its module id and its import rules.
- [`../src/components/home/README.md`](../src/components/home/README.md) — the Home landing screen parts: the summary strip, the Week Ahead agenda, the species cards and their alert boxes, the shared props type and class strings, its data owner, its module id and its import rules.
- [`../src/components/importExport/README.md`](../src/components/importExport/README.md) — the Import/Export Hub split parts: the screen state, the five data and action hooks, the Exporters section, its data owner, its module id and its import rules.
- [`../src/components/incoming/README.md`](../src/components/incoming/README.md) — the incoming file triage and converter parts: the triage drawer and the quick file converter panel, its data owner, its module id and its import rules.
- [`../src/components/journal/README.md`](../src/components/journal/README.md) — the Journal split parts: the editor, timeline, search and filter, summary stats and On This Day card, its data owner, its module id and its import rules.
- [`../src/components/mileageTax/README.md`](../src/components/mileageTax/README.md) — the Mileage & Tax panel parts: the toolbar, KPI cards, purpose breakdown, trip ledger, entry modal, shared props, state and action hooks, its data owner, its module id and its import rules.
- [`../src/components/pairingComparisonMatrix/README.md`](../src/components/pairingComparisonMatrix/README.md) — the pairing comparison matrix parts: the header, controls, candidate picker, summary, table, goal finder, host, shared types and index, its data owner, its module id and its import rules.
- [`../src/components/pedigreeOcr/README.md`](../src/components/pedigreeOcr/README.md) — the Pedigree OCR scanner panel parts: the four parts, shared props and the state hook, its data owner, its module id and its import rules.
- [`../src/components/printPreview/README.md`](../src/components/printPreview/README.md) — the print preview split parts: the footer action row, header badge, PDF warning banner, stage block, file-action guards, shared types and the file-action, logo, print-stage and zoom hooks, its data owner, its module id and its import rules.
- [`../src/components/quickJump/README.md`](../src/components/quickJump/README.md) — the Quick-Jump parts: the results list, shared data and types, and the index builder, its data owner, its module id and its import rules.
- [`../src/components/routeViews/README.md`](../src/components/routeViews/README.md) — the lazy route views: Admin, Development, Hide Module Helper, Prompts Directory, Settings, Suggestions Backlog and Workflows, their data owner, their module id and their import rules.
- [`../src/components/routes/README.md`](../src/components/routes/README.md) — the route table: one module per route, its labels, its props and its read-only contract, its data owner, its module id and its import rules.
- [`../src/components/schedulerGantt/README.md`](../src/components/schedulerGantt/README.md) — the scheduler Gantt parts: the implementation, chart, P2P drawer, print sheet button, lazy loader and shared drag state, its data owner, its module id and its import rules.
- [`../src/components/settings-sync/README.md`](../src/components/settings-sync/README.md) — the Settings & Sync parts: the overview panel, the identity, species standards, storage and memory, appearance, calendar, backup/install/shortcuts and desktop sandbox sections, the shared frame, types, classes and hooks, and the calendar sub-parts, its data owner, its module id and its import rules.
- [`../src/components/speciesMigration/README.md`](../src/components/speciesMigration/README.md) — the species migration dialog parts: the target species picker, migration preview, footer actions, shared styles and types, and the form state and rules hook, its data owner, its module id and its import rules.
- [`../src/components/storageStress/README.md`](../src/components/storageStress/README.md) — the Storage Stress parts: the panels, shared types, classes, formatting helpers, stress rows, last-run record, outside tools and the run hook, its data owner, its module id and its import rules.
- [`../src/components/tasks/README.md`](../src/components/tasks/README.md) — the Tasks parts: the CSV import card and the print button, its data owner, its module id and its import rules.
- [`../src/components/unifiedBackupVault/README.md`](../src/components/unifiedBackupVault/README.md) — the Local Backups (vault) parts: the header, warning and action cards, the vault list, the compare modal, the shared constants and helpers, and the controller hook, its data owner, its module id and its import rules.
- [`../src/components/wipedStorageRecovery/README.md`](../src/components/wipedStorageRecovery/README.md) — the wiped storage recovery parts: the three visual sections, the shared pieces and the recovery controller hook, its data owner, its module id and its import rules.
- [`../src/components/calendar/README.md`](../src/components/calendar/README.md) — the shared month grid: weekday header, day cells, moon and holiday markers, event chips and selected day, its data owner, its module id and its import rules.
- [`../src/components/development/README.md`](../src/components/development/README.md) — the developer console parts.
- [`../src/components/herd/README.md`](../src/components/herd/README.md) — the herd screen and animal profile parts.
- [`../src/components/speciesHubBlocks/README.md`](../src/components/speciesHubBlocks/README.md) — the species hub blocks.
- [`../src/components/speciesDashboard/README.md`](../src/components/speciesDashboard/README.md) — the split species dashboard parts: state hooks, handlers, empty state and hub view.
- [`../src/components/speciesEditor/README.md`](../src/components/speciesEditor/README.md) — the species editor modal split parts.
- [`../src/components/animalEditor/README.md`](../src/components/animalEditor/README.md) — the animal editor modal split parts.
- [`../src/components/animalPhotoGallery/README.md`](../src/components/animalPhotoGallery/README.md) — the animal photo gallery split parts.
- [`../src/components/backup/README.md`](../src/components/backup/README.md) — the backup preview and 3-2-1 safety check split parts.
- [`../src/components/calendarImport/README.md`](../src/components/calendarImport/README.md) — the calendar import review dialog split parts.
- [`../src/components/hub/README.md`](../src/components/hub/README.md) — the Import / Export Hub section, card and action units, their data owner and their module flag.
- [`../src/components/external-importer/README.md`](../src/components/external-importer/README.md) — the external platform importer parts: staging, mapping, preview, review and commit sections, their data owner and their module flags.
- [`../src/components/bench/README.md`](../src/components/bench/README.md) — the Bench screen, entry card, table mode and Quick Add parts, their data owner and their module flags.
- [`../src/components/pedigree/README.md`](../src/components/pedigree/README.md) — the Pedigree Explorer controls, canvas, dialogs and state hooks, their data owner, their module flags and their import rules.
- [`../src/components/tasksScreen/README.md`](../src/components/tasksScreen/README.md) — the Tasks screen panels, state hooks and shared helpers, their data owner, their module flag and their import rules.
- [`../src/components/shows/README.md`](../src/components/shows/README.md) — the Shows & Events modal, print preview, packing and transfer parts, their state and handler hooks, their data owner, their module flag and their import rules.
- [`../src/components/reportsScreen/README.md`](../src/components/reportsScreen/README.md) — the Reports screen directory, preview pane, results table, empty states and state hook, their data owner, their module flag and their import rules.
- [`../src/components/speciesMemo/README.md`](../src/components/speciesMemo/README.md) — the Species Memo editor, list, inline tokens and state hook, their data owner, their module flag and their import rules.
- [`../src/components/eLegs/README.md`](../src/components/eLegs/README.md) — the E-Legs ledger, leg row, row builder and state hook, their data owner, their module flag and their import rules.
- [`../src/components/judge/README.md`](../src/components/judge/README.md) — the Judge Notebook assignment modal, shows tab, notes field and shared types, their data owner, their module flag and their import rules.
- [`../src/components/suggestions/README.md`](../src/components/suggestions/README.md) — the Suggestions Backlog sections view, idea capture composer, shared classes and state hook, their data owner, their module flag and their import rules.
- [`../src/components/economics/README.md`](../src/components/economics/README.md) — the Economics & Yields ledger header bar, modals and form-draft helpers, their data owner, their module flag and their import rules.
- [`../src/components/breedingCalendar/README.md`](../src/components/breedingCalendar/README.md) — the Breeding Calendar split parts: header, summary strip, weather drawer, month grid, shared props and state hook, their data owner, their module flag and their import rules.
- [`../src/domain/README.md`](../src/domain/README.md) — the livestock and pedigree domain.
- [`../src/domain/importers/README.md`](../src/domain/importers/README.md) — import formats and their registry.
- [`../src/domain/importers/evans/README.md`](../src/domain/importers/evans/README.md) — the Evans XML reader: header, animals, links, counts, problems and the sparse import mapping.
- [`../src/domain/exporters/README.md`](../src/domain/exporters/README.md) — export formats and their registry.
- [`../src/domain/genetics/README.md`](../src/domain/genetics/README.md) — coat-colour genetics steps (species specs, parsing, inference, simulation).
- [`../packages/engine/src/engine/README.md`](../packages/engine/src/engine/README.md) — content-agnostic engine rules and map.
- [`../packages/engine/src/engine/storage/README.md`](../packages/engine/src/engine/storage/README.md) — storage contract, adapters, portable bundle interchange.
- [`../packages/engine/src/features/README.md`](../packages/engine/src/features/README.md) — reusable feature modules.
- [`../src/hooks/README.md`](../src/hooks/README.md) — the workspace store and its actions.
- [`../src/hooks/workspaceStore/README.md`](../src/hooks/workspaceStore/README.md) — the workspace-store slices.
- [`../src/native/README.md`](../src/native/README.md) — the bridge surface the Android shell calls.
- [`../src/storage/README.md`](../src/storage/README.md) — browser storage, SQLite split, workers.
- [`../src/utils/README.md`](../src/utils/README.md) — the swappable browser-edge helpers.
- [`../android-wrapper/app/src/main/java/org/askkim/pedigree/wrapper/README.md`](../android-wrapper/app/src/main/java/org/askkim/pedigree/wrapper/README.md) — the Kotlin bridges.
- [`../prompts/preflight/uni/scripts/readme.md`](../prompts/preflight/uni/scripts/readme.md) — the preflight tooling scripts.
- [`../scripts/README.md`](../scripts/README.md) — what each verification gate does.

### Tooling, wrappers and storefront

- [`../.github/README.md`](../.github/README.md) — what the CI workflows, guardrails and assistant instructions are.
- [`../prompts/README.md`](../prompts/README.md) — which prompt file binds an agent and which copies are superseded.
- [`../fastlane/README.md`](../fastlane/README.md) — the Play Store listing copy the APK ships with.
- [`../android-wrapper/README.md`](../android-wrapper/README.md) — the thin Android WebView shell and its bridges.
- [`../apple-wrapper/README.md`](../apple-wrapper/README.md) — the iOS/macOS `WKWebView` contract blueprint.
- [`../ios-wrapper/README.md`](../ios-wrapper/README.md) — the placeholder for future iOS build files.
- [`../desktop-wrapper/README.md`](../desktop-wrapper/README.md) — the Windows/macOS/Linux desktop blueprint.



- [`agent/findings/DATA-DICTIONARY-SETTINGS-2026-12-31.md`](./agent/findings/DATA-DICTIONARY-SETTINGS-2026-12-31.md) — Data dictionary for Settings and identity.

SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Tasks saved banner in view — 2026-12-23

**Last-Edited Timestamp:** 2026-12-23
**Job:** `TASKS-SAVED-BANNER-IN-VIEW-1` from `AskKim/staging` `plans/workorder-tasks-saved-banner-in-view.yaml` at staging commit `4ff0b7a`; claim `claims/freebuff-b817bfa267a888f20c373f7a.md` at staging commit `4639da5e2`.
**Base:** fresh `AskKim/A3-5` `origin/main` `58dc51172`; code commit `e2862949f` (`TasksScreen.tsx`, with `KNOWLEDGE_BASE.md` refreshed by the commit hook).
**Build walked:** keeper build from that tree, `dist/build.json`: entry `assets/index-D6LUaOp0.js`, `builtAt` `2026-12-23T02:08:47.774Z`, `commit` `e2862949`, `appVersion` `0.1.0-alpha.4`, `dev: false`; PWA precache `125 entries` / `4651.15 KiB`. Served at loopback `http://127.0.0.1:3031/`. The walk used the pre-merge build (code commit `e2862949f`, before merge `db1e9e49b`); the landing merge adds only this state page, its screenshots and the wire entry.
**Baseline build:** keeper build of `origin/main` `58dc5117`, `dist/build.json`: entry `assets/index-B1u8RP0b.js`, `builtAt` `2026-12-23T02:06:09.223Z`, `commit` `58dc5117`, PWA precache `125 entries` / `4650.59 KiB`.
**Browser:** Playwright headless Chromium, fresh browser context for each width and workspace. 390 × 844: Android phone UA, touch on, mobile on, DPR 2. 1280 × 900: desktop viewport, DPR 1. Each run finished Getting Started with the Rabbit sample workspace unless the empty workspace is named, opened `/tasks/`, pressed `Add Task`, filled `Walk test task` (priority `High`), scrolled the form bottom into view, pressed `Save Task`, and recorded 0 console errors and 0 page errors.

## PART 1 — FOR HUMANS

**Short answer:** on a phone, after `Save Task`, the page now scrolls up just enough that the whole `Task … saved.` banner sits below the sticky header while the new task row stays readable below it. Desktop does not move and the sentence is unchanged.

## Start of the fix

Finding 1 in `docs/agent/state/TASKS-WALK-1-2026-12-23.md` said the saved task banner sits above the scrolled phone viewport after `Save Task`.

- **Banner element:** the transient workspace action banner, a `role="status"` div carrying `store.statusMessage` and a `Dismiss` button with `aria-label="Dismiss save notice"` at `src/App.tsx:1445-1461`.
- **Container in `src/App.tsx`:** that banner sits inside the shared main content column `<main id="main-content" className="flex-1 w-full min-w-0 max-w-7xl mx-auto safe-area-inline pt-5 space-y-5 focus:outline-none">` at `src/App.tsx:885-888`, above the route view.
- **Sentence source:** `src/hooks/workspaceStore/useBreedingAndTasks.ts:96-99` (`Task ${task.title} saved.` plus ` Next due ${task.dueDateIso}.` when a due date exists). The sentence was not changed.
- **Before scroll positions at 390 (baseline build `assets/index-B1u8RP0b.js`):** with the form bottom in view, `scrollY` was **187** before pressing `Save Task` and **501** after pressing `Save Task`; the saved banner was at top **-123**, bottom **-57** (366 × 66), above the viewport. The new row title was at top 548. The earlier Tasks walk measured about 289 in its own run; the exact number moves with how far the form bottom is scrolled before the press; in both runs the banner ends above the viewport.
- **Before at 1280 (baseline build):** `scrollY` was **0** before and **0** after; banner top 160, bottom 206; new row title top 576. Desktop was already in view.

## Review of the fix

`src/components/TasksScreen.tsx` only: added `bringSavedTaskBannerIntoView` at lines 107-129 and called it at line 471 after a successful task save. On phone width (`window.innerWidth < 768`), after two animation frames it finds the saved `role="status"` banner, measures the sticky app header, and scrolls the page so the whole banner sits 8 px below that header. Desktop width returns before any scroll. The save sentence, the banner element and container, the held-done notice, delete and clear notices, and the backup reminder banner are unchanged.

| Width | Build | `scrollY` before `Save Task` | `scrollY` after `Save Task` | Saved banner on screen | New row on screen |
| --- | --- | --- | --- | --- | --- |
| 390 × 844 | fixed `assets/index-D6LUaOp0.js` | 187 | **314** | top 64, bottom 130, whole 366 × 66 banner below the 56 px sticky header | `Walk test task` title top 735, bottom 755; row title and metadata bottom 781, above the fixed bottom bar top 788 |
| 1280 × 900 | fixed `assets/index-D6LUaOp0.js` | 0 | **0** (unchanged) | top 160, bottom 206 (same as baseline) | title top 576, bottom 596 (same as baseline) |
| 390 × 844, empty workspace | fixed `assets/index-D6LUaOp0.js` | 187 | **251** (clamped by shorter page) | top 127, bottom 193, whole banner visible | whole row top 590, bottom 715, visible |

No sideways scroll at either width (`scrollWidth 390 / innerWidth 390`; `1280 / 1280`). Console errors: 0 at 390, 0 at 1280; page errors: 0. The new row title and its due/category/priority line stay readable in the same screen as the whole saved banner. The two owner decisions on the Tasks look page (desktop sub-44 px controls, soft border contrast) were not worked.

**Screenshots** in `docs/agent/state/tasks-saved-banner-in-view-2026-12-23/`:
- `tasks-saved-390.png`: 390 phone sample workspace, whole saved banner and new row in one screen after save.
- `tasks-saved-1280.png`: 1280 desktop sample workspace, unchanged layout after save.
- `tasks-saved-empty-390.png`: 390 empty workspace, same flow; the page is shorter so the scroll clamps at 251 and the whole banner and row are visible.

![Tasks saved banner and new row, 390](./tasks-saved-banner-in-view-2026-12-23/tasks-saved-390.png)
![Tasks saved banner and new row, 1280](./tasks-saved-banner-in-view-2026-12-23/tasks-saved-1280.png)
![Tasks saved banner and new row, 390 empty workspace](./tasks-saved-banner-in-view-2026-12-23/tasks-saved-empty-390.png)

## PART 2 — FOR AI / DEVELOPERS

## End of the fix

- **Source anchors:** `src/components/TasksScreen.tsx:107-129` (`bringSavedTaskBannerIntoView`), `:471` (call after `closeTaskForm()` on a successful save); `src/App.tsx:885-888` (main content container), `:1445-1461` (unchanged status banner); `src/hooks/workspaceStore/useBreedingAndTasks.ts:96-99` (unchanged sentence).
- **Not touched:** no keeper wording change, no new screen or setting, no dependency, no cap, ceiling, gate, boot lock or deploy file change, no prompt or `AGENTS.md` edit, no `AskKim/Pedigree` edit, no owner-decision work, and no new automated test (the placement is held by the 390 and 1280 browser walks; the existing Tasks tests pass). `TasksScreen.tsx` was the only app source change; `KNOWLEDGE_BASE.md` refreshed by the commit hook; docs are this page, its three screenshots, the three docs index rows and the `chats` wire entry.
- **Checks to run before landing:** `npx tsc --noEmit`, focused `npx vitest run src/components/__tests__/tasksScreen.render.test.tsx src/components/__tests__/saveFailureNotice.breedingTasks.render.test.tsx src/components/__tests__/tasksScreenPrintButton.render.test.tsx` (32/32 pass), `npm run build`, `npm run verify:gates`, `npm run verify:landing-tree`, `npm run verify:wire`, `npm run verify:wire-index`, `npm run verify:agent-doc-links`, `npm run audit:docs -- --check`, `npm run preflight:lint`, `npm run verify:agent-index`, `git diff --check`. Full test suite and `verify:coverage` were not run.
- **Landing and cleanup:** lands through the Merge Train; when landed, the staging claim is deleted and this plan moves to `plans/completed/`.

## Regression test — later same day

A later chat on fresh `origin/main` `ad5241fd8` (it already contains `e2862949f` and its merge `db1e9e49b`) confirmed the fix in the browser and added the automated test the fix did not carry:

- **Test:** `src/components/__tests__/tasksScreen.render.test.tsx` — `brings the saved-task banner below the sticky header on a phone, and leaves desktop scroll alone`. It mounts the same `role="status"` banner and a 56 px `header.sticky`, sets `window.innerWidth` 390 and `scrollY` 501 with the banner at top -123, submits the add form, flushes the two animation frames, and expects `scrollTo({ top: 314, left: 0, behavior: 'auto' })` (banner 8 px below the header). At 1280 it expects no `scrollTo`.
- **Red then green:** against `e2862949f~1` `TasksScreen.tsx` the test fails (`scrollTo` called 0 times); against `origin/main` `ad5241fd8` it passes (28/28 in the file).
- **Browser on `origin/main` `ad5241fd8`:** keeper build `assets/index-BPuCkb8P.js`, base `/`, 126 precache entries / 4653.86 KiB. 390 × 844: before `Save Task` `scrollY` 527; with the fix `scrollY` 314, banner top 64 / bottom 130 (366 × 66), new row title top 735. Before the fix, on the same flow, the banner sat top 15 / bottom 81 behind the 56 px sticky header (only 25 px visible). 1280 × 900: `scrollY` 0 before and after, banner top 160 / bottom 206, unchanged. 0 console errors and 0 page errors at both widths.
- **Screenshot:** `tasks-saved-390-main-ad5241f.png` (390 × 844, after `Save Task` on `origin/main` `ad5241fd8`).
- **Size:** test and docs only; no app source, budget, ceiling or record number changed. `verify:chunks` PASS with largest code chunk 370 KiB (`index-BPuCkb8P.js`) and precache 126 entries / 4656 KiB.

![Tasks saved banner and new row, 390, main ad5241f](./tasks-saved-banner-in-view-2026-12-23/tasks-saved-390-main-ad5241f.png)

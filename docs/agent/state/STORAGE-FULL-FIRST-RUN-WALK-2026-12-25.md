SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# STORAGE-FULL-FIRST-RUN-STALL-1 — browser walk of the fix (2026-12-25)

**Last-Edited Timestamp:** 2026-12-25

**Job:** look job, browser walk of the landed fix for `STORAGE-FULL-FIRST-RUN-STALL-1` (work order `AskKim/staging` `plans/workorder-storage-full-first-run-stall-1.yaml`). The previous fix report said real navigation from the wizard was not newly verified; this walk closes that gap. Docs only: no app code, no test, no gate, no prompt, no `AGENTS.md`, no deploy file changed.

**Base walked:** `AskKim/A3-5` `origin/main` `8565af041`, which contains merge `decbea1f0` and code commit `384aaa441`. This state page lands after the walk; the build walked did not include this page.

**Keeper build:** `npm ci` from lockfile, `npm run build` on `8565af041`, base `/`. `dist/build.json`: entry `assets/index-wxoh9nWI.js`, 377,666 B, sha256 `538ee9296f9102db8453ce8905f37c58ef6a9d72790c011b71e2e8fab31435d7`; `appVersion 0.1.0-alpha.4`; `builtAt 2026-12-25T09:04:44.477Z`; `commit 8565af04`; `dev false`. `dist/sw.js` 40,392 B, sha256 `0300db5d3a90cca1c07da6b5bdf771270c05c276aa624e56104738d60696beef`; PWA precache 123 entries / 4,658.51 KiB.

**Browser and server:** Playwright 1.65.2, headless Chromium `159.0.8154.6` (build 1255, `channel: 'chromium'`), one fresh persistent profile, viewport 390 × 844, DPR 2, mobile/touch, service workers allowed, `scripts/browser-harness.ts` `serveDist` on loopback. Not a real phone, installed PWA, Firefox, Safari or Android WebView.

**Build stamp used in every table:** `8565af04` / entry `assets/index-wxoh9nWI.js` / `builtAt 2026-12-25T09:04:44.477Z`.

## PART 1 — FOR HUMANS

**Short answer: the landed fix does NOT show on screen.** Under a full browser quota, `Finish setup` never shows the alert sentence and never shows the alert's own `Open Recovery & Backups` button. The screen stays on Getting Started step 3 with only the old top banner and `Not saved. Open the warning` after **30,028 ms** (no alert within 30 s). The only `Open Recovery & Backups` button on screen is the top banner's; tapping it changes the address to `/import-export/` but leaves Getting Started step 3 on screen — no Recovery & Backups screen opens. After freeing storage, tapping `Finish setup` again works: Home opens on All Species in 202 ms and the setup is saved.

**Why (code read after the walk, no code changed):** `src/App.tsx:940-942` wraps the call as `onComplete={async (choice) => { await store.completeGettingStarted(choice); }}`. That wrapper returns nothing. `GettingStartedScreen` reads the returned outcome (`src/components/GettingStartedScreen.tsx:310-328`) and shows the alert only when the outcome is `'storage-full'`; `undefined` never matches. `GettingStartedScreenProps.onComplete` also allows `void` (`GettingStartedScreen.tsx:59-61`), so `tsc --noEmit` passed and the component test passed because it handed the screen a mock that returns `'storage-full'`. Separately, `shouldShowFirstRunWizard` (`src/hooks/workspaceStore/workspaceRoutes.ts:116-121`) returns `needsGettingStarted` for every route, so `onOpenImport` → `openImportExportHub("imports")` / `openImportExportHub("backup")` changes the URL but the wizard stays mounted and hides the hub. Both gaps must close for the order's goal to hold.

### Verdict per numbered item

| Item | What was asked | Verdict | Evidence (build `8565af04`) |
| --- | --- | --- | --- |
| 1 | Build current `origin/main`, serve locally, Playwright headless Chromium at 390 × 844 with a fresh profile | **PASS** | `npm ci` + `npm run build` on `8565af041` exit 0; build stamp above; fresh persistent profile; viewport 390 × 844, DPR 2, mobile/touch; load 2,281 ms; heading `Welcome to The Free Pedigree Project`. |
| 2 | Walk first run under a full quota; fill storage near full before `Finish setup` the way the shape 8 page did; measure tap to alert in ms | **DONE** | Quota capped with CDP `Storage.overrideQuotaForOrigin` to `usage + 10,000 B` = **5,885,860 B** (usage 5,875,860 B), confirmed by `Storage.getUsageAndQuota` quota 5,885,860 B. Tap to alert: **no alert within 30,028 ms** (`alertMs` null). |
| 3a | Alert shows `Could not save your workspace to browser storage — storage is full. Free some space, or export a backup, then try again.` | **FAIL** | That sentence is absent after 30,028 ms. The only two `role="alert"` boxes are the top banner (`This app's storage in this browser is full. Free some space, or export a backup first.` with `Open Recovery & Backups` and `Dismiss`) and `Not saved. Open the warning`. |
| 3b | Keeper stays on step 3 | **PASS** | Screen still reads `GETTING STARTED · STEP 3 OF 3`, `Choose how to start`, `Finish setup` enabled. |
| 3c | `Open Recovery & Backups` button is there (the alert's button) | **FAIL** | 0 buttons under the alert (alert absent); 1 `Open Recovery & Backups` button on screen, the top banner's. |
| 4 | Click `Open Recovery & Backups`; say where the app goes and name the screen | **FAIL** | Clicked the only button on screen (top banner's). URL went `/` → `/import-export/`; title unchanged; screen stayed `Welcome to The Free Pedigree Project` (`GETTING STARTED · STEP 3 OF 3`), no `Import/Export` screen, no `02 · Imports`, no backup section. 1,538 ms after click. |
| 5 | Free storage, go back, tap `Finish setup` again; check Home, All Species, record saved | **PASS** | Quota override cleared (CDP quota back to 6,278,413,516 B; estimate quota 10,743,303,717 B, usage 5,885,477 B). Screen was still on Getting Started step 3 at `/import-export/`, so no back step was needed. Tap `Finish setup` → **202 ms** → URL `/`, title `All Species — The Free Pedigree Project`, heading `My Workspace — All Species`, status `Workspace ready. Register your first animal when you are.`, `Species (1)` Rabbit card. Reload (3,086 ms) stayed on `My Workspace — All Species`, not Getting Started: setup saved. |
| 6 | Record console errors, page errors and failed requests for each step | **DONE** | 0 console errors, 0 page errors, 0 failed requests, 0 HTTP 4xx/5xx responses at every step. |

**Item 4 detail:** with the alert broken, the walk clicked the top banner's `Open Recovery & Backups` button (which calls `openImportExportHub("backup")`). The wizard hold returns the same result for the alert's own button (`openImportExportHub("imports")`): the URL changes, the screen does not. So even after the outcome wire is fixed, the alert's button still will not show Recovery & Backups until the first-run route hold lets the hub show or setup is treated as done for navigation.

**Observation (not part of the six items):** after the successful setup and reload, the top full-storage banner was still on screen on Home (`This app's storage in this browser is full. Free some space, or export a backup first.`) even though the quota was freed before setup. The stored full flag was not cleared by the successful write or by reload.

### Walk table (build `8565af04`, entry `assets/index-wxoh9nWI.js`)

| Step | Action | Wait | What the keeper saw (exact words) | Verdict | Build stamp |
| --- | --- | --- | --- | --- | --- |
| Load | `goto /` at 390 × 844 | 2,281 ms | `Welcome to The Free Pedigree Project`; `GETTING STARTED · STEP 1 OF 3` | PASS | `8565af04` / `index-wxoh9nWI.js` |
| Steps 1–2 | `Continue` → `Continue` → choose `Add your first animal` | 500 ms (two 250 ms pauses) | `GETTING STARTED · STEP 3 OF 3`, `Choose how to start`, `Finish setup` present | PASS | `8565af04` / `index-wxoh9nWI.js` |
| Quota cap | CDP `Storage.overrideQuotaForOrigin` `quotaSize = usage + 10,000 B` | — | usage 5,875,860 B → quota 5,885,860 B (`Storage.getUsageAndQuota` quota 5,885,860 B) | — | `8565af04` / `index-wxoh9nWI.js` |
| Tap `Finish setup` | Tap under full quota | **no alert within 30,028 ms** | Still step 3. Banner `This app's storage in this browser is full. Free some space, or export a backup first.` with `Open Recovery & Backups` and `Dismiss`; under the button `Not saved. Open the warning`. No setup-failure alert sentence, no button under an alert. | **FAIL (items 2, 3a, 3c)** | `8565af04` / `index-wxoh9nWI.js` |
| Tap `Open Recovery & Backups` | Click the top banner button (the only one) | 1,538 ms | URL `/` → `/import-export/`; screen still `Welcome to The Free Pedigree Project`, `GETTING STARTED · STEP 3 OF 3`; no hub screen, no imports or backup section | **FAIL (item 4)** | `8565af04` / `index-wxoh9nWI.js` |
| Free storage | Clear quota override | 500 ms | CDP quota 6,278,413,516 B; estimate quota 10,743,303,717 B, usage 5,885,477 B | PASS (item 5 setup) | `8565af04` / `index-wxoh9nWI.js` |
| Tap `Finish setup` again | Tap at step 3 (still at `/import-export/`) | 202 ms | URL `/`; `My Workspace — All Species`; `Workspace ready. Register your first animal when you are.`; Rabbit `Open Hub`; `Start your herd` | **PASS (item 5)** | `8565af04` / `index-wxoh9nWI.js` |
| Reload | Reload Home | 3,086 ms | Stays `My Workspace — All Species`; not Getting Started; setup saved. Stale full-storage banner still shown. | **PASS (item 5)** | `8565af04` / `index-wxoh9nWI.js` |

### Steps to repeat

1. Fork/clone `AskKim/A3-5` at `origin/main` `8565af041` (or newer) into a fresh folder; run `npm ci` and `npm run build` (base `/`).
2. Serve `dist/` on loopback (the repo's `scripts/browser-harness.ts` `serveDist()` does this).
3. Start a fresh persistent Chromium profile with Playwright: `chromium.launchPersistentContext(profileDir, { channel: 'chromium', headless: true, viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, serviceWorkers: 'allow', args: ['--no-sandbox', '--disable-dev-shm-usage', '--disable-gpu'] })`.
4. Load `/` once and wait for the Getting Started heading. Attach a CDP session on the page (`context.newCDPSession(page)`).
5. Tap `Continue`, `Continue`, select the `empty` start radio (`input[name="getting-started-mode"][value="empty"]`).
6. Read `await page.evaluate(() => navigator.storage.estimate().usage)`. Cap the origin: `cdp.send('Storage.overrideQuotaForOrigin', { origin, quotaSize: usage + 10000 })`. Confirm with `Storage.getUsageAndQuota`. Note: the CDP parameter is `quotaSize`, not `quota`; a wrong name is silently ignored.
7. Time a tap on `Finish setup` with `Date.now()` until an element with `role="alert"` contains `Could not save your workspace to browser storage`, or 30 s passes. Check step text `GETTING STARTED · STEP 3 OF 3`, the alert sentence, and the button under the alert.
8. Tap `Open Recovery & Backups` (currently only the top banner has one). Read `page.url()`, the title and the screen heading after 1.5 s.
9. Free storage with `cdp.send('Storage.overrideQuotaForOrigin', { origin })` (no `quotaSize`). If the screen navigated away, go back; otherwise stay on step 3. Tap `Finish setup` and wait for the Getting Started heading to detach. Read the heading (`My Workspace — All Species`) and status line. Reload and confirm Home stays and Getting Started does not return.
10. Attach `console` (error), `pageerror`, `requestfailed` and response status ≥ 400 listeners per step; report counts per step.

### Limits

- One browser only: headless Chromium `159.0.8154.6` on Linux, Playwright 1.65.2. Not a real phone, installed PWA, Firefox, Safari, iOS WebView or Android WebView; no screen reader.
- One viewport: 390 × 844, DPR 2, mobile/touch emulation. The prior shape 8 walk was 1280 × 900.
- Storage was simulated with the CDP origin quota override (`quotaSize`), not by writing real data to the host disk. The override changes only the browser profile's origin quota; the host disk was not filled. `navigator.storage.estimate()` ignores the override, so the cap was confirmed with `Storage.getUsageAndQuota`.
- Only the `empty` first-run path was walked. The `sample` and `import` start choices were not walked, and the import/restore storage-full sentence and button from the same fix were not re-walked here.
- The alert wait used a 30,000 ms bound (same bound as the shape 8 page). No alert appeared inside it; the walk did not wait beyond 30 s.
- No screenshots were taken or committed (reports, not screenshots). One run.
- The walk script and profile were scratch in `/tmp` and were removed.

## PART 2 — FOR AI / DEVELOPERS

- **Root cause of the missing alert:** `src/App.tsx:940-942` `onComplete={async (choice) => { await store.completeGettingStarted(choice); }}` swallows the `GettingStartedSaveOutcome` promise result. In `src/components/GettingStartedScreen.tsx:308-328`, `finishOnboarding` does `const outcome = await onComplete(...)`; `undefined` matches neither `'storage-full'` nor `'failed'`, so `storageFullRefusal` stays false and the `role="alert"` block at `:693-712` never renders. `GettingStartedScreenProps.onComplete` at `:59-61` accepts `GettingStartedSaveOutcome | void | Promise<GettingStartedSaveOutcome | void>`, which is why `tsc --noEmit` did not catch the wrapper. The failing-first test in `src/components/__tests__/gettingStarted.render.test.tsx` passes `'storage-full'` from its own mock, so it does not exercise the `App.tsx` wrapper.
- **Root cause of the dead button:** `src/hooks/workspaceStore/workspaceRoutes.ts:116-121` `shouldShowFirstRunWizard(_route, needsGettingStarted)` returns `needsGettingStarted` and ignores the route; `App.tsx:653-657` uses it for `showGettingStarted`, and `App.tsx:932` renders the wizard instead of the route view. `App.tsx:224-230` `openImportExportHub(section)` sets `importExportInitialSection` and `store.setRoute(ROUTES.importExport)`; the wizard stays mounted, so the hub never shows while setup is unfinished. `GettingStartedScreen.tsx:701-703` wires the alert button to `onOpenImport` (`App.tsx:943` → `openImportExportHub("imports")`), which cannot show the hub under this hold.
- **Exact values (build `8565af04`):** load 2,281 ms; quota 5,885,860 B (usage 5,875,860 B, +10,000 B; `Storage.getUsageAndQuota` quota 5,885,860 B); tap to alert none within 30,028 ms; alert boxes present: `This app's storage in this browser is full. Free some space, or export a backup first.\nOpen Recovery & Backups\nDismiss` and `Not saved. Open the warning`; buttons on screen at refusal: `Open Recovery & Backups`, `Dismiss`, `Back`, `Finish setup`, `Open the warning`, `Details`, ``; click banner button → URL `http://127.0.0.1:<port>/import-export/`, title unchanged, heading `Welcome to The Free Pedigree Project`, screen still `GETTING STARTED · STEP 3 OF 3`; free quota → CDP quota 6,278,413,516 B, estimate quota 10,743,303,717 B, usage 5,885,477 B; second `Finish setup` → Home in 202 ms, URL `/`, title `All Species — The Free Pedigree Project`, heading `My Workspace — All Species`, status `Workspace ready. Register your first animal when you are.`; reload 3,086 ms → same Home, onGettingStarted false; reloaded top lines still include the full-storage banner.
- **Events:** all event buckets empty: 0 console errors, 0 page errors, 0 failed requests, 0 bad responses across load, first-run refusal, recovery click, free storage, second setup and reload.
- **Checks and landing:** docs only — this state page plus rows in `docs/README.md`, `docs/agent/README.md` and `docs/agent/LIVE_DOCS.txt`. No app code, test, gate, prompt, `AGENTS.md` or deploy file changed; the tree stayed quiet for the scorecard sweep. Landing through the Merge Train as one docs commit; merge commit and train wait reported in the chat reply. No work order was written to `AskKim/staging` from this chat (no write access); the finding needs a new work order.

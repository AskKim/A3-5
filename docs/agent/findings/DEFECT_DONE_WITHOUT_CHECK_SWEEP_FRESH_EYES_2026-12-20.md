SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Defect done-without-check sweep — fresh eyes (2026-12-20)

**Last-Edited Timestamp:** 2026-12-21

**State today (2026-12-21):** Two input counts changed after this landing. `src/domain/humanAttentionRegister.ts` now holds 59 open rows after `HUMAN-QUEUE-TIDY-1` on 2026-12-21 (H1 dropped 12 done rows and H2 merged four overlapping rows into two); before that `9b2f95e3c` removed two soft rows (`decision-herd-blank-sort-and-row-format` and `decision-herd-virtual-window-footer`). No test asserts the count; `src/components/__tests__/humanAttentionRegisterPage.render.test.tsx` reads `HUMAN_REGISTER_ITEMS` by id. The three 2026-12-19 keeper-walk findings pages now carry a `State today` table marking their findings fixed, added by `e7df1f60b` (docs-only, no test). The rest of this page stays as the dated sweep on `25d07ca1255`.

## PART 1 — FOR HUMANS

- **Chat and base:** `IDLE-SHAPE-19-1` on `AskKim/A3-5` `origin/main` `25d07ca1255dee511b425eb5c39e21451166758e` (fetched 2026-12-20), with `AskKim/staging` `main` `daef977ed7577b682f0463e70740efe419da29ca` for the plans. Shape 19 says: "The defect list swept for anything marked done without a check. Done when each one says whether a keeper could still hit it."
- **Defect list read:**
  - Open defect rows stay out because they are not marked done: `AskKim/buffy` `agent/FRIEND_READY_FLOOR.md` has 1 open row (C11) and 2 moot while hidden (C9, C19); its 29 closed rows were swept on 2026-12-19. `src/domain/humanAttentionRegister.ts` had 69 items and all 69 were open at this sweep; on 2026-12-21 after `HUMAN-QUEUE-TIDY-1` it has 59 open rows across twelve topic sections. The `OPEN` rows in the 2026-12-19 keeper-walk findings pages were open then and are now marked fixed by their `State today` tables (`e7df1f60b`). In `docs/agent/state/` (15 Markdown pages), `MODULE_KEEP_OFF.md` defect KOFF-1 has `verify:keep-off`, and `google-oauth-redirect-setup-2026-12-19.md` records `OAUTH-REDIRECT-BASE-1` fixed with tests.
  - Marked-done rows swept: **137 `[DONE]` rows in 14 files under `AskKim/staging` `plans/`**. `docs/agent/state/` has 0 `[DONE]` rows; only `REMAINING_WORK.md` mentions the tag twice in prose.
- **Result:** 137 rows checked.
  - **No check for the claimed fix: 5 rows** — `S1`, `S2` and `S4` in `plans/handoff-opfs-sahpool-hardening.yaml`, and `B1` and `B2` in `plans/workorder-agent-struggle-ledger.yaml`.
  - **Keeper risk in those 5 rows: none today.** The three OPFS pool rows name an adapter, probe, lease and tests that are not on `main`; the new pool driver is not shipped, so a keeper cannot reach those defects. `B1` and `B2` are plan-authoring tools; the plan queue is retired and a keeper does not run them.
  - **Known limits on rows that do have a check:** `workorder-android-sign-in-return.yaml` MainActivity row has the static `verify:android` gate, but phone runtime proof is the open A16 row. The Windows shell rows from PHASE 1 build through WIN-SANDBOXES-1 have Linux tests or a CI build, but no real Windows run; the open Windows run row owns that proof. `NETWORK-GAIN-LOSS-1-E` is marked done only for Bea's ruling; the missing plain offline sentence and Retry are an open TODO in staging plans, so a keeper can still hit that known gap.

### The five rows with no check

| Row | Claim | Check found | Keeper can still hit? |
| --- | --- | --- | --- |
| `handoff-opfs-sahpool-hardening.yaml` L6 `S1` | Added `probeOpfsSahPoolVfs()` and `src/engine/storage/sqliteOpfsVfsAdapter.ts`; probe and fake-VFS cases prove them. | None: both symbols/file are absent on `main`; no probe or adapter test exists; `verify:gates` does not cover absent code. | No — the new OPFS pool adapter is not on `main` and is unreachable. |
| `handoff-opfs-sahpool-hardening.yaml` L7 `S2` | Added a lifetime writer lease and read-only follower, with a two-context test. | None: no `ifAvailable` lease, follower code, quiet follower line or two-context test exists; gates, coverage, build and chunks pass without proving it. | No — the pool driver that needs the lease is not on `main`. |
| `handoff-opfs-sahpool-hardening.yaml` L9 `S4` | Pool init writes and checks a snapshot, runs `PRAGMA integrity_check`, has a timeout and falls back with `STORAGE_ADAPTER_FALLBACK`. | None: no pool-init snapshot, timeout, fallback or four acceptance cases exist; gates and coverage pass without proving it. | No — the pool driver is not on `main`; the existing SQLite path is unchanged. |
| `workorder-agent-struggle-ledger.yaml` L9 `B1` | Work-order protocol rule "quotes the command, not the figure"; cites `npm run verify:plan-freshness` PASS. | None now: `npm run verify:plan-freshness` is retired and its script is gone; `verify:gates` and `audit:docs` do not prove the rule. | No — plan-authoring protocol only; no keeper path uses it. |
| `workorder-agent-struggle-ledger.yaml` L10 `B2` | Freshness gate prints cited commands; cites `scripts/verify-plan-freshness.ts`, `scripts/plan-freshness-report.ts`, `verifyPlanFreshnessReport.test.ts` and `npm run verify:plan-freshness`. | None now: all three files and the command are gone from `main`; no replacement exists. | No — plan tooling only; plans moved to `AskKim/staging`. |

### Every `[DONE]` row

### `plans/handoff-opfs-sahpool-hardening.yaml`

| Row | Claim | Check found (test / gate / recorded proof) | Keeper can hit today? |
| --- | --- | --- | --- |
| L6 | S1 — the unreadable-snapshot overwrite | No check found: `sqliteOpfsVfsAdapter.ts`, `probeOpfsSahPoolVfs()` and the probe/adapter tests are absent on `main`; `verify:gates` does not cover absent code. | No — the new OPFS pool adapter is not on `main` and is unreachable. |
| L7 | S2 — writer lease and read-only follower | No check found: no lease/follower code (`ifAvailable`, the quiet follower line) and no two-context test exist; `verify:gates`, `verify:coverage`, build and `verify:chunks` pass without proving it. | No — the pool driver that needs the lease is not on `main`. |
| L9 | S4 — an init that cannot wipe the pool or block boot | No check found: no pool-init snapshot, timeout, fallback or four acceptance cases exist; `verify:gates` and `verify:coverage` pass without proving it. | No — the pool driver is not on `main`; the existing SQLite path is unchanged. |

### `plans/handoff-v4-boot-lock-shims-and-cutover.yaml`

| Row | Claim | Check found (test / gate / recorded proof) | Keeper can hit today? |
| --- | --- | --- | --- |
| L5 | C1 — enforce boot-lock shim parity | `npm run verify:boot-shims`; red-first rename proof recorded. | No. |
| L7 | C3 — validate standalone engine test suite | `npm run verify:extraction`; rehearsal of 45 files / 610 tests recorded. | No. |
| L10 | C6 — regenerate Pedigree ledgers and verify landing | `list-modules.ts --write`, `verify-inventory.ts --write`, `knowledge:write`; gates and build recorded green; coverage timeout recorded as host flake. | No. |

### `plans/handoff-v4-engine-extraction.yaml`

| Row | Claim | Check found (test / gate / recorded proof) | Keeper can hit today? |
| --- | --- | --- | --- |
| L22 | owner: decision-licence (owner-confirmed) | None needed — owner ruling, no code defect. | No. |

### `plans/handoff-v4-package-shell-and-gate-split.yaml`

| Row | Claim | Check found (test / gate / recorded proof) | Keeper can hit today? |
| --- | --- | --- | --- |
| L5 | P1 — framework package shell and manifest gate | `npm run verify:framework-manifest`; `verify:gates`; red-first broken wildcard proof recorded. | No. |
| L6 | P2 — split architecture test in two | `modularLayerArchitecture.test.ts`, `frameworkArchitecture.test.ts`; `verify:extraction`, `verify:gates`, tsc. | No. |
| L8 | P4 — targeted per-layer coverage floors | `npm run verify:coverage` exists and passes; note `adminPlanRunSummary.test.ts` named in the row no longer exists, but it was a flaky-test example, not this proof. | No. |
| L9 | P5 — centralise path-coupled gate scripts | `framework-paths.ts`; tsc, `verify:gates`, `verify:extraction`, `verify:layers`, `verify:inventory`, `verify:memory`, `verify:bundle-budget` recorded. | No. |
| L10 | P6 — audit decision invariants and regenerate ledgers | Ledger writes; `verify:android`, `verify:contract`, `verify:facades`, build, `verify:chunks`, `verify:hidden-omission` recorded. | No. |

### `plans/workorder-agent-struggle-ledger.yaml`

| Row | Claim | Check found (test / gate / recorded proof) | Keeper can hit today? |
| --- | --- | --- | --- |
| L6 | A1 — one page, one command per number | `npm run measure -- --list/--all/<name>` exists; `npm run verify:gates`; `scripts/measure.ts`. | No. |
| L8 | A3 — ruling for a red ceiling | Policy ruling; `npm run measure -- --headroom` prints the lines; no failure check needed. | No. |
| L9 | B1 — plan row quotes the command, not the figure | No check now: the named `npm run verify:plan-freshness` is retired and its script is gone; `verify:gates` and `audit:docs` do not prove the quoting rule. | No — plan-authoring protocol only; no keeper path; plan queue is retired. |
| L10 | B2 — freshness gate prints cited commands | No check now: `scripts/verify-plan-freshness.ts`, `scripts/plan-freshness-report.ts`, `verifyPlanFreshnessReport.test.ts` and `npm run verify:plan-freshness` are all gone from `main`; no replacement command exists. | No — plan tooling only; plans moved to `AskKim/staging` and no keeper path uses it. |
| L11 | C1 — wire size names base and direction | `verifyWireSizeClaims.test.ts` exists; `npm run verify:wire`, tsc and `audit:docs -- --check`. | No. |
| L13 | C3 — hidden module must not cost first paint | `verifyHiddenBoot.test.ts` and hidden-boot fixture exist; `verify:hidden-builds`, `verify:hidden-boot`. | No. |
| L14 | C4 — collected field has an owner or register row | `npm run verify:field-owners` gate exists with first-run/after counts recorded. | No. |
| L15 | C5 — landing must not sweep up a test-made file | `verify-landing-tree.ts` gate exists; live red-then-green proof recorded. | No. |
| L16 | C6 — two landings must not collide on the wire | `npm run verify:wire`, `verify:wire-index`; per-author wire shape in use. | No. |

### `plans/workorder-android-sign-in-return.yaml`

| Row | Claim | Check found (test / gate / recorded proof) | Keeper can hit today? |
| --- | --- | --- | --- |
| L4 | ExternalNavigationBridge.kt — `onOAuthRedirectIntent` | `npm run verify:android` PASS (24 checks); APK build run 49467522649 recorded. | No for the wire logic; phone runtime proof remains the open A16 row. |
| L6 | MainActivity.kt — redirect wiring | Static check found: `verify:android` reads `MainActivity.kt` (cold start, `onNewIntent`, parked flush); the row names no command and no runtime check. | Partly — static gate passes, but phone runtime proof is not done (open A16 row). |
| L8 | AndroidManifest.xml + wrapper README — redirect filter | `npm run verify:android` PASS. | No. |
| L10 | pedigreeBridge.ts — inbound `OAUTH_RESULT` | `pedigreeBridgePlatformCalls.test.ts` and `oauthRedirectPort.test.ts` exist; PASS recorded. | No. |
| L12 | googleCalendarClient.ts + cloudAppFolderSync.ts — native result | `googleCalendarOAuth.test.ts`, `cloudAppFolderSync.test.ts`, `cloudOAuthCallbackEffect.test.tsx`, `workspaceShellEffects.test.tsx` exist; PASS recorded. | No. |
| L14 | android-wrapper/README.md — OAuth section | Docs-only; no defect check needed. | No. |

### `plans/workorder-browser-libs-audit-size-and-c4.yaml`

| Row | Claim | Check found (test / gate / recorded proof) | Keeper can hit today? |
| --- | --- | --- | --- |
| L9 | J1 — make `verify:reflow-browser` runnable here | `npm run verify:reflow-browser` recorded PASS (42/58 measurements). | No. |
| L10 | J2 — hidden-build size defect without moving a ceiling | `npm run verify:hidden-builds` recorded PASS, 3 builds, 0 problems. | No. |
| L11 | J7 — audit build ceiling | `scripts/verify-audit-budget.ts` and `npm run build:audit` exist; owner decision recorded as derived ceiling. | No. |
| L13 | J4 — precache headroom survey | No code change or defect; measurements quoted from gate output. No check needed. | No. |
| L14 | J5 — revive hidden-build gate and re-record | `verify:hidden-builds`, `verify:audit-budget`, `verify:chunks`; figures re-recorded. | No. |
| L15 | J6 — close `all-content` boot leak | `npm run verify:hidden-builds` recorded PASS, 3 builds, 0 problems. | No. |

### `plans/workorder-durable-backup-now-1.yaml`

| Row | Claim | Check found (test / gate / recorded proof) | Keeper can hit today? |
| --- | --- | --- | --- |
| L8 | D1 — Back Up Now rescue button | `adminBackupNow.render.test.tsx` and `adminRescueBackupNow.render.test.tsx` exist; red-first tests and recorded offline walk. | No. |
| L9 | RESTORE-DROP-LIST-LONG-1 — cap long restore list | `importExportHubBackupRestore.render.test.tsx` exists; 4 files / 104 tests and 390/1280 measurements recorded. | No. |

### `plans/workorder-mvp-transfer-importers-and-photos.yaml`

| Row | Claim | Check found (test / gate / recorded proof) | Keeper can hit today? |
| --- | --- | --- | --- |
| L10 | T2a — starter CSV beside Herd import | Row names no command; linked state page names `hubImportsPanel.render.test.tsx` (exists) plus 8 focused files / 265 tests and 390/1280 looks. | No — the linked check exists and asserts the 2A button. |

### `plans/workorder-network-gain-loss-1.yaml`

| Row | Claim | Check found (test / gate / recorded proof) | Keeper can hit today? |
| --- | --- | --- | --- |
| L12 | NETWORK-GAIN-LOSS-1 — findings page updated | Docs-only record; facts carried by this plan and the after-tag plan; no code defect check needed. | No. |
| L13 | cold start offline | Recorded 390 x 844 offline browser walk (cold start, deep links). | No. |
| L14 | save mid signal loss | Recorded 390 x 844 offline browser walk (breeding, weight, task, animal saves). | No. |
| L15 | CSV import mid signal loss | Recorded 390 x 844 offline browser walk (CSV import). | No. |
| L16 | backup restore mid signal loss | Recorded 390 x 844 offline browser walk (JSON backup restore). | No. |
| L17 | photo add mid signal loss | Recorded 390 x 844 offline browser walk (photo add). | No. |
| L18 | OCR and feed/weather mid signal loss | Recorded weather walk; fixes C/G/F have tests named in rows 56, 58, 59; hidden OCR/feed absent. | No. |
| L19 | background update mid signal loss | Recorded dev-preview two-build browser walk (waiting worker, apply reload). | No. |
| L20 | reconnect after long offline | Recorded reconnect walk; multi-hour stretch not simulated (stated in row). | No. |
| L21 | Wi-Fi to cellular switch | Recorded simulated `navigator.connection` switch walk. | No. |
| L22 | airplane mode on and off | Recorded airplane-mode walk; deferred `NETWORK-GAIN-LOSS-1-E` stays open by ruling. | No for this walk; E is a separate known open deferral (row 60). |
| L23 | slow or flaky signal timeout | Fix G verified by `weatherDrawer.render.test.tsx` (row 59) and recorded walk. | No. |
| L24 | captive portal | Fix F verified by `weatherForecast.test.ts` (row 58) and recorded walk. | No. |
| L25 | wake from sleep stale connection | Recorded freeze/thaw simulated walk. | No. |
| L26 | background tab signal drop | Recorded hidden-tab simulated walk. | No. |
| L27 | Google Calendar and Drive sync offline | Fixes A/B have `taskCalendarActionsResiduals.test.ts` and `CloudAppFolderSyncPanel.test.tsx` (rows 54, 55) and recorded walks. | No. |
| L28 | phone walk repeated after fixes | Recorded repeated 390 x 844 online/offline walk. | No. |
| L29 | defect A — Google Calendar connect offline | `taskCalendarActionsResiduals.test.ts` red-first cases; recorded walk. | No. |
| L30 | defect B — Cloud Drive PKCE offline | `CloudAppFolderSyncPanel.test.tsx` PKCE offline case; render test. | No. |
| L31 | defect C — weather drawer offline | `weatherDrawer.render.test.tsx` offline case; recorded walk. | No. |
| L32 | defect D — crash-loop guard false trip offline | `bootGuardNetworkGainLoss.test.ts`; recorded walk. | No. |
| L33 | defect F — captive portal raw JSON error | `weatherForecast.test.ts` captive-portal case; recorded walk. | No. |
| L34 | defect G — timeout lacks Retry button online | `weatherDrawer.render.test.tsx` timeout case; recorded walk. | No. |
| L35 | defect E — ruling and handoff recorded | None needed for the ruling; the missing sentence and Retry are an open TODO in staging plans, not a checked fix. | Yes — the missing plain offline sentence and Retry remain, deferred by Bea ruling and tracked as an open TODO in staging plans. |
| L36 | docs pass three | Docs-only pass record; no defect check needed. | No. |
| L37 | case 16 — Kim 17:18 update chain | `serviceWorker.test.ts` recovery-shell case; recorded browser walk; fix 62d24601c. | No. |
| L38 | case 17 — Kim 17:31 slow/lag update | `adminBuildStamp.updateCheck.test.tsx` stalled-request case; merged browser walk. | No. |
| L39 | case 18 — rescue pages offline after failed update | Recorded offline rescue-page browser walk. | No. |
| L40 | case 19 — network comes and goes in a row | Recorded network on/off browser walk. | No. |
| L41 | case 20 — old offline defects re-run | 15 focused files / 195 tests recorded; recorded browser walks. | No. |
| L42 | case 21 — red-old checks per defect | Red-first checks named as remaining in the suite; recorded red/green proof. | No. |
| L43 | defect O — offline fresh reload shows 404 | `serviceWorker.test.ts` O case; recorded walk. | No. |
| L44 | defect P — stalled update check spinner | `adminBuildStamp.updateCheck.test.tsx` P case; recorded walk. | No. |
| L45 | bounce pass — aggressive network on/off, delay, stagger and hiccup walk | Recorded 390 x 844 bounce walk, 12 cases. | No. |
| L46 | defect Q — stale weather failure and Retry after reconnect | `weatherDrawer.render.test.tsx` two Q cases; recorded walk. | No. |
| L47 | bounce pass checks and docs | tsc, build, focused tests (6/6), repeated walk (12/12) recorded. | No. |
| L48 | defect H — first-visit page ignores later controllerchange | `controllerChangeReloadGuard.test.ts` H case; 5 files / 55 tests. | No. |
| L49 | defect I — weather cache clock skew | `weatherForecast.test.ts` two I cases; 19/19 tests. | No. |
| L50 | defect J — stale-shell reload marker clock skew | `staleShell.test.ts` two J cases; focused tests and budget recorded. | No. |
| L51 | defect K — cacheFirst quota failure | `serviceWorker.test.ts` two K cases red-first; focused 48/48. No browser walk (stated). | No. |
| L52 | defect L — registration.update hang | `pwaUpdateFinalSeams.test.ts` L case; focused 4 files / 31 tests. | No. |
| L53 | defect M — share-inbox partial read loses earlier files | `incomingFilePort.test.ts` two M cases; focused 2 files / 40 tests. No browser walk (stated). | No. |
| L54 | defect N — captive portal Date header sets clock skew | `pwaUpdateManager.test.ts` N case; focused 8 files / 278 tests. | No. |
| L56 | defect R — connectivity probe uses deep-path-relative version URL | `storageProtection.test.ts` R case; focused 3 files / 78 tests. No browser walk (stated). | No. |
| L57 | defect S — installer builds request has no timeout | `adminInstallerBuildsPage.render.test.tsx` S case; 390 x 844 walk. | No. |
| L58 | defect T — Admin network checks ignore Manual Offline Mode | Three tests (installerBuilds, AdminBuildStamp, installer builds page) red-first; 390 x 844 walk. | No. |
| L59 | defect U — weather location change sends two forecast requests | `breedingCalendarPanelFlows.render.test.tsx` two U cases; 390 x 844 walk. | No. |
| L60 | defect V — Manual Offline Mode is not synced across tabs | `storageProtection.test.ts` V case; 390 x 844 walk. | No. |
| L61 | defect W — build-stamp Reload wipes offline copies | `adminBuildStamp.updateCheck.test.tsx` two W cases; 390 x 844 walk. | No. |
| L62 | defect X — error responses feed Date-header clock skew in other callers | Four X tests across storageProtection, AdminBuildStamp, utilsFeaturesAppResiduals and cloudAppFolderSync; 8 files / 278 tests. | No. |
| L63 | defect Y — backward clock correction prunes the newest rolling backup | `storageProtectionRollingBackups.test.ts` Y case; build/chunks and 390 x 844 walk. | No. |

### `plans/workorder-spaghetti-shape-residuals.yaml`

| Row | Claim | Check found (test / gate / recorded proof) | Keeper can hit today? |
| --- | --- | --- | --- |
| L34 | W5 — remove wholly-unused imports | Live two-tab browser proof of the commit bus recorded; no automated test named. | No — the browser proof is recorded and source-only cleanup left behaviour tested by that proof. |
| L35 | W6 — repeated 10-line windows | Coat suite guard test and recorded 390 px browser look; scan has no npm re-run (stated). | No. |
| L36 | W2 — unused exports made local | tsc, focused vitest 20 files / 267 tests, gates/layers/landing-tree/docs/wire checks recorded; one pre-existing App pin mismatch noted. | No. |
| L37 | W3 — duplicated prop types and draft helpers | tsc, nine CRM/Breeding render suites 190 tests, 390 px browser look recorded. | No. |
| L38 | W4 — byte-identical helper pairs merged | tsc, 46 files / 842 tests, gates/chunks/budget recorded. | No. |
| L40 | W7 — module-local helper rules | tsc, print-preview suites 8 files / 131 tests, build/gates/chunks recorded. | No. |

### `plans/workorder-test-signals-and-fixtures.yaml`

| Row | Claim | Check found (test / gate / recorded proof) | Keeper can hit today? |
| --- | --- | --- | --- |
| L7 | F1 — useAccessibleDialog focus waits | `utilsFeaturesAppResiduals.test.tsx` red-first/green proof recorded (test file exists). | No. |
| L8 | F2 — CloudAppFolderSyncPanel port waits | `CloudAppFolderSyncPanel.test.tsx` red-first/green proof recorded (test file exists). | No. |
| L9 | F3 — animalEditor deep save waits | `animalEditor.deep.render.test.tsx` red-first/green proof recorded (test file exists). | No. |
| L10 | F4 — animalPhotoGalleryEdges port waits | `animalPhotoGalleryEdges.render.test.tsx` red-first/green proof recorded (test file exists). | No. |
| L11 | F5 — breedingScreen deep port waits | `breedingScreen.deep.render.test.tsx` red-first/green proof recorded (test file exists). | No. |
| L12 | F6 — componentsScreenPanelsResiduals port waits | `componentsScreenPanelsResiduals.test.tsx` red-first/green proof recorded (test file exists). | No. |
| L13 | F7 — componentsScreenResiduals port waits | `componentsScreenResiduals.test.tsx` red-first/green proof recorded (test file exists). | No. |
| L14 | F8 — crashErrorBoundaryBundleFailure state waits | `crashErrorBoundaryBundleFailure.render.test.tsx` red-first/green proof recorded (test file exists). | No. |
| L15 | F9 — developmentPanels quota probe wait | `developmentPanels.render.test.tsx` red-first/green proof recorded (test file exists). | No. |
| L16 | F10 — developmentScreen deep port waits | `developmentScreen.deep.render.test.tsx` red-first/green proof recorded (test file exists). | No. |
| L17 | F11 — diagnosticsAndSupportPanel deep port waits | `diagnosticsAndSupportPanel.deep.render.test.tsx` red-first/green proof recorded (test file exists). | No. |
| L18 | F12 — economicsLedger port waits | `economicsLedger.render.test.tsx` red-first/green proof recorded (test file exists). | No. |
| L19 | F13 — externalImporterPanel deep parse waits | `externalImporterPanel.deep.render.test.tsx` red-first/green proof recorded (test file exists). | No. |
| L20 | F14 — externalImporterPanel parse waits | `externalImporterPanel.render.test.tsx` red-first/green proof recorded (test file exists). | No. |
| L21 | F15 — feedLedgerWorkflows port waits | `feedLedgerWorkflows.render.test.tsx` red-first/green proof recorded (test file exists). | No. |
| L22 | F16 — healthReferencePanel deep port waits | `healthReferencePanel.deep.render.test.tsx` red-first/green proof recorded (test file exists). | No. |
| L23 | F17 — herdRegistry store write waits | `herdRegistry.render.test.tsx` red-first/green proof recorded (test file exists). | No. |
| L24 | F18 — importExportHubModes restore-refusal wait | `importExportHubModes.render.test.tsx` red-first/green proof recorded (test file exists). | No. |
| L25 | F19 — promptsDirectoryScreenFlows fetch waits | `promptsDirectoryScreenFlows.render.test.tsx` red-first/green proof recorded (test file exists). | No. |
| L26 | F20 — schedulerGanttResiduals port wait | `schedulerGanttResiduals.render.test.tsx` red-first/green proof recorded (test file exists). | No. |
| L27 | F21 — settingsAndSyncScreenFlows port waits | `settingsAndSyncScreenFlows.render.test.tsx` red-first/green proof recorded (test file exists). | No. |
| L28 | F22 — showsScreen save waits | `showsScreen.render.test.tsx` red-first/green proof recorded (test file exists). | No. |
| L29 | F23 — speciesDashboardResiduals print-state waits | `speciesDashboardResiduals.render.test.tsx` red-first/green proof recorded (test file exists). | No. |
| L30 | F24 — speciesDashboardScreenFlows reorder wait | `speciesDashboardScreenFlows.render.test.tsx` red-first/green proof recorded (test file exists). | No. |
| L31 | F25 — suggestionsBacklogWorkflows save/clear waits | `suggestionsBacklogWorkflows.render.test.tsx` red-first/green proof recorded (test file exists). | No. |
| L32 | F26 — suggestionsIdeasPort save/remove/clear waits | `suggestionsIdeasPort.render.test.tsx` red-first/green proof recorded (test file exists). | No. |

### `plans/workorder-unreachable-screens.yaml`

| Row | Claim | Check found (test / gate / recorded proof) | Keeper can hit today? |
| --- | --- | --- | --- |
| L13 | U1 — owner ruling on five hidden modules | Owner answer recorded in owner register; no code defect or check needed. | No. |
| L14 | U2 — measure hidden screens in audit build | `npm run build:audit` and reflow sweep recorded (54/70 measurements). | No. |
| L15 | U4 — Storage Stress page exists and walked | `storageStressPage.edge.test.tsx`, `verify:chunks`, recorded 390/1280 browser walk. | No. |
| L16 | U5 — Judge’s Notebook door under default settings | `componentsScreenPanelsResiduals.test.tsx`, `speciesPulseStrip.render.test.tsx`, recorded audit browser check. | No. |
| L17 | U6 — audit sweep reaches Judge’s Notebook | Recorded sweep measurement and `reflow-seed.json` line; evidence page in `AskKim/buffy`. | No. |
| L18 | U7 — Admin door in audit sweep | Recorded audit sweep PASS (70 then 74 measurements). | No. |
| L19 | U8 — EmptyWorkspaceNotice sentence | Recorded 390/1280 render check and `verify:chunks`. | No. |
| L20 | U3 — Calendar kept hidden by design | Owner decision recorded; no code change or check needed. | No. |

### `plans/workorder-windows-installer.yaml`

| Row | Claim | Check found (test / gate / recorded proof) | Keeper can hit today? |
| --- | --- | --- | --- |
| L4 | PHASE 1 — Windows shell built and unopened | CI build run 49501968556 with three artifacts recorded; no launch or tray/back-event check. | Yes on Windows — nobody has launched the shell; the open real-Windows run row owns proof. |
| L5 | PHASE 1 — app side matches the shell | Tests `googleCalendarOAuth`, `cloudAppFolderSync`, `desktopTauriInstallPrompts.render`, `reminderScheduler`, `pwaUpdateRemainder` all exist. | No for the listed app-side behaviour. |
| L6 | WIN-SIGNIN-LOOPBACK-1 — sign-in in the shell | `windowsShellSignInLoopback.test.ts` (10 cases), `googleCalendarOAuth.test.ts`, `cloudAppFolderSync.test.ts`, 9 Rust tests exist; Linux pass recorded. | Not proven on Windows — Tauri crate/browser callback wait on open run row. |
| L7 | WIN-PRINT-BOOTS-APP-1 — print window | `windowsShellPhase1.test.ts` (6 cases) and `shell_naming.rs` tests exist; Linux pass recorded. | Not proven on Windows — crate build and real print preview wait on open run row. |
| L8 | WIN-SAVE-CANCEL-1 — Save dialog cancel | `windowsShellPhase1.test.ts` (4 cases) and tsc recorded; no real Save dialog opened. | Not proven on Windows — real dialog waits on open run row. |
| L9 | WIN-FILENAMES-1 — Windows names and keys | `shell_naming.rs` 12 Rust tests recorded; no Windows write/dialog run. | Not proven on Windows — real Save dialog/storage write wait on open run row. |
| L10 | WIN-CSP-VERSION-1 — CSP and version drift | `windowsShellPhase1.test.ts` (4 cases), `verify:versions`, build, budget recorded; Cargo/tauri build not run. | Not proven on Windows — CSP/version-path compile waits on open run row. |
| L11 | WIN-WEBVIEW2-FIXED-1 — bundled WebView2 | `windowsShellPhase1.test.ts` WIN-WEBVIEW2 tests exist; no fresh workflow dispatch or Windows launch recorded. | Not proven on Windows — fresh dispatch and Windows 11 launch wait on open run row. |
| L12 | WIN-SANDBOXES-1 — separate sandboxes | `sandboxes.rs` (3 Rust tests), `windowsShellPhase1.test.ts`, `desktopSandboxSection.render.test.tsx` exist; Linux pass recorded. | Not proven on Windows — dispatch and Windows 11 run wait on open row. |
| L13 | LOW — print label and other shell checks | `builtServiceWorker.test.ts` (4), `adminBuildStamp.updateCheck.test.tsx` (17) and recorded base `/` build grep. | No. |

## PART 2 — FOR AI / DEVELOPERS

- **Base:** `AskKim/A3-5` `origin/main` `25d07ca1255dee511b425eb5c39e21451166758e`; `AskKim/staging` `main` `daef977ed7577b682f0463e70740efe419da29ca`. `docs/agent/state/` has 15 Markdown pages; only `REMAINING_WORK.md` contains `[DONE]` (2 prose mentions, not rows).
- **How rows were extracted:** from `plans/*.yaml` on staging, lines matching `^-\s*"?\[DONE\]` gave 137 rows in 14 files. Twelve other lines mention `[DONE]` only in prose (for example POST-RELEASE gates), so they are not rows.
- **How checks were found:** each named test file, script, `npm run` command and commit was checked against the `origin/main` tree and `package.json` with Git and Python. Missing test files were found only for `adminPlanRunSummary.test.ts` (row P4, a historical flaky-test example; its `verify:coverage` check exists) and `verifyPlanFreshnessReport.test.ts` (row B2). Missing commands were found only for `verify:plan-freshness` (rows B1, B2). Missing implementation symbols were `probeOpfsSahPoolVfs` and `sqliteOpfsVfsAdapter` (row S1) and the S2/S4 pool code and tests. No named commit hash is absent except run ids and mask values that are not commits.
- **What counts as a check here:** a named test file that exists, a gate or script command that exists, or a recorded browser walk / CI build / measured number in the row. Rows that are owner rulings, design decisions, docs passes or surveys need no code check and say so in the table.
- **Open defect rows:** `AskKim/buffy` `agent/FRIEND_READY_FLOOR.md` C11 is open, C9/C19 are moot while hidden, and 29 closed rows were swept in `AskKim/buffy` `agent/archive/findings/DEFECT_DONE_WITHOUT_CHECK_SWEEP_FRESH_EYES_2026-12-19.md`. `bun -e` import of `src/domain/humanAttentionRegister.ts` printed `items 69 open 69` at this sweep; on 2026-12-21 the same read prints 67 items and 67 open after `9b2f95e3c`. The three 2026-12-19 keeper-walk findings pages now mark their findings fixed (`e7df1f60b`), so they are no longer open rows.
- **Pass/fail count:** 132 of 137 rows have a check that exists; 5 do not (`S1`, `S2`, `S4`, `B1`, `B2`). No source, test, plan or target page was changed; this is a report-only findings page.

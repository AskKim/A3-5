SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Older-device and browser floor fresh-eyes read — 2026-12-17

**Last-Edited Timestamp:** 2026-12-17

## PART 1 — FOR HUMANS

This is a read-only check of
[`docs/agent/rules/OLD_DEVICE_AND_BROWSER_FLOOR.md`](../rules/OLD_DEVICE_AND_BROWSER_FLOOR.md)
on fresh `origin/main` `971642f42` (`971642f427457d9249fe39cf0fcb8a5eef744096`), fetched on
2026-12-17. All 223 lines (176 non-blank) were read in one pass; no part was skipped. Every path,
file name, command, browser and device row, gate, count, state, quoted word and pointer was checked
against the current tree, the archived source page in `AskKim/buffy`'s work shape was read, and the
browser-support claims were checked against current support tables. The source page was not edited;
docs only. No code or copy changed.

**Result: 5 breaks.**

| Lines | What the page says | What the tree shows | Fix in one sentence |
| --- | --- | --- | --- |
| 57-62, 184-191 | Part 1: "Apple devices also refuse to say how much memory they have: the two ways a page can ask exist only in Chrome-family browsers, so on every Mac, iPad and iPhone both answers are empty. Our code then guesses from the operating system version, and on a Mac that guess lands on the top tier..." Part 2 repeats "on every Mac, iPad and iPhone both signals are null. The tier then falls back to the OS version, and on desktop it lands on tier 5..." | `src/storage/deviceCapabilityDetector.ts:159-162` reads `navigator.deviceMemory` whenever it is present and lines 173-191 read `performance.memory` whenever it is present; there is no Apple check. Safari and every iOS browser lack both, but Chrome on macOS exposes both (`navigator.deviceMemory` from Chrome 63, `performance.memory` Chromium-only). `src/engine/primitives/deviceCapabilityTiers.ts:406-415` puts a desktop with null RAM and null heap straight on tier 5 in the final `else`; it does not read the OS version. Only the tablet branch (`:416-447`) and phone branch (`:456-475`) fall back to the parsed iOS/Android major. `getPhotoCacheBudgetForTier` (`src/hooks/workspaceStore/photoCacheBudget.ts:28-33`) does return 24 photos / 16 MiB for tier 5. | Say Safari and every iOS browser report neither signal, but a Mac running Chrome or Edge exposes them and the detector uses whichever is present; with no memory figure, desktop goes straight to tier 5 (`deviceCapabilityTiers.ts:406-415`) while tablet and phone fall back to iOS/Android version. |
| 131 | "`crypto.randomUUID` has a pure-JS v4 fallback in `src/domain/models/helpers.ts`." | The fallback exists (`generateUuid`, `src/domain/models/helpers.ts:103-114`), and the engine callers guard the API (`genericSync.ts:41`, `crossTabSync.ts:30`, `opfsStream.ts:120`). But shipped `src/components/breeding/KindlingCsvImportCard.tsx:55` passes `newId: () => crypto.randomUUID()` with no feature test, added in `ae5225ac6` on 2026-12-12; Chrome 68, Safari 12 and Firefox 63 on the syntax
floor have no `crypto.randomUUID` (Chrome 92 / Safari 15.4). | State that `crypto.randomUUID` has a fallback in `helpers.ts` and the engine callers guard it, but `src/components/breeding/KindlingCsvImportCard.tsx:55` calls `crypto.randomUUID()` directly; use `generateUuid()` or a feature test there. |
| 134-135 | "`showOpenFilePicker` / `showSaveFilePicker` (Chrome 86) are capability-tested in `src/engine/bridge/platformBridge.ts:211` before use." | `src/engine/bridge/platformBridge.ts:209-214` (`safeCheckFileSystemAccess`) tests only `typeof host?.showOpenFilePicker === 'function'`; `showSaveFilePicker` appears in no shipped source file and no script. It is only named in the comment at `src/engine/bridge/platformBridge.interface.ts:53`. | Say only `showOpenFilePicker` is capability-tested at `src/engine/bridge/platformBridge.ts:211`; `showSaveFilePicker` is only named in the interface comment and is not used. |
| 115-117 | "The browser gates — `scripts/verify-reflow-browser.ts`, `scripts/click-through-browser.ts`, `scripts/browser-harness.ts` — launch one Chromium, whatever the host installed." | `scripts/browser-harness.ts:5-12` is the shared harness for the two browser gates, not a gate itself. `scripts/proof-factory-reset-browser.ts:12-14,31-38` is a third browser check (`proof:factory-reset` at `package.json:95`) that also drives headless Chromium through the harness. All launch `chromium` from `playwright` (`browser-harness.ts:23,177`), not a host-installed browser. | Name the two gates and the shared harness, add the third browser check `scripts/proof-factory-reset-browser.ts` (`proof:factory-reset`), and say they launch Playwright's Chromium only. |
| 220-222 | "The pre-release verification page ... already lists the free real-device services — BrowserStack's open-source programme, TestingBot, Browserling — and a target legacy matrix." | `src/app/adminDocs/PRE_RELEASE_DEVICE_VERIFICATION.md` lists BrowserStack Open Source Program at line 14 (real legacy devices), TestingBot Open Source Program at line 15 (physical iOS/Android devices), and Browserling at line 16 as "instant, zero-signup 3-minute live virtual machines in older desktop browsers" — not real devices. The target legacy matrix is at lines 48-55 and the page path exists. No workflow in `.github/` names BrowserStack, TestingBot or Browserling. | Call BrowserStack and TestingBot the real-device services and Browserling a free 3-minute virtual-machine check for older desktop browsers. |

### Fix status (2026-12-17)

All five breaks still held on fresh `origin/main` `2fe311247d63f9f1d26b71fa719f400f669908e3` when
re-checked before the edit; none was moot. The source page was fixed in commit
`c1e4d8ebb695d51b9e6770edbd38a4350d1dddc`; no app code, copy, gates, workflows or other rules page
changed.

| Break (lines) | Status | Fix commit and result |
| --- | --- | --- |
| Apple memory and desktop fallback (57-62, 184-191) | Fixed | `c1e4d8ebb` — both parts now say Safari and every iOS browser report neither memory signal, a Mac running Chrome or Edge exposes them, and with no memory figure desktop goes straight to tier 5 (`deviceCapabilityTiers.ts:406-415`) while tablet and phone fall back to the iOS/Android version. |
| Unguarded `crypto.randomUUID` (131) | Fixed | `c1e4d8ebb` — the bullet now says the fallback exists and engine callers guard the API, but `KindlingCsvImportCard.tsx:55` calls `crypto.randomUUID()` directly with no feature test and must use `generateUuid()` or a feature test. |
| `showSaveFilePicker` not capability-tested (134-135) | Fixed | `c1e4d8ebb` — the bullet now says only `showOpenFilePicker` is capability-tested at `platformBridge.ts:211`; `showSaveFilePicker` is only named in the interface comment at `platformBridge.interface.ts:53` and is not used. |
| Browser gates list (115-117) | Fixed | `c1e4d8ebb` — the paragraph now names the two gates and the third browser check `scripts/proof-factory-reset-browser.ts` (`proof:factory-reset`), says all use the shared harness `scripts/browser-harness.ts`, and says it launches Playwright's Chromium only. |
| Browserling called real-device service (220-222) | Fixed | `c1e4d8ebb` — the paragraph now uses the pre-release page's own wording for what each service is: BrowserStack Open Source Program, TestingBot Open Source Program with physical iOS/Android devices, and Browserling as instant, zero-signup 3-minute live virtual machines in older desktop browsers. |

### What matched

- Page shape: SPDX header on lines 1-2, title on line 4, both PART 1 and PART 2 headings, 223 lines
  (176 non-blank), and one Markdown link `[IOS_STORAGE_ROUTING.md](./IOS_STORAGE_ROUTING.md)` that
  resolves to `docs/agent/rules/IOS_STORAGE_ROUTING.md`. The page is indexed in `docs/README.md`
  (rules table line 426 and working-documents list line 595) and `docs/agent/README.md` (rules table
  line 339); both existing row descriptions match the page topic. No bridge-repo name appears; the
  only AskKim text is the SPDX line.
- `**Last-Edited:** 2026-12-12` matches the content commits: `66bfb747c` and `d46927211` were made
  on 2026-12-13 02:37-02:39 UTC, which is 2026-12-12 20:37-20:39 CST. The only later commit is the
  docs sort move `ad82a13d3` on 2026-12-14.
- Floors: `vite.config.ts:910-911` has `build.target: ['es2018', 'chrome68', 'safari12',
  'firefox63', 'edge79']` and `cssTarget` with the same list minus `es2018`;
  `src/engine/primitives/deviceCapabilityProfile.ts:18-23` exports `GENERIC_BROWSER_WARN_FLOORS` with
  `ios: 15, safari: 15, chrome: 95, firefox: 102, android: 10`; the comparisons in
  `assessGenericBrowserCompatibility` (`:121-150`) use those thresholds and the App shows the notice
  (`src/App.tsx:1330-1350`). `package.json:152,165` pins Tailwind v4 (`@tailwindcss/vite ^4.3.5`,
  `tailwindcss ^4.3.3`).
- Floor gate: `npm run verify:browser-floor` (`package.json:89`, `scripts/verify-browser-floor.ts`,
  `scripts/gates.json:33`, `.github/workflows/ci.yml:212`) checks both targets and the warning
  comparisons, checks syntax floor not above warning floor, and checks the acknowledged CSS gap.
  `ACKNOWLEDGED_GAP` (`:49-77`) carries the exact quoted sentence, checked date 2026-12-02 and the
  owner's 2026-12-03 decision; a gap over 365 days fails (`:208-225`) and a closed gap leaves a stale
  acknowledgement failure (`:222-225`).
- CSS claim: `src/index.css:274` has the `forced-colors: active` block and `:681-698` has the `@supports
  not (height: 1dvh)` fallback rules; the `:root` custom-property tokens start at `:71`.
- Browser checks: no Firefox or WebKit launch exists in `scripts/`; the two gates and
  `proof-factory-reset-browser.ts` share `browser-harness.ts` and launch headless Chromium only.
- Runtime API guard list: `src/main.tsx:1` imports `./utils/es2018Shims` first; `es2018Shims.ts`
  defines `globalThis`, `Promise.allSettled`, `Object.fromEntries`, `Array.prototype.flat`/`flatMap`,
  `Array.prototype.at` (`:329`), `String.prototype.at` (`:427`), and `String.prototype.replaceAll`
  (`:416`). `structuredClone` has 25 hits, all in tests or
  `src/app/adminDocs/PRE_RELEASE_DEVICE_VERIFICATION.md:57`, never in shipped code.
  `navigator.locks` goes through `getSafeWebLocks` (`browserProbes.ts:144-157`) and
  `crossTabSync.ts` with a 5,000 ms timeout and fallback (`:25,40-45,108`); `requestIdleCallback`
  has the 3,500 ms fallback in `useIdleMaintenance.ts:154-176`, covered by
  `src/hooks/__tests__/idleMaintenanceEffect.test.tsx:222`; `ResizeObserver` is guarded by
  `typeof ResizeObserver === 'undefined'` at `src/utils/useVirtualWindow.ts:223`; `showOpenFilePicker`
  is checked at `platformBridge.ts:211` (break above covers `showSaveFilePicker`); the pure-JS UUID
  fallback is at `helpers.ts:103-114` (break above covers the unguarded caller).
- iOS storage: the `IOS_STORAGE_ROUTING.md` link resolves; that page holds the native SQLite route
  (`:29-37`); `src/storage/storageProtection.ts:88-90` keeps rolling backups in IndexedDB
  (`pedigree_rolling_backups`, store `snapshots`), which is the same browser storage ITP can evict.
- Gap 4: `docs/decisions/decisions.json:878-883` (`2026-12-07-opfs-sahpool-upgrade-path-not-floor`)
  makes `opfs-sahpool` a capability-probed upgrade path and keeps the whole-image `sql.js` writer as
  the supported fallback. `npm run verify:memory` (`package.json:104`) runs
  `scripts/verify-memory-budget.ts`, which runs `src/storage/__tests__/snapshotPreviewCapAdapter.test.ts`
  with `HERD_SIZE = 400` (`:57`) against a real `WebSqliteAdapter`/`sql.js` database (`:225-279`,
  `:300-347`). `photoCacheBudget.ts:28-33` returns 24 photos / 16 MiB for tiers above 3 and its
  comment contains the quoted "falls through to the largest budget".
- Item 5 gate: `scripts/verify-api-floor.ts` does not exist, `verify:api-floor` is absent from
  `package.json`, `scripts/gates.json` and `scripts/README.md`; `npm run verify:gates` exists. The
  pre-release path exists and has the services and legacy matrix noted above.

### Notes

- All 223 lines were read in one pass; no part was skipped.
- The pass is a read-only check. Historical or external claims that the tree cannot prove (WebKit's
  ITP rules, Home Screen eviction, WKWebView memory share, and "no release step has ever used" a
  device service) were checked against the current repo for references and not counted as false
  without evidence.
- The page's bridge-repo name is absent; this read used `AskKim/staging` as the current public bridge
  repo name only for judging references. The work-shape page was read from `AskKim/buffy`
  `agent/IDLE_WORK_SHAPES.md` (HTTP 200).

## PART 2 — FOR AI / DEVELOPERS

**Basis.** Fresh `origin/main` `971642f427457d9249fe39cf0fcb8a5eef744096` (`971642f42`), fetched on
2026-12-17 at branch prep. `docs/agent/rules/OLD_DEVICE_AND_BROWSER_FLOOR.md` is 223 lines / 176
non-blank; last content commit `d46927211` (2026-12-13 02:39 UTC = 2026-12-12 20:39 CST), moved in
`ad82a13d3` (2026-12-14). Read-only on the source page; docs only; no code, copy, gate or test
changed.

**Commands and probes.**

| Check | Result |
| --- | --- |
| `npm run rules:load` | PASS; receipt `/tmp/pf-rules-receipt.bb26a9e0ec59.json` |
| `npm run plans:sync` | PASS; HEAD at `971642f42`, 0 unlanded, 1 live claim, 1 stale |
| `git fetch origin main` | fresh `origin/main` `971642f427457d9249fe39cf0fcb8a5eef744096` |
| Work shape fetch | `https://raw.githubusercontent.com/AskKim/buffy/main/agent/IDLE_WORK_SHAPES.md` HTTP 200, 11,422 bytes |
| Target read | all 223 lines in one `read_files` call; 176 non-blank; one link resolves; no bridge-repo name |
| Vite / floor probe | `vite.config.ts:910-911` targets; `deviceCapabilityProfile.ts:18-23` warning floors; `verify-browser-floor.ts:38-77,120-240` checks and `ACKNOWLEDGED_GAP`; all match |
| Runtime API probe (`node` scans of `src`, `scripts`, `.github`) | `structuredClone` 25 hits all tests/admin doc; `navigator.locks` only guarded callers; `requestIdleCallback` 3,500 ms fallback; `ResizeObserver` guarded at `useVirtualWindow.ts:223`; `showOpenFilePicker` only at `platformBridge.ts:211`; `showSaveFilePicker` no code use; `crypto.randomUUID` direct call at `KindlingCsvImportCard.tsx:55` (break) |
| Browser script probe | `browser-harness.ts:5-12,23,177`; `verify-reflow-browser.ts:104,348`; `click-through-browser.ts:47,127`; `proof-factory-reset-browser.ts:12-38`; `package.json:91,94,95`; no Firefox/WebKit launch; no service name in `.github/` workflows |
| Storage / memory probe | `decisions.json:878-883`; `verify-memory-budget.ts:263-289`; `snapshotPreviewCapAdapter.test.ts:57,225-347`; `photoCacheBudget.ts:28-33`; `deviceCapabilityDetector.ts:159-191`; `deviceCapabilityTiers.ts:406-475` |
| Pre-release page probe | `PRE_RELEASE_DEVICE_VERIFICATION.md:14-17` services, `:48-55` legacy matrix; Browserling is virtual machines (break) |
| Git history | `git log --follow` for the page: `ad82a13d3`, `d46927211`, `66bfb747c`; `KindlingCsvImportCard.tsx` randomUUID added in `ae5225ac6` |
| Existing index rows | `docs/README.md:426,595`; `docs/agent/README.md:339`; new findings page, source page not edited |
| `npm run audit:docs -- --check` | run on this branch before landing; results are in the landing report |
| `npm run verify:agent-doc-links` | run on this branch before landing; results are in the landing report |
| `git diff --check` | run on this branch before landing; results are in the landing report |

**Line-by-line coverage.**

| Lines | Checked | Result |
| --- | --- | --- |
| 1-16 | SPDX, title, promise and three floor heights | match; title says five gaps; three floors match |
| 17-64 | promise bullets and five gaps | gap 1-4 match tree; gap 5 Apple memory/OS fallback has break at 57-62 |
| 66-82 | one new check and what waits on owner | 2026-12-03 decision matches; pre-release services exist |
| 86-101 | Part 2 date, three floors table, verify:browser-floor | date matches CST commits; table matches; script checks match |
| 103-111 | gap 1 acknowledgement quote and CSS fallback | quote matches `ACKNOWLEDGED_GAP`; forced-colors and dvh fallbacks exist |
| 113-137 | gap 2 browser gates and API guard list | browser list break 115-117; UUID break 131; file-picker break 134-135; other guards match |
| 139-166 | gap 3 iOS storage rule and link | link resolves; rolling backups in IndexedDB; native route in IOS page; external ITP claims not tree-proven |
| 168-195 | gap 4 OPFS fallback, memory gate, Apple memory | decision, 400-photo test, budget values and quote match; Apple memory/desktop fallback break 184-191 |
| 197-216 | item 5 API-floor gate shape | gate not built; absence confirmed in script/package/gates/README |
| 218-223 | what is not covered, pre-release services and matrix | path and matrix match; Browserling real-device wording break 220-222 |

**Checks for this findings page.** `npm run audit:docs -- --check`,
`npm run verify:agent-doc-links` and `git diff --check` run on this branch before landing; results
are in the landing report. The read changed no source page, code or copy; the fix follow-up changed
only the source page and this status, no app code, copy, gates or workflows.

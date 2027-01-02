SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Dev — Older devices and browsers: what we promise, and the five gaps

## PART 1 — FOR HUMANS

The app promises to work on old phones and old browsers. A keeper with a five-year-old Android
tablet in a barn is the person this promise is for. Today the promise is written down in three places
that do not agree, and none of them has ever been run on an old browser. This page states what we
promise, names five things we are overlooking, and gives the one new check that stops the newest
problem from coming back.

**What we promise today.**

- The app is built so that an old browser can read it. The build turns modern code into code that
  Chrome 68, Safari 12, Firefox 63 and Edge 79 can run.

- The app warns a keeper when their browser is older than Safari 15, Chrome 95, Firefox 102 or
  Android 10.

- Our styles, which come from a tool called Tailwind version 4, only work properly from Safari 16.4,
  Chrome 111 and Firefox 128.

Those three lines sit at three different heights. That is the first gap.

**The five gaps.**

1. **The middle band is untested.** A browser between the warning line and the style line — say
   Chrome 100 or Safari 15 — is told it is fine. Our colours and design tokens may not work there.
   The gap is already written down, with the owner's 2026-12-03 decision to keep it, so it is not
   hidden. What is missing is proof that the app still looks right in that band. Severity: **Medium**,
   because the app stays usable and readable, but it may look wrong.

2. **No old browser has ever run the app.** Every browser check we own runs one current Chromium.
   The old-browser floor is a build setting and nothing more. Nothing loads the built app in Chrome 68
   or Safari 12 and reports that it works. Severity: **High**, because we promise those browsers and
   have no evidence.

3. **A website on an iPhone or iPad is not a safe home.** Every browser there — Chrome, Firefox and
   Edge as much as Safari — has to use Apple's engine and Apple's rules, so this is a rule of the
   phone, not of one browser. Apple erases a website's saved data after seven days of browsing in
   which nobody taps the site. An app added to the Home Screen is exempt from that rule, but nothing
   stops the phone clearing it when space runs short, and Apple refuses our request to keep the data.
   Our rolling backups sit in the same storage, so they go with it. We already require native Apple
   storage in the iOS shell; a keeper using the website has no such route. Severity: **High**, not
   Critical: the installed app escapes the seven-day rule, and the app can steer a keeper there.

4. **Old browsers get the slow storage path.** The fast storage path, OPFS, only exists from Chrome 86
   and Safari 15.2. Below that the app keeps the whole database in memory and writes it out whole. So
   the exact browsers on our floor take the heaviest path, on the phones with the least memory. That
   path is not a fallback bolted on for old browsers: until recently it was the only path the app had,
   which is why the memory ceilings and the module switches exist at all. Our memory gate does run a
   full herd with 400 photos through it, but only as a test, never on a real old phone. Severity:
   **Medium**, because the result is a slow or crashing app, not lost data.

5. **Apple is tight everywhere, and we guess blind there.** Apple shares one pool of memory across
   the whole system, so an 8 GB Mac is as tight as a phone. Safari and every iOS browser report
   neither memory signal: `navigator.deviceMemory` and `performance.memory` are absent there. A Mac
   running Chrome or Edge exposes them, and the detector uses whichever is present. With no memory
   figure, desktop goes straight to tier 5 (`packages/engine/src/engine/primitives/deviceCapabilityTiers.ts:426-436`),
   which means the **biggest** photo cache, 24 photos and 16 MB; tablet and phone fall back to the
   iOS/Android version instead. The biggest cache is handed out exactly where nothing was measured.
   Severity: **Medium**, and the fix is small: unknown should mean a middle tier, with a keeper
   setting to go lower.

**One new check.** We already test for the locks API, the idle callback and the random UUID by hand,
each time an agent remembers. A static check makes it a rule instead: fail the gate when code calls a
web API that did not exist in Chrome 68 without a feature test in front of it. This is section 6 below.
It costs no runtime, and it protects every future feature.

**What waits on you.**

- Decide what the app says on an iPhone or iPad. The engine cannot be changed there, so the choice is
  wording and pressure: tell the keeper to add it to the Home Screen, and push an export before the
  installed copy becomes their only one. Changing browser does not help, and the page must not suggest
  that it does.

- Confirm the 2026-12-03 decision to keep the middle band still holds, now that the band is named as a
  gap with a severity rather than a note.

- Agree to one real old-browser session per release. The services for it are free for an open-source
  project and already listed in the pre-release page. The cost is time, not money.

## PART 2 — FOR AI / DEVELOPERS

**Last-Edited:** 2027-01-02. Read this before you claim the app "supports old browsers", and before
you add a web API call anywhere in `src/`.

### 1. The three floors, as measured

| Floor | Value | Owner file | What it decides |
| --- | --- | --- | --- |
| Syntax | `es2018, chrome68, safari12, firefox63, edge79` | `vite.config.ts` (`build.target`, `cssTarget`) | What the bundle's syntax can run on |
| Warning | ios 15, safari 15, chrome 95, firefox 102, android 10 | `packages/engine/src/engine/primitives/deviceCapabilityProfile.ts` | What the app calls "older" and warns about |
| CSS | safari 16.4, chrome 111, firefox 128 (`@property`, `color-mix()`) | Tailwind CSS 4, a dependency | What the generated utilities actually style |

`npm run verify:browser-floor` (`scripts/verify-browser-floor.ts`) asserts floors 1 and 2 still match
their owners, asserts the syntax floor never sits above the warning floor, and requires a written,
dated acknowledgment for any gap between floors 2 and 3. The current acknowledgment carries the
owner's 2026-12-03 decision to keep the degraded band rather than raise the warning floors. When the
gap closes, a leftover acknowledgment fails as stale.

Each machine-readable floor has one exported name the build or app and the gate both import:
`BUILD_SYNTAX_TARGETS` and `BUILD_CSS_TARGETS` in `scripts/buildTargets.ts` (used by `vite.config.ts`)
and `BROWSER_WARNING_FLOORS` in `packages/engine/src/engine/primitives/deviceCapabilityProfile.ts` (used by
`assessGenericBrowserCompatibility()`). The gate reads no config or source text, so an equivalent
rewrite of either file keeps the same answer.

### 2. Gap 1 — the middle band (Medium)

The acknowledgment states the risk in its own words: between the warning floor and the CSS baseline
"the generated utilities may not register custom properties or interpolate colours". The app's own
tokens, the `vh` fallbacks for `dvh` and the forced-colors block still apply, so the failure is ugly,
not blank.

What does not exist is evidence either way, because no check renders the app on a browser in that
band. Any fix here is a rendering check, and it belongs with gap 2, not with a code change.

### 3. Gap 2 — nothing runs on the floor (High)

The browser gates — `scripts/verify-reflow-browser.ts` and `scripts/click-through-browser.ts` — and
the third browser check `scripts/proof-factory-reset-browser.ts` (`proof:factory-reset`) all use the
shared harness `scripts/browser-harness.ts`, which launches Playwright's Chromium only, whatever the
host installed. That proves today's Chrome, and nothing about the floor.

Runtime APIs are the real floor risk, because `build.target` downlevels syntax only and never touches
an API. The current state, checked on 2027-01-02:

- `src/utils/es2018Shims.ts` is imported first in `src/main.tsx` and covers `globalThis`,
  `Promise.allSettled`, `Object.fromEntries`, `Array.prototype.flat`/`flatMap`, `Array.prototype.at`,
  `String.prototype.at` and `String.prototype.replaceAll`. That is the ES-method floor.
- `structuredClone` is used in shipped code only at `src/storage/webSqliteAdapter/webSqliteEntityWritesBodyBase.ts:50-52`,
  behind a `typeof structuredClone === 'function'` test with a JSON fallback; elsewhere it appears in tests
  and in `src/app/adminDocs/PRE_RELEASE_DEVICE_VERIFICATION.md`. Do not add it without a fallback; it is Chrome 98 / Safari 15.4.
- `navigator.locks` (Chrome 69, Safari 15.4) is used in `packages/engine/src/engine/storage/crossTabSync.ts` behind a
  probe with a timeout and a fallback path.
- `requestIdleCallback` (absent in shipping Safari) has a 3.5 s timer fallback in
  `src/hooks/workspaceStore/useIdleMaintenance.ts`, covered by
  `src/hooks/__tests__/idleMaintenanceEffect.test.tsx`.
- `crypto.randomUUID` (Chrome 92 / Safari 15.4) has a pure-JS v4 fallback (`generateUuid`) in
  `src/domain/models/helpers/clockAndIds.ts` (re-exported by `src/domain/models/helpers.ts`). The
  direct callers feature-test it (`src/domain/savedViews.ts:72`, `src/hooks/workspaceStore/pendingKeeperAction.ts:120`),
  and so do the engine callers (`packages/engine/src/engine/primitives/genericSync.ts:41`,
  `packages/engine/src/engine/storage/crossTabSync.ts:111`, `packages/engine/src/engine/storage/opfsStream.ts:140`).
  `src/components/breeding/KindlingCsvImportCard.tsx` now gets IDs through `generateUuid()` (`newId`, line 127).
- `ResizeObserver` (Chrome 64, Safari 13.1) is guarded by existence tests, for example at
  `packages/engine/src/utils/useVirtualWindow.ts:255`; the painter simply does not observe on an older engine.
- `showOpenFilePicker` (Chrome 86) is capability-probed in
  `packages/engine/src/engine/bridge/platformBridge.ts:213`; no shipped code calls it. `showSaveFilePicker` is only named in the
  interface comment at `packages/engine/src/engine/bridge/platformBridge.interface.ts:53` and is not used either.

So the discipline is real, and it is a habit, not a gate. That is the hole.

### 4. Gap 3 — iOS storage is a phone rule, not a Safari rule (High)

On iOS every browser is a host for Apple's engine: Chrome, Firefox and Edge run the same WebKit and
obey the same storage rules, so telling a keeper to change browser there achieves nothing. Corrected
on 2026-12-12 against WebKit's own documentation, which is stricter and kinder than the first draft of
this page:

- ITP deletes all script-writable storage — IndexedDB, `localStorage`, service worker registrations
  and Cache Storage — after seven days **of browser use** without user interaction on the site. The
  clock counts days the browser was used, not calendar days, and one tap resets it.
- **A web app added to the Home Screen is exempt.** WebKit states it twice: such an app runs outside
  the browser, keeps its own counter of days of use, and its domain is skipped by the deletion
  algorithm.
- The exemption is not durability. The system still evicts under storage pressure or a full disk, and
  `navigator.storage.persist()` is refused in a Home Screen app, so the copy stays best effort.
  Deleting the icon deletes the data with it.

So the exposure is exact and narrower than "iOS is unsafe": a keeper who uses the site in a tab can
lose everything, and a keeper who installs it escapes the seven-day rule but not eviction. The rolling
backups in `src/storage/storageProtection.ts` sit in the same storage either way. A backup that shares
fate with the original is not a backup. [`IOS_STORAGE_ROUTING.md`](./IOS_STORAGE_ROUTING.md) holds the
native SQLite route for the shell.

The fix is disclosure plus a push, not a code trick: no browser API on iOS survives eviction without a
shell. Steer a keeper to Add to Home Screen and push an export before the installed copy is the only
copy. Do not write a page that claims durability in a browser tab on iOS, and do not write one that
says another browser fixes it.

### 5. Gap 4 — the floor takes the heaviest storage path (Medium)

`docs/decisions/decisions.json` (the `opfs-sahpool` decision) makes the incremental OPFS driver a
capability-probed path and keeps the whole-image `sql.js` writer as the supported fallback whenever the
probe fails. OPFS arrives in Chrome 86 / Safari 15.2, so **every** browser on the syntax floor takes
the whole-image path: the database is held in memory and written out whole. `npm run verify:memory`
does run a 400-photo herd through the real `sql.js` path, so the bytes are measured in a test process.
What has never been measured is that path on a real low-memory device, where a 32-bit engine can refuse
to hand out one contiguous block that size.

Do not read this as "old browsers get a second-class mode". Until the OPFS work this was the only
storage path the app had, on every device. The tight memory ceilings and the module switches were
built for exactly these conditions, and they are what makes the floor usable rather than lucky. Two
consequences for anyone writing a work order here: a memory regression hits the floor first and
hardest, and the floor cannot be called supported while a module that cannot be switched off is
holding a large allocation.

**Apple is not only phones, and the default points the wrong way.** Apple shares one pool of memory
across the whole system, so an 8 GB Mac is as tight as a phone. Worse, Safari and every iOS browser
report neither memory signal: `navigator.deviceMemory` and `performance.memory` are absent there. A
Mac running Chrome or Edge exposes them, and the detector uses whichever is present. With no memory
figure, desktop goes straight to tier 5 (`packages/engine/src/engine/primitives/deviceCapabilityTiers.ts:426-436`),
which `getPhotoCacheBudgetForTier` (`src/hooks/workspaceStore/photoCacheBudget.ts`) maps to the
**largest** cache: 24 photos, 16 MiB; tablet and phone fall back to the iOS/Android version instead.
Its own comment admits it: a non-finite probe "falls through to the largest budget". So the biggest
cache is chosen exactly where nothing was measured, on the platform with the least spare memory.
Unknown should mean a middle tier, with a keeper setting to go lower. The shell matters too: a
`WKWebView` gets a smaller share than a browser tab, so the Apple shell must hold less than the
browser, never the
same. Before anyone claims the floor is supported, measure that case, or say plainly that a large
herd needs a newer browser.

### 6. The API-floor gate (new work, not yet built)

Shape, so a work order can be written from it:

- **What:** a static check over `src/`, as `scripts/verify-api-floor.ts` behind
  `npm run verify:api-floor`, added to `scripts/README.md` and to `npm run verify:gates`.
- **Input:** one table of web APIs with the first engine version that has them, starting with the ones
  named in section 3 plus `navigator.storage.persist`, `navigator.storage.estimate`,
  `IntersectionObserver`, `visualViewport`, `AbortSignal.timeout`,
  `Array.prototype.toSorted`/`toReversed`, `Intl.Segmenter` and `crypto.subtle.digest`.
- **Rule:** a call to an API newer than the syntax floor fails unless the same file contains a
  feature test for it (`typeof x === 'function'`, `'key' in obj`) before the call, or the symbol is
  registered in the shim allowlist with the shim file that provides it.
- **Honesty:** the allowlist is the only escape hatch and it names a file, so a future reader can see
  which shim covers which API. No inline comment can silence the gate.
- **Acceptance:** the gate fails on a deliberately added unguarded `structuredClone()` call on a test
  branch, passes on `main`, and lists the allowlist with the shim behind each entry.

Do not raise the syntax floor to make the gate quiet. The floor is the promise; the gate checks the
code keeps it.

### 7. What is not covered here

The pre-release verification page (`src/app/adminDocs/PRE_RELEASE_DEVICE_VERIFICATION.md`) already
lists the free services and a target legacy matrix: BrowserStack Open Source Program — free
lifetime access to real legacy Android devices (Android 8+), older iPhones/iPads and older desktop
browsers for public open-source repositories; TestingBot Open Source Program — free forever for
active open-source projects (AGPL-3.0 qualifies), with physical iOS/Android devices; and
Browserling — instant, zero-signup 3-minute live virtual machines in older desktop browsers (Chrome,
Firefox, Edge, Safari) to verify no white-screen crashes occur. Gap 2 is not a missing tool; it is
that no release step has ever used one of them. Wiring one of them into a release is an owner
decision about time, not capability.

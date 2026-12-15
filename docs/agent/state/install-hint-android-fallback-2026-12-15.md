# The install hint now shows on Android without a prompt

## PART 1 — FOR HUMANS

On an Android phone whose browser cannot fire the install prompt, the install reminder never
appeared. The gate required `canPromptInstall || isIos`, so an Android keeper with no prompt saw
neither the reminder nor its fallback. That is the keeper the hint was meant to help.

The gate now also accepts an Android browser that has a menu install path. An Android browser that
does not fire `beforeinstallprompt` shows the short fallback `Menu → Install app` — 18 characters,
down from the 31-character `Install from your browser menu`. It is the same single-line bar with
the same truncate class and height, so the bar does not grow while the two install states are
troubleshot. No new sentence was added.

The existing states are unchanged:

- iPhone still shows `Share → Add to Home Screen`.
- Android with a tappable install prompt still shows the `Install app for offline use` button.
- Native containers and installed PWAs still hide the reminder.
- A desktop browser without a prompt still shows nothing, as it does today.

Android WebViews (`; wv)`) and common in-app browsers (Facebook, Instagram, Line, Messenger,
Twitter, Snapchat, TikTok, Bytedance Webview, Pinterest) are excluded, because their menus do not
offer this install path. The exclusion list matches the existing settings install environment
detector.

## PART 2 — FOR AI / DEVELOPERS

### What hid it and what changed

- **Hidden condition:** `showInstallReminder` in `src/App.tsx` was
  `!hasNativeBridge && !isInstalled && (canPromptInstall || isIos)`. On Android where the browser
  never fires `beforeinstallprompt` (or where the prompt is unavailable), `canPromptInstall` is
  false and `isIos` is false, so the banner returned `null`.
- **New helpers in `src/storage/storageProtection.ts`:**
  - `isAndroidBrowser()` returns true for an Android user agent, excluding Android WebViews
    (`/;\s*wv\)/i`) and the same in-app browser tokens used by `detectSmartInstallEnvironment` in
    `src/components/settings-sync/settingsSyncTypes.tsx`.
  - `shouldShowInstallReminder(hasNativeBridge, isInstalled, canPromptInstall, isIos, isAndroid = isAndroidBrowser())`
    returns `!hasNativeBridge && !isInstalled && (canPromptInstall || isIos || isAndroid)`.
- **Gate:** `src/App.tsx` now calls `shouldShowInstallReminder(...)`; the boot-entry lock was
  re-pinned by `npm run relock:boot -- --write`.
- **Fallback copy:** `src/components/PwaInstallBanner.tsx` changed the non-iOS compact span from
  `Install from your browser menu` (31 characters) to `Menu → Install app` (18 characters). The
  row classes, `truncate`, title, dismiss control and wide (`sm` and up) sentence are unchanged.
- **Budget, modules and dependencies:** no budget, gate, prompt, scorecard, deploy file or keep-off
  list was touched; no module or dependency was added.

### Tests

Red first, then green in `src/components/__tests__/pwaInstallBanner.render.test.tsx` and
`src/storage/__tests__/storageProtection.test.ts`:

- Fallback shows when the prompt is unavailable on Android and not on desktop; native bridge and
  installed states also stay hidden.
- Android fallback text is exactly `Menu → Install app`, length 18, no longer than the old
  31-character line, and keeps `truncate`.
- `isAndroidBrowser()` accepts Android Chrome and rejects Android WebView, a Facebook in-app user
  agent and desktop Chrome.

First red run: 3 failed, 47 passed (50 total). Green after the change: 50/50. The install and guide
suites (banner, dialog, port, storage protection, binding residuals, settings flows) passed:
165 tests across 6 files.

### Browser check at 390 × 844

Checked in the cloud browser against the dev server on the final merged tree (after merging
`origin/main` `04a73f642`), using new pages at 390 × 844 with `navigator.userAgent` overridden
before app scripts:

| User agent / condition | What was seen |
| --- | --- |
| Android Chrome, no prompt event | Compact row at x 12, y 76, 366 × 26, text `Menu → Install app` (18 chars); no install button; one dismiss button |
| Android Chrome, synthetic `beforeinstallprompt` | Fallback gone; button `Install app for offline use` visible; one dismiss button |
| Windows desktop Chrome, no prompt | No install row, no menu fallback text, zero dismiss buttons |
| iPhone Safari, no prompt | Compact row 366 × 26, text `Share → Add to Home Screen` (26 chars); no install button |

**Could not emulate:** a real Android or iPhone device, real mobile browser chrome and menu items,
a real `beforeinstallprompt` event or native install dialog, Chromium client hints/`userAgentData`
(only `navigator.userAgent` was overridden), real WebView/in-app browsers, touch input, screen
readers or device font metrics. The synthetic prompt event only exercised the app's own state
transition. This is not a real-phone walk.

### Checks

- `npm run build`: exit 0, precache 129 entries (4401.89 KiB).
- `npm run verify:chunks`: PASS — 109 chunks, 628 static edges, 129 precache entries / 4404 KiB,
  boot 26 chunks / 1197 KiB, largest code chunk 372 KiB (`index-Cgsw9y6r.js`, 380,789 B), every
  budget held.
- `npx tsc --noEmit`: clean.
- `npm run verify:gates`: PASS.
- Budgets unchanged.

### Files touched

- `src/App.tsx`
- `src/components/PwaInstallBanner.tsx`
- `src/storage/storageProtection.ts`
- `src/components/__tests__/pwaInstallBanner.render.test.tsx`
- `src/storage/__tests__/storageProtection.test.ts`
- `src/domain/bootEntryLocks.ts`
- `EXTRACTION_INVENTORY.md`
- `KNOWLEDGE_BASE.md`
- `docs/agent/findings/KEEPER_WALK_SETUP_AND_FIRST_ANIMAL_2026-12-14.md`
- `docs/agent/state/install-hint-android-fallback-2026-12-15.md`

The wording options page named in the job,
`docs/agent/findings/INSTALL_HINT_WORDING_OPTIONS_2026-12-15.md`, was absent from the working tree
and from `origin/main` at `fc145197a`; the note was placed in finding 4 of the keeper walk page
and on this state page instead. Nothing waits on Kim.

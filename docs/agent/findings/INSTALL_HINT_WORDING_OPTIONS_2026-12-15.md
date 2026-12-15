SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Install-hint wording options — three candidates for Kim to choose

**Last-Edited Timestamp:** 2026-12-15

**Committed on a clean branch, not queued:** Kim delegated the pick, and the full set (a) + (b) + (c) is committed on a clean branch on 2026-12-15. `main` CI was green at `c16b1073b` (run `49485134312`), then `main` moved to `2eb18fc4e` and its CI failed (run `49487577047`); the newer tip `771b9c8dc` was still running, so the branch waits for a green `main` before queueing. Candidate (a)'s short Android no-prompt fallback `Menu → Install app` (18 characters) landed earlier as a stopgap in commit `279c849a5`; the full set now fills the bar, the tap line and the Device Setup card. See **Which candidate goes where** below.

## PART 1 — FOR HUMANS

**Status:** wording options only. No app code changed. **Kim picks the final words.** The fix lands in
a later chat with the words she picks. This page follows finding 4 of
[`KEEPER_WALK_SETUP_AND_FIRST_ANIMAL_2026-12-14.md`](./KEEPER_WALK_SETUP_AND_FIRST_ANIMAL_2026-12-14.md).

### What each surface says today at 390

**Build walked:** `v0.1.0-alpha.3`, build `86a0b3fb` (built 2026-12-15 01:56 UTC), served at base `/`
in this chat's preview, read in Chromium 158 with a Windows user agent at **390 × 686**. This is a
phone width, not a real phone. The iPhone and Android branches below were read from the source named
beside them; the cloud browser cannot change its user agent, so it showed the desktop branch. The
earlier keeper walk (`12c12f67` and `d44019fe`, at 390) is the source for the visible phone bar when
the browser install prompt is available.

| Surface | What it says today | Where |
| --- | --- | --- |
| Phone bar, prompt available | `Install app for offline use` (27 characters); hover `title`: `Add The Free Pedigree Project to your home screen for airplane-mode access and elevated storage lock.`; X button `Dismiss install offer` | `src/components/PwaInstallBanner.tsx` lines 25, 87; seen in the 2026-12-14 keeper walk |
| iPhone bar | Visible span `Share → Add to Home Screen` (26 characters, not a button); hover `title`: `Tap Share, then Add to Home Screen in Safari, so your offline database stays immune to 7-day tab cleanup.` | `src/components/PwaInstallBanner.tsx` lines 26, 91 |
| Android bar, prompt unavailable | Visible span `Install from your browser menu`; same `title` as the phone bar. **Not shown on screen today:** `showInstallReminder` in `src/App.tsx` line 703 requires `canPromptInstall \|\| isIos`, so an Android browser with no prompt gets no bar at all. | `src/components/PwaInstallBanner.tsx` line 91; `src/App.tsx` lines 702–705 |
| Wide banner (`sm` and up) | iPhone: `Protect Local Herd Data: Tap Share → Add to Home Screen on iOS Safari so your offline workspace database stays immune to 7-day tab cleanup.` Other: `Install Offline Workspace PWA: Add The Free Pedigree Project to your Home Screen / Desktop for airplane-mode access and elevated storage lock.` | `src/components/PwaInstallBanner.tsx` lines 111–125 |
| Install flow's tap line | **No in-app line appears.** Tapping the bar calls `promptInstall()`, which opens the browser's own install prompt (outside the DOM). On iPhone the bar is a non-tappable span; the separate header button `Install on iOS` opens a dialog headed `Install on iPhone / iPad` with three steps, the last saying `Open Pedigree from your home screen to use it in the workspace with zero cell signal.` | `src/App.tsx` line 1059; `src/storage/storageProtection.ts` lines 1040–1049; `src/components/PWAInstallButton.tsx` |
| Device Setup card, 390 collapsed | Row `A desktop or laptop computer`, button `Details`, close button `Close device capability notice` (`src/components/DeviceCapabilityCard.tsx`). On this desktop UA the expanded card shows `How to install here — Install from the address bar` and desktop steps. | Seen at 390 on build `86a0b3fb`; `src/components/DeviceCapabilityCard.tsx` |
| Device Setup card, iPhone branch | `How to install here — Add to Home Screen`; steps `Open the app in Safari.` / `Tap Share, then Add to Home Screen.` / `Launch it from the Home Screen; it opens as a web app with its own storage.`; next actions `Add it to the Home Screen before relying on it` — `Safari clears site data for sites it has not seen for about seven days; the installed copy is exempt.`, and `Keep a .ZIP or .JSON backup` — `iOS storage is lost if the Home Screen app is deleted or the device is reset.`; storage note `The installed web app has its own storage; a Safari tab does not, and is subject to the seven-day rule.` | `src/engine/primitives/browserRuntimeSurfaces.ts` lines 627–659, read from source |
| Device Setup card, Chrome Android branch | `How to install here — Install from Chrome`; steps `Open the app in Chrome.` / `Tap the install prompt, or menu → Add to Home screen → Install.` / `Launch it from the Home Screen or app drawer; Chrome installs a real Web App (WebAPK), not a bookmark.`; next actions `Install before you rely on it` — `Android clears site data under storage pressure; an installed Web App is far less likely to lose it.`, and `Keep a .ZIP or .JSON backup` — `An export is the only copy that survives an uninstall or a cleared browser.`; storage note `A WebAPK install plus a persistent-storage grant makes eviction unlikely, though not impossible.` | `src/engine/primitives/browserRuntimeSurfaces.ts` lines 515–550, read from source |
| Settings → Backup, Sync, Install & Shortcuts | Heading `OFFLINE APP INSTALLATION`; `Install App to Home Screen (Offline Mode)`; `Use your browser address bar install icon or menu (⋮) → Install App / Add to Home screen so Pedigree works reliably in Airplane Mode.` With a prompt available it instead says `Your Chromium browser supports direct one-tap offline installation. Tap Install App Now above for full-screen workspace mode and elevated storage protection.` | Seen at 390 on build `86a0b3fb`; `src/components/settings-sync/BackupInstallShortcutsSection.tsx` |

The `title` attribute is a hover tooltip. A phone cannot show it, so on touch the only visible words
are the bar line (and, on a phone, the Device Setup card when opened).

### Kim's constraints, in her words

> 1. The bar must NOT get longer or take more screen space. We are troubleshooting on phones in two install states, and a longer bar pushes the layout. Anything longer goes where it costs no space: the line shown when the keeper taps Install, and the Device Setup card.
> 2. The main reason to install is NOT offline. Kim wants it framed as "installing the app" so the herd is kept: a browser can be flushed and the herd lost. Offline is secondary.
> 3. Do not over-promise. An installed PWA is still browser storage, and browsers still apply their storage rules — iOS evicts aggressively. So the words must not say installing keeps the data safe or guarantees it. Installing helps; a backup is the only real promise. Kim's tone: we are not high on hype.
> 4. On iPhone the right action is Share → Add to Home Screen; on Android a browser-menu install. Both must stay correct.

### Candidate (a) — the shortest honest bar line

The bar keeps one line and does not grow. Platform branches:

| Platform | Candidate line | Characters | Promise risk |
| --- | --- | --- | --- |
| Android / Chromium, install prompt available | `Install app` | 11 | None. Shorter than today's 27-character line and drops the offline-only framing. |
| iPhone Safari (no prompt) | `Share → Add to Home Screen` | 26 | None. Unchanged action, correct for Safari. |
| Android, browser-menu route (only if the bar is shown without a prompt) | `Menu → Install app` | 18 | None. Names the menu route in fewer characters than today's fallback. |

No word in these lines promises that data stays. The reason moves to candidate (b) and (c).

### Candidate (b) — the tap line that carries the reason

Today this line does not exist in the app: the tap goes straight to the browser's install prompt.
Candidate text for the line shown when the keeper taps Install (Android) or in the place the iPhone
guide appears:

- **Android / Chromium:**
  `Installing the app adds it to your Home screen and helps this browser keep your herd. It also works offline. The browser can still clear its storage, so keep an exported backup.`
- **iPhone Safari:**
  `Tap Share, then Add to Home Screen. Opening from the icon helps Safari keep your herd; Safari clears site data for a tab it has not seen for about 7 days. It also works offline. Safari can still clear its storage, so keep an exported backup.`
- **Android browser menu:**
  `Open the browser menu and choose Install app (or Add to Home screen → Install). Installing helps Chrome keep your herd and works offline. The browser can still clear its storage, so keep an exported backup.`

**Words marked as promise risk:** `helps ... keep` is the only saving phrase; it must keep `helps`.
`keep your herd` alone reads as a promise and must not stand without `helps`. `offline` is stated as
a feature, secondary. `can still clear its storage` and `keep an exported backup` are the limit.
Do not use `protect`, `safe`, `immune`, `guarantee`, `prevent`, `lock`, `elevated` or `always`.

### Candidate (c) — the Device Setup card lines

Use the same frame in the card's install block and storage notes. Suggested lines by branch:

**iPhone Safari (`safari-ios`)**

- Heading: `How to install here — Add to Home Screen`
- Steps:
  1. `Open the app in Safari.`
  2. `Tap Share, then Add to Home Screen.`
  3. `Open it from the Home Screen icon. It works offline and helps Safari keep your herd.`
- Backup action: `Keep a .ZIP or .JSON backup` — `Safari can still clear its storage. An exported backup is the copy you control.`
- Storage note: `The installed app has its own storage and is exempt from Safari's 7-day tab cleanup. Safari still applies its storage rules and can clear it; an export is the only copy you control.`

**Chrome Android (`chrome-android`)**

- Heading: `How to install here — Install from Chrome`
- Steps:
  1. `Open the app in Chrome.`
  2. `Tap Install app, or open the menu and choose Add to Home screen → Install.`
  3. `Open it from the Home screen or app drawer. It works offline and helps Chrome keep your herd.`
- Backup action: `Keep a .ZIP or .JSON backup` — `Chrome can still clear its storage. An exported backup is the copy you control.`
- Storage note: `An installed Web App (WebAPK) is far less likely to lose its storage to cleanup, but not impossible. The browser still applies its storage rules; an export is the only copy you control.`

**Desktop (for the same card, desktop branch)**

- Add to the install block or next actions: `Installing helps this browser keep your herd when it cleans up storage. It is not a backup — export one to keep a copy outside the browser.`

**Words marked as promise risk:** `helps ... keep` again depends on `helps`; `exempt` is true only for
the iOS 7-day tab rule and must stay tied to that rule, not to all eviction; `far less likely` is
allowed because it admits `not impossible`. Do not use `protect`, `safe`, `immune`, `prevent`,
`guarantee`, `lock`, `elevated` or `zero cell signal`.

### My pick

I would ship the full set, (a) + (b) + (c), because the bar alone cannot carry the reason without
growing. If Kim wants to land one first, I pick (b), the tap line: it puts "installing helps keep the
herd, a backup is the real promise" at the moment the keeper decides, and it costs no bar space.
My bar pick is `Install app` on Android with `Share → Add to Home Screen` unchanged on iPhone.

### Which candidate goes where (2026-12-15)

Kim delegated the pick; the full set (a) + (b) + (c) is implemented together on the clean branch,
with the old promise words removed from the matching surfaces.

- **(a) The bar** — `src/components/PwaInstallBanner.tsx`: Android with a prompt shows `Install app`
  (11 characters, a button); iPhone keeps `Share → Add to Home Screen` (26 characters, unchanged);
  Android without a prompt keeps the tappable `Menu → Install app` (18 characters) from commit
  `279c849a5`. The hover `title` strings now carry the candidate (b) lines instead of `immune` or
  `elevated storage lock`.
- **(b) The tap line** — `src/components/InstallTapNotice.tsx` holds the three exact candidate lines
  and one fixed note outside the bar. The Android prompt tap and the Android menu tap in the banner,
  the prompt tap in `PWAInstallButton.tsx`, and the Settings `Install app` tap all show the line in
  that fixed note, so the bar does not grow and the line stays in the DOM after the browser prompt
  closes. The iPhone Safari line appears in the iPhone guide dialog in `PWAInstallButton.tsx` (and
  its step 3 now uses the candidate (c) iPhone step).
- **(c) The Device Setup card** — `src/components/DeviceCapabilityCard.tsx`: the `safari-ios`,
  `chrome-android` and `chrome-desktop` card branches use the candidate lines exactly; the iPhone
  branch has the backup action and storage note, the Chrome Android branch has the backup action
  and storage note, and the desktop branch adds the install-block sentence. The copy lives in the
  app-layer card component so `src/engine/primitives/browserRuntimeSurfaces.ts` stays
  content-agnostic and keeps neutral profile data.
- **Contradicting surfaces fixed in the same change** — the wide banner
  (`src/components/PwaInstallBanner.tsx`) now shows the candidate (b) line for its state and its
  button says `Install app`; Settings (`src/components/settings-sync/BackupInstallShortcutsSection.tsx`)
  now says `Install app`, `Install app to Home Screen`, `Install app`, the exact Android prompt and
  menu lines, and the candidate (c) iPhone step; the iOS guide test step in the same Settings file
  and the iPhone guide dialog in `PWAInstallButton.tsx` no longer say `zero cell signal`; the
  Firefox desktop card note in `browserRuntimeSurfaces.ts` no longer says `protect`.
- **Banned words** — none of `protect`, `safe`, `immune`, `guarantee`, `prevent`, `lock`,
  `elevated`, `always`, `zero cell signal` remains in the changed install strings or their titles.
- **Tests** — the assertions moved with the words, red first (15 failed across 6 files), then
  90 passed across the 7 touched test files (95 including the untouched framework-purity suite);
  `npx tsc --noEmit`, `npm run build`, `npm run verify:chunks` and `npm run verify:gates` are
  recorded in the state page
  [`docs/agent/state/install-wording-2026-12-15.md`](../state/install-wording-2026-12-15.md).

### Risks Kim did not name

1. **The Android no-prompt bar is hidden today.** `showInstallReminder` requires `canPromptInstall ||
   isIos` (`src/App.tsx` lines 702–705). An Android browser without an install prompt sees no bar, so
   the `Install from your browser menu` fallback is currently unreachable. Showing menu wording in
   the bar needs a shell rule change in the later fix; putting it in the card or tap line does not.
2. **There is no in-app tap line yet.** Tapping the Android bar calls the browser's own install prompt
   (`promptInstall()`), and no app line appears. On iPhone the bar is a non-tappable span and the
   `Install on iOS` header button opens a dialog. The later fix must choose where candidate (b)
   lives (a line in an install dialog before the prompt, or a short notice after the tap) and keep
   it from adding bar height or being hidden behind the native prompt.
3. **Other surfaces still use promise wording.** The wide banner says `Protect Local Herd Data`,
   `immune to 7-day tab cleanup` and `elevated storage lock`; Settings says `Offline App
   Installation`, `Offline Mode` and `elevated storage protection`; the iOS card step says `prevent
   iOS 7-day storage purges`; the iOS guide says `zero cell signal`. If only the phone bar changes,
   the app will contradict itself. The hover `title` strings also still say `immune` and `elevated
   storage lock`; they are invisible on touch but remain for hover and assistive tech.
4. **Installed storage can still be cleared.** iOS storage pressure can evict an installed Home
   Screen app, and removing the app or clearing browser data removes its storage. The words must
   keep the backup sentence next to the reason, or a keeper may read "helps keep" as a guarantee.
5. **Install vocabularies differ.** Today the app says `Install app`, `Install App`, `Install on
   iOS`, `Install App Now`, `Add to Home Screen` and `Install from your browser menu` in different
   places. The later fix should make them match Kim's chosen words.

## PART 2 — FOR AI / DEVELOPERS

- Source of finding: `docs/agent/findings/KEEPER_WALK_SETUP_AND_FIRST_ANIMAL_2026-12-14.md`,
  Finding 4. No app code, test, budget, prompt, scorecard or deploy file was changed here.
- Files read for the current wording: `src/components/PwaInstallBanner.tsx`,
  `src/components/DeviceCapabilityCard.tsx`, `src/components/PWAInstallButton.tsx`,
  `src/components/settings-sync/BackupInstallShortcutsSection.tsx`,
  `src/components/settings-sync/settingsSyncTypes.tsx`,
  `src/engine/primitives/browserRuntimeSurfaces.ts`, `src/App.tsx`,
  `src/storage/storageProtection.ts`.
- Build walked: `v0.1.0-alpha.3`, `dist/build.json` commit `86a0b3fb`, built
  2026-12-15T01:56:33.456Z, served at base `/`; 390 × 686 viewport in Chromium 158 (Windows UA).
  Phone-only branches were read from the source paths above, not seen on screen.
- The install prompt event `beforeinstallprompt` did not fire in the desktop cloud browser on build
  `86a0b3fb`, so the phone bar was absent in this walk; its visible text and title come from the
  2026-12-14 walk and `src/components/PwaInstallBanner.tsx`. The Settings install section and the
  collapsed Device Setup card at 390 were read on build `86a0b3fb`.
- Gate for this docs-only change: `npm run verify:gates` locally (wire and wire-index included).
- `docs/README.md` gains one row for this page. No generated ledger or index was hand-edited; the
  wire entry is written with `npm run wire:append -- --author bo`.

SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Install-hint wording options — three candidates for Kim to choose

**Last-Edited Timestamp:** 2026-12-15

**Settled on main:** Kim delegated the pick, and Bo's call took the full set (a) + (b) + (c), which landed on `main` in commit `4810bbe73`. The settled bar line is `Install app` on Android with a prompt, and iPhone keeps `Share → Add to Home Screen`. Candidate (a)'s short Android no-prompt fallback `Menu → Install app` (18 characters) landed earlier in commit `279c849a5`. Commit `248542b6b` later moved the tap note into the page flow under the header, where it replaces the bar. The full set now fills the bar, the tap line and the Device Setup card. See **Which candidate goes where** below.

## PART 1 — FOR HUMANS

**Status:** the wording landed on `main` in commit `4810bbe73`: Kim delegated the pick, and Bo's call
took the full set (a) + (b) + (c). **Kim decides the words.** This page records the three candidates
and what is live today, and changes no keeper-facing text. It follows finding 4 of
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
| Phone bar, prompt available | Button `Install app` (11 characters); hover `title` (line 104) is the candidate (b) Android prompt line: `Installing the app adds it to your Home screen and helps this browser keep your herd. It also works offline. The browser can still clear its storage, so keep an exported backup.`; X button `Dismiss install offer` | `src/components/PwaInstallBanner.tsx` lines 82–86, 104, 107, 123–131; `src/components/InstallTapNotice.tsx` lines 14–15 |
| iPhone bar | Visible span `Share → Add to Home Screen` (26 characters, not a button); hover `title` (line 110) is the candidate (b) iPhone line: `Tap Share, then Add to Home Screen. Opening from the icon helps Safari keep your herd; Safari clears site data for a tab it has not seen for about 7 days. It also works offline. Safari can still clear its storage, so keep an exported backup.` | `src/components/PwaInstallBanner.tsx` lines 83, 109–112; `src/components/InstallTapNotice.tsx` lines 16–17 |
| Android bar, prompt unavailable | Button `Menu → Install app` (18 characters); hover `title` (line 117) is the candidate (b) Android menu line: `Open the browser menu and choose Install app (or Add to Home screen → Install). Installing helps Chrome keep your herd and works offline. The browser can still clear its storage, so keep an exported backup.` **Live today:** `src/App.tsx` line 704 calls `shouldShowInstallReminder(...)`, and `src/storage/storageProtection.ts` lines 973–980 include `isAndroid = isAndroidBrowser()` at line 978 in the return at line 980; commit `279c849a5`. | `src/components/PwaInstallBanner.tsx` lines 86, 113–121; `src/components/InstallTapNotice.tsx` lines 18–19; `src/App.tsx` lines 704–709; `src/storage/storageProtection.ts` lines 962–980 |
| Wide banner (`sm` and up) | Shows the matching candidate (b) line for its state via `{hint}` (line 136): the iPhone line on iPhone, the Android prompt line with a prompt, the Android menu line without one; button `Install app` when a prompt is available (line 147); `Dismiss` (line 155). No `Protect Local Herd Data` or `Install Offline Workspace PWA` wording remains. | `src/components/PwaInstallBanner.tsx` lines 82–86, 135–158 |
| Install flow's tap line | **The line appears in the page flow under the header and replaces the bar.** Tapping the Android prompt bar sets `tapLine` to the candidate (b) Android prompt line (lines 100–103); tapping `Menu → Install app` sets the Android menu line (line 116); lines 88–90 return `InstallTapNotice` in place of the bar (`src/components/InstallTapNotice.tsx` lines 21–45), so only one install panel shows and the sticky header is never covered. The note is in-flow (`w-full mx-auto max-w-xl`, line 31), not fixed, with `Dismiss install note` button (lines 37–38). The same note shows from the header prompt button (`src/components/PWAInstallButton.tsx` lines 46, 59) and Settings (`src/components/settings-sync/BackupInstallShortcutsSection.tsx` lines 220, 266). On iPhone the bar is a non-tappable span; the header button `Install app on iPhone / iPad` (line 77) opens a dialog headed `Install app on iPhone / iPad` (line 89) whose paragraph is the candidate (b) iPhone line (line 101) and whose step 3 says `Open it from the Home Screen icon. It works offline and helps Safari keep your herd.` (lines 112–114). | `src/components/PwaInstallBanner.tsx`; `src/components/InstallTapNotice.tsx`; `src/components/PWAInstallButton.tsx`; `src/components/settings-sync/BackupInstallShortcutsSection.tsx` |
| Device Setup card, 390 collapsed | Row `A desktop or laptop computer`, button `Details`, close button `Close device capability notice` (`src/components/DeviceCapabilityCard.tsx`). On this desktop UA the expanded card shows `How to install here — Install from the address bar`, the desktop steps, and `Installing helps this browser keep your herd when it cleans up storage. It is not a backup — export one to keep a copy outside the browser.` | Seen at 390 on build `86a0b3fb`; `src/components/DeviceCapabilityCard.tsx` lines 88–89 |
| Device Setup card, iPhone branch | `How to install here — Add to Home Screen`; steps `Open the app in Safari.` / `Tap Share, then Add to Home Screen.` / `Open it from the Home Screen icon. It works offline and helps Safari keep your herd.`; next action `Keep a .ZIP or .JSON backup` — `Safari can still clear its storage. An exported backup is the copy you control.`; storage note `The installed app has its own storage and is exempt from Safari's 7-day tab cleanup. Safari still applies its storage rules and can clear it; an export is the only copy you control.` | `src/components/DeviceCapabilityCard.tsx` lines 56–70; heading `installTitle: 'Add to Home Screen'` in `src/engine/primitives/browserRuntimeSurfaces.ts` line 635 |
| Device Setup card, Chrome Android branch | `How to install here — Install from Chrome`; steps `Open the app in Chrome.` / `Tap Install app, or open the menu and choose Add to Home screen → Install.` / `Open it from the Home screen or app drawer. It works offline and helps Chrome keep your herd.`; next action `Keep a .ZIP or .JSON backup` — `Chrome can still clear its storage. An exported backup is the copy you control.`; storage note `An installed Web App (WebAPK) is far less likely to lose its storage to cleanup, but not impossible. The browser still applies its storage rules; an export is the only copy you control.` | `src/components/DeviceCapabilityCard.tsx` lines 71–85; heading `installTitle: 'Install from Chrome'` in `src/engine/primitives/browserRuntimeSurfaces.ts` line 521 |
| Settings → Backup, Sync, Install & Shortcuts | Heading `Install app` (line 207); card title `Install app to Home Screen` (line 214); prompt button `Install app` (line 225); on Chromium the paragraph is the candidate (b) Android prompt line with a prompt, or the candidate (b) Android menu line without one (lines 230–235); on iPhone Safari the last step says `Open it from the Home Screen icon. It works offline and helps Safari keep your herd.` (line 247). | `src/components/settings-sync/BackupInstallShortcutsSection.tsx` lines 207–247; `src/components/InstallTapNotice.tsx` lines 13–18 |

The `title` attribute is a hover tooltip. A phone cannot show it, so on touch the only visible words
are the bar line, the in-flow tap note that replaces the bar after a tap on Android, and the Device
Setup card when opened.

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

Kim delegated the pick; Bo's call took the full set (a) + (b) + (c), implemented on `main` in commit
`4810bbe73`, with the old promise words removed from the matching surfaces. The settled bar line is
`Install app` on Android with a prompt, and iPhone keeps `Share → Add to Home Screen`.

- **(a) The bar** — `src/components/PwaInstallBanner.tsx`: Android with a prompt shows `Install app`
  (11 characters, a button); iPhone keeps `Share → Add to Home Screen` (26 characters, unchanged);
  Android without a prompt keeps the tappable `Menu → Install app` (18 characters) from commit
  `279c849a5`. The hover `title` strings now carry the candidate (b) lines instead of `immune` or
  `elevated storage lock`.
- **(b) The tap line** — `src/components/InstallTapNotice.tsx` holds the three exact candidate lines
  and one in-flow note under the header. The Android prompt tap and the Android menu tap in the
  banner return the note in the bar's place (`PwaInstallBanner.tsx` lines 88–90), so only one install
  panel shows and the sticky header is never covered. The prompt tap in `PWAInstallButton.tsx` and
  the Settings `Install app` tap show the same note, and it stays in the DOM after the browser prompt
  closes (commit `248542b6b`). The iPhone Safari line appears in the iPhone guide dialog in
  `PWAInstallButton.tsx` (and its step 3 now uses the candidate (c) iPhone step).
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

1. **The Android no-prompt bar is live now.** `src/App.tsx` line 704 calls
   `shouldShowInstallReminder(...)`, and `src/storage/storageProtection.ts` lines 973–980 include
   `isAndroid = isAndroidBrowser()` at line 978 in the return at line 980:
   `!hasNativeBridge && !isInstalled && (canPromptInstall || isIos || isAndroid)` (commit
   `279c849a5`). An Android browser without an install prompt now gets the tappable
   `Menu → Install app` bar (18 characters), so the fallback is reachable. `isAndroidBrowser()`
   (lines 962–970) excludes WebViews and in-app browsers.
2. **The tap line is live in an in-flow note under the header.** `src/components/InstallTapNotice.tsx`
   lines 14–19 hold the three exact candidate (b) lines. Tapping the Android prompt bar sets
   `tapLine` to the Android prompt line (`PwaInstallBanner.tsx` lines 100–103); tapping the
   `Menu → Install app` fallback sets the Android menu line (line 116); lines 88–90 return
   `InstallTapNotice` in place of the bar, so only one install panel shows, the sticky header is
   never covered, and the note stays after the browser prompt closes. The note is in-flow (`w-full
   mx-auto max-w-xl`, `InstallTapNotice.tsx` line 31), not fixed over the page (commit `248542b6b`).
   On iPhone the bar is a non-tappable span and the `Install app on iPhone / iPad` header button
   opens the guide dialog, whose paragraph is the candidate (b) iPhone line (`PWAInstallButton.tsx`
   lines 77, 89, 101).
3. **Other install surfaces now carry the settled wording (commit `4810bbe73`).** The wide banner
   (`src/components/PwaInstallBanner.tsx` lines 135–158) shows the matching candidate (b) line for
   its state through `{hint}` and button `Install app` (line 147), not `Protect Local Herd Data`,
   `immune to 7-day tab cleanup` or `elevated storage lock`. Settings
   (`src/components/settings-sync/BackupInstallShortcutsSection.tsx` lines 207–247) says
   `Install app`, `Install app to Home Screen` and `Install app`, and shows the exact Android prompt
   or menu line; the iPhone step says `Open it from the Home Screen icon. It works offline and helps
   Safari keep your herd.` The iPhone guide (`src/components/PWAInstallButton.tsx` lines 101,
   112–114) shows the candidate (b) iPhone line and that same step, not `zero cell signal`. The
   Device Setup card (`src/components/DeviceCapabilityCard.tsx` lines 56–85) uses candidate (c).
   The hover `title` strings in `src/components/PwaInstallBanner.tsx` lines 104, 110 and 117 are
   `title={hint}`, so they carry the candidate (b) lines, not `immune` or `elevated storage lock`.
   None of `protect`, `safe`, `immune`, `guarantee`, `prevent`, `lock`, `elevated`, `always` or
   `zero cell signal` remains in the changed install strings or their titles.
4. **Installed storage can still be cleared.** iOS storage pressure can evict an installed Home
   Screen app, and removing the app or clearing browser data removes its storage. The words must
   keep the backup sentence next to the reason, or a keeper may read "helps keep" as a guarantee.
5. **Install vocabularies are mostly settled, with longer names left.** The bar uses `Install app`,
   `Menu → Install app` and `Share → Add to Home Screen`; the header button says
   `Install app on iPhone / iPad` (`PWAInstallButton.tsx` line 77), and Settings says
   `Install app to Home Screen` (`BackupInstallShortcutsSection.tsx` line 214). The card headings
   say `How to install here — Install from Chrome` and `How to install here — Add to Home Screen`.
   A later wording change should keep these aligned with Kim's chosen words.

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
- Re-checked against `main` at `da2251dd4` on 2026-12-15: the current-words table, risks 1–3,
  risk 5 and the settled-parts section quote the source paths and lines named beside each fact,
  including the in-flow tap note change in commit `248542b6b`.
- Gate for this docs-only change: `npm run verify:gates` locally (wire and wire-index included).
- `docs/README.md` gains one row for this page. No generated ledger or index was hand-edited; the
  wire entry is written with `npm run wire:append -- --author bo`.

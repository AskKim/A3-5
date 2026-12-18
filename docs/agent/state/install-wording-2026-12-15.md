# Install wording — candidates (a) + (b) + (c) committed on a clean branch

**Last-Edited Timestamp:** 2026-12-15

## PART 1 — FOR HUMANS

Kim settled the install wording by delegating the pick. The full set (a) + (b) + (c) is
implemented on a clean branch on 2026-12-15: the phone bar is shorter, the tap line gives the reason
without making the bar taller, and the Device Setup card matches it. Installing helps a browser keep
the herd and works offline; an exported backup is the only promise. Nothing in the changed install
strings or their hover titles uses a banned word. `main` CI went green at `c16b1073b`, `main` was
merged and checked, then `main` moved to `2eb18fc4e` and its CI failed; the work stays committed on
the clean branch and is not queued.

At 390 the compact bar stayed **26 px** high before and after the tap line; at 1280 the wide banner
stayed **44.66 px** high before and after the tap line. It did not grow by even one pixel. Nothing
waits on Kim for this change.

## PART 2 — FOR AI / DEVELOPERS

### Chat and source

- Chat: `freebuff/6b38ffd1b0270708fe55e783`
- Options page: `INSTALL_HINT_WORDING_OPTIONS_2026-12-15.md` — retired 2026-12-18; see docs/agent/state/install-wording-2026-12-15.md and docs/agent/state/install-hint-android-fallback-2026-12-15.md
- The options page now records which candidate goes where.

### Exact words implemented

**Candidate (a), the phone bar** (`src/components/PwaInstallBanner.tsx`):

- Android with an install prompt: `Install app` (11 characters, button).
- iPhone Safari: `Share → Add to Home Screen` (26 characters, unchanged).
- Android without a prompt: `Menu → Install app` (18 characters, unchanged from `279c849a5`).

**Candidate (b), the tap line** (`src/components/InstallTapNotice.tsx` holds the strings and the
fixed note; shown from the banner, `PWAInstallButton.tsx` and `BackupInstallShortcutsSection.tsx`):

- Android / Chromium prompt case:
  `Installing the app adds it to your Home screen and helps this browser keep your herd. It also works offline. The browser can still clear its storage, so keep an exported backup.`
- iPhone Safari case (in the iPhone guide dialog):
  `Tap Share, then Add to Home Screen. Opening from the icon helps Safari keep your herd; Safari clears site data for a tab it has not seen for about 7 days. It also works offline. Safari can still clear its storage, so keep an exported backup.`
- Android browser menu case:
  `Open the browser menu and choose Install app (or Add to Home screen → Install). Installing helps Chrome keep your herd and works offline. The browser can still clear its storage, so keep an exported backup.`

The note is fixed above the page (`fixed`, `z-[60]`), outside the bar, so showing it adds no bar
height. It stays in the DOM after the browser prompt closes. The hover `title` strings carry the
matching candidate line instead of `immune` or `elevated storage lock`.

**Candidate (c), the Device Setup card** (`src/components/DeviceCapabilityCard.tsx`, app layer;
`src/engine/primitives/browserRuntimeSurfaces.ts` keeps content-neutral profile data so the
framework purity check still passes):

- `safari-ios`: heading `How to install here — Add to Home Screen`; steps
  `Open the app in Safari.` /
  `Tap Share, then Add to Home Screen.` /
  `Open it from the Home Screen icon. It works offline and helps Safari keep your herd.`;
  backup action `Keep a .ZIP or .JSON backup` —
  `Safari can still clear its storage. An exported backup is the copy you control.`;
  storage note
  `The installed app has its own storage and is exempt from Safari's 7-day tab cleanup. Safari still applies its storage rules and can clear it; an export is the only copy you control.`
- `chrome-android`: heading `How to install here — Install from Chrome`; steps
  `Open the app in Chrome.` /
  `Tap Install app, or open the menu and choose Add to Home screen → Install.` /
  `Open it from the Home screen or app drawer. It works offline and helps Chrome keep your herd.`;
  backup action `Keep a .ZIP or .JSON backup` —
  `Chrome can still clear its storage. An exported backup is the copy you control.`;
  storage note
  `An installed Web App (WebAPK) is far less likely to lose its storage to cleanup, but not impossible. The browser still applies its storage rules; an export is the only copy you control.`
- `chrome-desktop`: install step
  `Installing helps this browser keep your herd when it cleans up storage. It is not a backup — export one to keep a copy outside the browser.`;
  the card's storage note now says `… can hold persistent storage.` and the Firefox desktop note
  says `… to keep it separate.` so no banned word remains in the card.

**Other surfaces fixed in the same change:**

- Wide banner (`PwaInstallBanner.tsx`): shows the matching candidate (b) line, button `Install app`,
  dismiss `Dismiss`; no `Protect Local Herd Data`, `immune to 7-day tab cleanup` or
  `elevated storage lock`.
- Settings (`BackupInstallShortcutsSection.tsx`): heading `Install app`, card title
  `Install app to Home Screen`, button `Install app`, prompt text is the exact Android prompt line,
  no-prompt text is the exact Android menu line, and the iPhone step is
  `Open it from the Home Screen icon. It works offline and helps Safari keep your herd.`
- iPhone guide (`PWAInstallButton.tsx`): button and dialog heading `Install app on iPhone / iPad`,
  the exact iPhone candidate (b) line, and step 3
  `Open it from the Home Screen icon. It works offline and helps Safari keep your herd.` instead of
  `zero cell signal`.

### Banned words

None of `protect`, `safe`, `immune`, `guarantee`, `prevent`, `lock`, `elevated`, `always` or
`zero cell signal` remains in the changed install strings or their hover titles. A source scan of
the changed files left only one code comment about Brave's user agent, not user-facing copy.

### Tests

Red first: **15 failed** across 6 files before the code changes. Green after the change:
**90 passed across the 7 touched test files** (95 including the untouched framework-purity suite):

- `src/components/__tests__/pwaInstallBanner.render.test.tsx` (7)
- `src/components/__tests__/pwaInstallDialog.render.test.tsx` (5)
- `src/components/__tests__/pwaInstallPort.render.test.tsx` (4)
- `src/components/__tests__/settingsAndSyncScreenFlows.render.test.tsx` (33)
- `src/components/__tests__/desktopTauriInstallPrompts.render.test.tsx` (5)
- `src/components/__tests__/DeviceCapabilityCard.test.tsx` (9)
- `src/engine/__tests__/deviceCapabilityProfile.test.ts` (27)

### Browser look

Dev server on port 3007 at base `/`, cloud browser Chromium 158, fresh setup finished. The phone
user agents were set with `navigator.userAgent` overrides; the browser's Windows platform still
reported as Windows, so the card's iPhone and Chrome Android branches were checked by tests, while
the desktop card branch was seen on screen. This is not a real phone.

| Viewport / state | What I saw |
| --- | --- |
| 390, Android prompt (synthetic `beforeinstallprompt`) | Compact bar at x 12, y 146.5, 356 × 26; button `Install app` (11 chars); title is the exact Android prompt line. |
| 390, tap on the prompt button | Fixed note at x 8, y 8, 364 × 86, `position: fixed`, z-index 60, outside the bar; text is the exact Android prompt line; bar still x 12, y 146.5, 356 × 26. |
| 390, Android no prompt | Compact bar at x 12, y 146.5, 356 × 26; button `Menu → Install app` (18 chars); title is the exact menu line. |
| 390, tap on the menu fallback | Fixed note at x 8, y 8, 364 × 86, outside the bar; text is the exact menu line; bar still 356 × 26. |
| 390, iPhone Safari | Compact bar at x 12, y 146.5, 356 × 26; span `Share → Add to Home Screen`; title and wide line are the exact iPhone line; no banned words. |
| 390, Device Setup card open | Full card at x 12, y 642, 356 × 910.28 after `Details` (after the card copy moved to `DeviceCapabilityCard.tsx`); desktop install step present; no banned words. |
| 1280, no prompt | No install bar (desktop browser without a prompt). |
| 1280, synthetic prompt | Wide banner at x 24, y 105.5, 1222 × 44.66; exact Android prompt line; button `Install app`. |
| 1280, tap on the wide button | Fixed note at x 347, y 8, 576 × 54, outside and not overlapping the wide banner; wide banner still x 24, y 105.5, 1222 × 44.66. |
| 1280, Device Setup card open | Card at x 251, y 557, 768 × 603.56 (after the card copy moved to `DeviceCapabilityCard.tsx`); desktop install line present; no banned words. |

**Bar height:** changed by **0 px**. Compact bar 26 px before and after the tap line at 390; wide
banner 44.66 px before and after the tap line at 1280.

### Checks

- `npx tsc --noEmit`: pass.
- `npm run build`: exit 0, precache 128 entries (4402.37 KiB) on the merged tree.
- `npm run verify:chunks`: PASS — 108 chunks, 618 static edges, 0 cycles, largest code chunk
  372 KiB (entry `index-Bnv4n6D1.js` 380,440 B of 380,928 B, **488 B under** the ceiling);
  precache 128 entries / 4405 KiB; boot 25 chunks / 1202 KiB; every budget held. Before merging
  `main`, the entry was **+907 B** against the earlier `origin/main` baseline build (379,462 B)
  because the tap note and the three exact candidate lines arrived; the shorter bar line alone did
  not pay for the new note.
- `npm run verify:layers`: PASS — 0 allowlisted legacy violations, 0 new, 0 circular imports; no
  new exemption.
- `npm run verify:gates`: PASS on the merged tree.
- **Main check and merge:** the earlier `main` tip `6b74200a3` was red in CI run `49478900466`
  (`Test, Typecheck & Build`), so the work was first committed on the clean branch. `main` then
  moved to `c16b1073b` and CI run `49485134312` completed success. I merged `main` into the branch,
  kept both sides of `docs/agent/team/wire/bo.md`, regenerated `INDEX.md`, `AGENT_READING_MAP.md`,
  `MODULES.md` and `KNOWLEDGE_BASE.md`, and re-ran every check above. Then `main` moved again to
  `2eb18fc4e`, whose CI run `49487577047` completed failure; the newer tip `771b9c8dc` had CI still
  in progress. I did not queue while `main` was not green.
- No budget, dependency, prompt, scorecard, deploy file, keep-off list or boot-entry file was
  changed.

### Files touched

- `src/components/InstallTapNotice.tsx` (new)
- `src/components/PwaInstallBanner.tsx`
- `src/components/PWAInstallButton.tsx`
- `src/components/settings-sync/BackupInstallShortcutsSection.tsx`
- `src/components/DeviceCapabilityCard.tsx`
- `src/components/README.md`
- `src/engine/primitives/browserRuntimeSurfaces.ts`
- `src/components/__tests__/pwaInstallBanner.render.test.tsx`
- `src/components/__tests__/pwaInstallDialog.render.test.tsx`
- `src/components/__tests__/pwaInstallPort.render.test.tsx`
- `src/components/__tests__/settingsAndSyncScreenFlows.render.test.tsx`
- `src/components/__tests__/desktopTauriInstallPrompts.render.test.tsx`
- `src/components/__tests__/DeviceCapabilityCard.test.tsx`
- `src/engine/__tests__/deviceCapabilityProfile.test.ts`
- `docs/agent/findings/INSTALL_HINT_WORDING_OPTIONS_2026-12-15.md`
- `docs/agent/state/install-wording-2026-12-15.md`
- `docs/README.md`

### Next exact step

Wait for `main` CI green, merge `main`, resolve any wire collision and rebuild `INDEX.md`, then land
through the Merge Train. Nothing waits on Kim.

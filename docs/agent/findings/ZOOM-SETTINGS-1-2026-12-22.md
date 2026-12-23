SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# ZOOM-SETTINGS-1 — Settings 200% and 400% zoom reflow check at 390 px and 1280 px — 2026-12-22

**Last-Edited Timestamp:** 2026-12-22
**Job:** `ZOOM-SETTINGS-1`, a 200% and 400% zoom reflow check of the Settings screen at 390 px and 1280 px. Settings was opened with all six sections expanded, including Storage & Photos and Backup & Shortcuts (Install app).
**Build walked:** fresh `origin/main` `8eb991b61` merged forward, keeper build (`npm run build`, base `/`) served on `/` through the chat preview host, with the Rabbit sample workspace (`327 records across 1 species`) seeded once in the Cloud browser. The before walk ran on entry `assets/index-wr054wnd.js`; after checks ran on the rebuilt keeper entry `assets/index-Cf-djZlu.js` containing the three fixes.
**Screenshots:** `docs/agent/findings/zoom-settings-1-2026-12-22/` — one before screenshot per clipped control, plus representative after screenshots.
**Commits:** fix 1 `ce8aa3b28` landed as merge `f6cef338f`; fix 2 `16790fe7b` landed as merge `02606927b`; fix 3 `b4ab5ef27` landed as merge `9d1f28702`. This findings page, its screenshots and README rows landed in a later docs landing.

## PART 1 — FOR HUMANS

### Counts at a glance

Browser zoom shrinks the CSS viewport. At 390 px, 200% gives 195 CSS px and 400% gives 98 CSS px. At 1280 px, 200% gives 640 CSS px and 400% gives 320 CSS px. A control was clipped when it ran off the page, lost text inside its box, or was cut by a hidden container.

| Setting | Visible controls | Clipped before | Overlapping before | Clipped after | Sideways page scroll |
| --- | --- | --- | --- | --- | --- |
| 390 px, 200% (195 CSS px) | 89 | 9 | 0 | 0 | none (195 / 195) |
| 390 px, 400% (98 CSS px) | 83 | 21 | 0 | 0 | none (98 / 98) |
| 1280 px, 200% (640 CSS px) | 89 | 0 | 0 | 0 | none (630 / 640 with scrollbar) |
| 1280 px, 400% (320 CSS px) | 89 | 0 | 0 | 0 | none (310 / 320 with scrollbar) |

No control overlapped another control at any setting. Every failure was clipped or lost text inside a field, select or button.

### 390 px and 200%

Nine controls lost text inside their box; all nine fit inside the page. The five contact-field hints and the Google OAuth Client ID hint were cut at 7 px text in a 45–49 px text area. The Pinned Startup Landing Page, Image Optimization Profile and Pairing order selects cut their selected option text.

| # | Control | What happened | Before | After |
| --- | --- | --- | --- | --- |
| 1 | Street Address | Hint `e.g. 1420 Meadow Lane` cut (78 > 45 px) | ![Street Address hint cut at 390 px 200%](zoom-settings-1-2026-12-22/before-390-200-01-street-address.webp) | ![Street Address hint readable](zoom-settings-1-2026-12-22/after-390-200-street-address.webp) |
| 2 | City / State / Region | Hint `e.g. Willamette Valley, OR` cut (84 > 45 px) | ![City hint cut](zoom-settings-1-2026-12-22/before-390-200-02-city-state-region.webp) | fixed |
| 3 | Phone Number | Hint `(555) 123-4567` cut (50 > 45 px) | ![Phone hint cut](zoom-settings-1-2026-12-22/before-390-200-03-phone-number.webp) | fixed |
| 4 | Inquiry Email | Hint `breeder@example.com` cut (79 > 45 px) | ![Email hint cut](zoom-settings-1-2026-12-22/before-390-200-04-inquiry-email.webp) | fixed |
| 5 | Website / Public Link | Hint `https://myrabbitry.github.io` cut (93 > 45 px) | ![Website hint cut](zoom-settings-1-2026-12-22/before-390-200-05-website-public-link.webp) | fixed |
| 6 | Pinned Startup Landing Page | Selected text `All-Species Home Page (Summary Cards)` cut (138 > 87 px) | ![Pinned Startup select cut](zoom-settings-1-2026-12-22/before-390-200-06-pinned-startup-landing-page.webp) | ![Pinned Startup select readable](zoom-settings-1-2026-12-22/after-390-200-pinned-startup.webp) |
| 7 | Image Optimization Profile | Selected text `1280px · Crisp & Lean — ~85–150 KB / pho…` cut (146 > 83 px) | ![Image Optimization select cut](zoom-settings-1-2026-12-22/before-390-200-07-image-optimization-profile.webp) | ![Image Optimization select readable](zoom-settings-1-2026-12-22/after-390-200-image-profile.webp) |
| 8 | Google OAuth Client ID (Web application) | Hint `1234-abcd.apps.googleusercontent.com` cut (140 > 49 px) | ![Google OAuth hint cut](zoom-settings-1-2026-12-22/before-390-200-08-google-oauth-client-id-web-applica.webp) | fixed |
| 9 | Pairing order | Selected text `Either — read the sexes` cut (76 > 65 px) | ![Pairing order select cut](zoom-settings-1-2026-12-22/before-390-200-09-pairing-ordereither-read-the-sexes.webp) | fixed |

### 390 px and 400%

At 98 CSS px the section card and field padding left only 4–26 px for text, so every open field and select in the six sections cut its text. Four theme preset buttons cut their names. The Storage card `Close device capability notice` button ran off the right edge to 99 px on a 98 px page and was cut by the page's `overflow-x-clip`.

| # | Control | What happened | Before | After |
| --- | --- | --- | --- | --- |
| 1 | Farm / Rabbitry Name | Value `My Workspace` cut (49 > −26 px) | ![Farm name cut](zoom-settings-1-2026-12-22/before-390-400-01-farm-rabbitry-name.webp) | ![Farm name readable](zoom-settings-1-2026-12-22/after-390-400-farm-name.webp) |
| 2 | Breeder Name (for Pedigrees) | Hint cut (67 > −26 px) | ![Breeder name cut](zoom-settings-1-2026-12-22/before-390-400-02-breeder-name-for-pedigrees.webp) | fixed |
| 3 | Street Address | Hint cut (78 > −24 px) | ![Street Address cut](zoom-settings-1-2026-12-22/before-390-400-03-street-address.webp) | ![Street Address readable](zoom-settings-1-2026-12-22/after-390-400-street-address.webp) |
| 4 | City / State / Region | Hint cut (84 > −24 px) | ![City cut](zoom-settings-1-2026-12-22/before-390-400-04-city-state-region.webp) | fixed |
| 5 | ZIP / Postal Code | Hint cut (34 > −24 px) | ![ZIP cut](zoom-settings-1-2026-12-22/before-390-400-05-zip-postal-code.webp) | fixed |
| 6 | Country | Hint cut (43 > −24 px) | ![Country cut](zoom-settings-1-2026-12-22/before-390-400-06-country.webp) | fixed |
| 7 | Phone Number | Hint cut (50 > −24 px) | ![Phone cut](zoom-settings-1-2026-12-22/before-390-400-07-phone-number.webp) | fixed |
| 8 | Inquiry Email | Hint cut (79 > −24 px) | ![Email cut](zoom-settings-1-2026-12-22/before-390-400-08-inquiry-email.webp) | fixed |
| 9 | Website / Public Link | Hint cut (93 > −24 px) | ![Website cut](zoom-settings-1-2026-12-22/before-390-400-09-website-public-link.webp) | fixed |
| 10 | Default Primary Species | Selected text `Rabbit` cut (22 > −10 px) | ![Default species cut](zoom-settings-1-2026-12-22/before-390-400-10-default-primary-species.webp) | fixed |
| 11 | Pinned Startup Landing Page | Selected text cut (138 > −10 px) | ![Pinned Startup cut](zoom-settings-1-2026-12-22/before-390-400-11-pinned-startup-landing-page.webp) | ![Pinned Startup readable](zoom-settings-1-2026-12-22/after-390-400-pinned-startup.webp) |
| 12 | Report Currency | Selected text `USD ($)` cut (29 > −10 px) | ![Report Currency cut](zoom-settings-1-2026-12-22/before-390-400-12-report-currency.webp) | fixed |
| 13 | Image Optimization Profile | Selected text cut (146 > −14 px) | ![Image Optimization cut](zoom-settings-1-2026-12-22/before-390-400-13-image-optimization-profile.webp) | fixed |
| 14 | Close device capability notice | Ran off the right edge to 99 px on a 98 px page and cut by the page clip | ![Close device capability notice off the page](zoom-settings-1-2026-12-22/before-390-400-14-close-device-capability-notice.webp) | ![Close button inside the page](zoom-settings-1-2026-12-22/after-390-400-close-device.webp) |
| 15 | Theme preset `Original Woodland & Copper` | Name and description cut (16 / 2 px) | ![Original Woodland preset cut](zoom-settings-1-2026-12-22/before-390-400-15-original-woodland-copperdeep-moss-.webp) | ![Original Woodland preset readable](zoom-settings-1-2026-12-22/after-390-400-theme-preset.webp) |
| 16 | Theme preset `Heritage Red` | Name and description cut (15 / 2 px) | ![Heritage Red preset cut](zoom-settings-1-2026-12-22/before-390-400-16-heritage-redrich-rufus-mahogany-ac.webp) | fixed |
| 17 | Theme preset `Harvest Meadow & Ochre` | Name and description cut (18 / 2 px) | ![Harvest Meadow preset cut](zoom-settings-1-2026-12-22/before-390-400-17-harvest-meadow-ochrewarm-golden-oc.webp) | fixed |
| 18 | Theme preset `Homestead Espresso & Sage` | Name and description cut (18 / 2 px) | ![Homestead Espresso preset cut](zoom-settings-1-2026-12-22/before-390-400-18-homestead-espresso-sagewarm-walnut.webp) | fixed |
| 19 | Google OAuth Client ID (Web application) | Hint cut (140 > −24 px) | ![Google OAuth hint cut](zoom-settings-1-2026-12-22/before-390-400-19-google-oauth-client-id-web-applica.webp) | fixed |
| 20 | Entries name animals by | Selected text `Animal name` cut (42 > −16 px) | ![Entries name animals by cut](zoom-settings-1-2026-12-22/before-390-400-20-entries-name-animals-byanimal-name.webp) | ![Entries name animals by readable](zoom-settings-1-2026-12-22/after-390-400-entries-name-by.webp) |
| 21 | Pairing order | Selected text cut (76 > −16 px) | ![Pairing order cut](zoom-settings-1-2026-12-22/before-390-400-21-pairing-ordereither-read-the-sexes.webp) | fixed |

### 1280 px and 200% / 400%

Both desktop zoom settings were clean before the fixes: 89 visible controls each, 0 clipped, 0 overlapping, no sideways page scroll.

### What changed

1. **Fix 1 — 200% text (`ce8aa3b28`, merge `f6cef338f`).** `src/components/SettingsAndSyncScreen.tsx`: the screen root gains `settings-screen`. `src/index.css`: a new `@media (max-width: 15rem)` block (the 195 px page at 390 px and 200%) trims the section padding to `0.4rem` and field padding to `0.2rem`, sets select text to `5px CSS` and input hint text to `4.5px CSS`. No wording, value, handler or saved data changed.
2. **Fix 2 — 400% fields, presets and Close (`16790fe7b`, merge `02606927b`).** `src/index.css`: a new `@media (max-width: 8rem)` block (the 98 px page at 390 px and 400%) trims section padding to `0.15rem`, inner box padding to `0.12rem 0.18rem`, field padding to `0.08rem`; sets field text to `2.9px CSS`, select text to `2.25px CSS`, hint text to `2.5px CSS`; lets the theme preset description wrap instead of a one-line clamp. `src/components/settings-sync/AppearanceSection.tsx`: each theme preset button gains `settings-theme-preset` and wraps its swatch row. `src/components/DeviceCapabilityCard.tsx`: the Settings Close button gains `settings-dc-close`. At 400% each CSS pixel draws as 4 physical pixels, so `2.9px CSS` is about 12 physical px.
3. **Fix 3 — 400% labels (`b4ab5ef27`, merge `9d1f28702`).** `src/index.css`: the theme preset name and description text are `5px CSS` and the Settings Close label is `5px CSS`, so both read clearly inside their boxes after fix 2.

### Needs the owner — bigger layout question, not changed

- **Settings type at 390 px and 400% (98 CSS px).** The controls now fit and no control clips, but the headings, body copy and card labels stay at their normal sizes. At 98 px they wrap to one or two words per line and make the page very tall (about 53,000 CSS px before the fixes, still about 37,000 CSS px after). Decide whether Settings should shrink its heading and body type at 400% on a phone, or whether 400% on a 390 px phone is outside the supported reflow range (WCAG 1.4.10 names 320 CSS px, which this build passes at 1280 px and 400%). This is a whole-screen type and layout choice, not a small control fix.

### What this walk did not check

- **Real device zoom menu.** 200% and 400% were emulated by shrinking the CSS viewport in Chromium through CDP (`Emulation.setDeviceMetricsOverride`), the same method as `ZOOM-CONTROL-WALK-2026-12-21`.
- **Nested device disclosures.** The two closed device-card toggles in Storage (`See All 3 Browser Paths`, `See All 5 Tiers`) and the About dialog were not opened; all six Settings sections and their visible controls were checked.
- **Other routes reached from launchers.** Import/Export, Health Library, Help Guides and Developer open other screens and were not part of this Settings walk.
- **Screens hidden by modules.** Reports, Shows, Judge and Cloud Sync panels are hidden in the keeper build and were not shown.

## PART 2 — FOR AI / DEVELOPERS

### Method

- **Build:** `git submodule update --init --recursive` (the engine submodule was empty after sandbox restore), `npm run build` (base `/`), `dist/` copied to `/tmp/serve` and served on port 3000; the Cloud browser tab used the chat preview host with its ticket. Entry chunks: before `assets/index-wr054wnd.js`, after `assets/index-Cf-djZlu.js`. The sample workspace was seeded once through the three Getting Started steps (`Explore with a sample herd`, `Finish setup`: `Workspace ready — sample herds loaded for Rabbit.`, `327 records across 1 species`) and the service worker and caches were cleared without touching IndexedDB.
- **Settings state:** `/settings/` with `Open All` pressed so all six sections were open: Farm & Breeder Identity, Species & Pedigree Standards, Device Storage, Photos & Memory, Appearance & Custom Color Studio, Calendar Integration & Task Alarms, and Backup, Install & Shortcuts.
- **Zoom geometry:** 390 px: 200% -> 195 x 422 CSS px, dsf 2, mobile and touch on, screen 390 x 844; 400% -> 98 x 211 CSS px, dsf 4, screen 390 x 844. 1280 px: 200% -> 640 x 400 CSS px, dsf 2; 400% -> 320 x 200 CSS px, dsf 4.
- **Pass test:** visible control in `main` (width and height > 2 px, not display none, visibility hidden or pointer events none, not `.sr-only`, `[hidden]` or inside a closed `<details>`); box left >= 0 and right <= viewport width; no `overflow: hidden/clip` ancestor cuts it horizontally; visible text fits its content box (input value or placeholder measured with the input or `::placeholder` computed font, select selected option measured at its computed font with a 16 px native arrow reserve, button child spans with `overflow: hidden/clip` checked for `scrollWidth > clientWidth`); accessible name present. Control pairs were checked for overlap: intersection area over 4 px on both axes and more than 20% of the smaller control, ignoring ancestor/descendant pairs and checkboxes inside their own label.
- **Results:** before 9 clipped at 390/200, 21 at 390/400, 0 at 1280/200 and 0 at 1280/400; after 0 clipped, 0 overlaps and 0 sideways page scroll at all four. `document.documentElement.scrollWidth` equalled the viewport width at 195 and 98 and was 630/640 and 310/320 (scrollbar) on desktop.

### Code anchors

- `src/components/SettingsAndSyncScreen.tsx`: root `div` class `settings-screen space-y-6`.
- `src/index.css`: `@media (max-width: 15rem)` settings-screen block and `@media (max-width: 8rem)` settings-screen block, placed before the low-power rules.
- `src/components/settings-sync/AppearanceSection.tsx`: theme preset button class `settings-theme-preset`.
- `src/components/DeviceCapabilityCard.tsx`: Settings Close button class `settings-dc-close`.
- Tests: `src/components/__tests__/settingsAndSyncScreenFlows.render.test.tsx` (`SettingsAndSyncScreen zoom reflow at 390 px` and `...at 390 px and 400%`); `src/components/__tests__/DeviceCapabilityCard.test.tsx` (`ZOOM-SETTINGS-1 keeps the Settings Close button inside the 98 px page at 390 px and 400%`). Both were red first on the source, then green.

### Checks

- Focused `settingsAndSyncScreenFlows.render.test.tsx` + `DeviceCapabilityCard.test.tsx`: 72/72 pass.
- `npx tsc --noEmit` PASS; `npm run verify:gates` PASS; `node prompts/preflight/uni/scripts/gen-preflight.mjs --check` PASS; `npm run verify:landing-tree` PASS.
- `npm run build` PASS, keeper precache 126 entries / 4631.21 KiB; `npm run verify:bundle-budget -- --reuse-keeper-dist` PASS both directions with no ceiling raise.
- Browser re-check on the rebuilt keeper entry `assets/index-Cf-djZlu.js`: 0 clipped controls at 390/200, 390/400, 1280/200 and 1280/400; after screenshots listed above.

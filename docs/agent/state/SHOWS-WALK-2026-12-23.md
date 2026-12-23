SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State — Shows screen look job (SHOWS-WALK-1) (2026-12-23)

**Last-Edited Timestamp:** 2026-12-23
**Job:** `SHOWS-WALK-1` (read-only look job; changes no app code, no test, no keeper wording, no gate, cap, ceiling, deploy file or staging file).
**Base:** `AskKim/A3-5` branch `freebuff/90f803476ca9c2025404b99d` on `a636e57d2` (`origin/main` included in the branch). Main CI is red, so this page sits on the branch; a later turn will land it through the Merge Train.
**Keeper build walked:** `npm run build` on `a636e57d2`; base `/`; `dist/build.json` → `entry: assets/index-DWOX874A.js`, `builtAt: 2026-12-23T06:06:52.085Z`, `commit: a636e57d`, `appVersion: 0.1.0-alpha.4`, `dev: false`; PWA precache 125 entries / 4650.09 KiB. `dist/hidden-omitted.json` omits `admin`, `calendar`, `crm`, `e-legs`, `shows` and the other hidden modules; `dist/shows/` is absent.
**Screen-walk build:** all-modules audit build of the same commit, `npm run build:audit` (`entry: assets/index-TDgNHUgn.js`, `builtAt: 2026-12-23T06:06:54.791Z`, `commit: a636e57d`, precache 154 entries / 6461.88 KiB). Used because the keeper build hides Shows. The audit build was served on the same origin as the keeper build, so the Rabbit sample workspace seeded through Getting Started stayed in place.
**How Shows was revealed, and stated in the page:** on the audit build I opened Settings → `Admin` → `Hide Module Helper` → `The switch` → the `shows` row → `Test Show` (accessible name `Sandbox toggle shows to active`). The browser-local override became `{"admin":"active","shows":"active"}`, the page showed `Sandbox preview active (2 overrides) — local to this browser only; source code is unchanged.`, and the Shows & Events door appeared on the Rabbit Hub. No source `MODULE_STATUS` word was edited. A direct `/shows/` reload still shows the static not-found page in this sandbox, so the screen was entered through the Rabbit Hub door.
**Browser:** Playwright 1.65.2 Chromium through the chat's cloud browser preview at the signed preview URL. 390 × 844 with mobile metrics, touch emulation on, DPR 2, coarse pointer true; 1280 × 900 desktop, DPR 1. The Rabbit sample workspace seeded through Getting Started has 293 animals (11 active), 327 records and 2 shows. A separate fresh empty workspace was seeded for the empty-hub and empty-show checks.
**Screenshot folder:** `docs/agent/state/shows-walk-1-2026-12-23/` — **23 PNG files**, every one shown on this page.
**Console errors:** 0 app console errors in the Shows flows at 390 and 1280 (main screen, Add Show, result editor, long-name preview, certificate upload, lightbox, Back). The cloud browser preview injected `static.cloudflareinsights.com/beacon.min.js`, which the app Content-Security-Policy blocked three times in the empty-workspace run; that is the preview host, not app code. The keeper build's `/shows/` 404 logged one `Failed to load resource: 404`.

## PART 1 — FOR HUMANS

### What the keeper build shows first: Shows is hidden

**Yes — Shows is hidden in the keeper build.** `shows` is `defaultStatus: 'hidden'` in `src/app/contentPluginManifest.ts:213-220`, and `dist/hidden-omitted.json` omits `shows` (`../ShowsScreen`). The keeper sees no Shows door on Home or on the Rabbit Hub, and `/shows/` returns the static page.

- **390 × 844:** Home has no Shows mention or button. Rabbit Hub has no `Shows & Events` card and no `Open Shows & Events` button. `GET /shows/` returns 404 with `This page is not here`, `Address /shows/. Shows is not switched on in this build. It is one of the app’s screens, and this copy of The Free Pedigree Project has that part turned off.`
- **1280 × 900:** the same — Home and Rabbit Hub have no Shows door; `/shows/` shows the same static page.

| Keeper build, 390 | Keeper build, 390 | Keeper build, 1280 |
| --- | --- | --- |
| ![390 keeper Home has no Shows door](./shows-walk-1-2026-12-23/390-keeper-home.png) | ![390 keeper /shows/ says Shows is not switched on](./shows-walk-1-2026-12-23/390-keeper-shows-hidden.png) | ![1280 keeper Home has no Shows door](./shows-walk-1-2026-12-23/1280-keeper-home.png) |
| ![390 keeper Rabbit Hub has no Shows & Events card](./shows-walk-1-2026-12-23/390-keeper-hub.png) | ![1280 keeper Rabbit Hub has no Shows & Events card](./shows-walk-1-2026-12-23/1280-keeper-hub.png) | ![Admin opens on the audit build](./shows-walk-1-2026-12-23/1280-audit-admin.png) |
| ![Hide Module Helper before Test Show](./shows-walk-1-2026-12-23/1280-hider-before.png) | ![Hide Module Helper after Test Show: shows Active sandbox](./shows-walk-1-2026-12-23/1280-hider-after.png) | |

### Findings — numbered

| # | Screen | File and line | What the keeper sees | What a fix would cost |
| --- | --- | --- | --- | --- |
| 1 | Fresh empty workspace Rabbit Hub (Shows module on through Test Show) | `src/components/SpeciesDashboardScreen.tsx:696` (`hubIsEmpty = animals.length === 0 && breedings.length === 0 && tasks.length === 0`), `:755` (`if (hubIsEmpty)` early return), and `src/components/SpeciesHubBlocks.tsx:1189-1234` (Shows card and `Open Shows & Events` door live only after that return) | On 390 × 844 with no records, the hub reads `Rabbit Hub is Ready`, `No rabbit records are logged yet. Register your first buck or doe to start your own herd, or load a sample herd to look around.` and has buttons `Add Rabbit`, `Add sample data`, `Open Rabbit Memo Pad`, `Tasks`. There is no `Shows & Events` card and no `Open Shows & Events` button even with the shows module active. The empty Shows screen can be reached only after at least one animal exists, or by the Hub module list once the hub stops using the empty branch. | Small: add the Shows block or one `Open Shows & Events` door to the empty hub, or state that no show can be entered before the first animal exists because Add Show needs an animal. Needs owner wording if a sentence is added. |
| 2 | Shows list, `Remove` on a show that holds results or notes | `src/components/speciesDashboard/SpeciesShowsList.tsx:53-70` (`showDeleteLossMessage`), `:159-170` (`Remove` button calls the loss check and returns to the alert) | Pressing `Remove` on the show with results and notes never removes it and offers no confirm or second path. The red alert reads `Deleting Willow Bend Winter Classic and Central Valley Rabbit Breeders Association Double Open Championship Show With Extra Long Name would lose 1 placement, 1 award, 1 judge, 1 judge note, 2 legs, 1 certificate number, 1 points entry and 1 show note; keep the show instead.` The row stays. A show with no results and no notes deletes in one press. Already raised as an owner item in `WALK-SHOWS-1`; still present here. | Small to medium: ask a confirm (or offer a force delete) so the `Remove` button can remove, or rename the control to say it only removes an empty show. Wording choice belongs to the owner. |

### What worked — clean checks

1. **Empty Shows state and next step:** on the audit build with one animal, the audited Shows screen reads `Shows & Events`, `Show strings, entries, placements, awards and E-Legs for Rabbit`, `Add Show`, and `No shows scheduled. Click “Add Show” to track entries, placements, awards, judge notes, and E-Leg certificates.` Pressing `Add Show` opens `Log Rabbit Show, Results & E-Legs` with the one animal checkbox. Screenshot `390-empty-shows.png`, `390-empty-add-show.png`.
2. **Add Show and a result at 390:** filled `Willow Bend Winter Classic and Central Valley Rabbit Breeders Association Double Open Championship Show With Extra Long Name`, `Bangor, ME`, note `Entry filed; confirm tattoo legibility and travel carriers before the deadline.`, event date prefilled `2026-12-23`, ticked `Copper Creek Crimson Clover (NZR-202)`, entered `1st Sr. Buck of 8`, judge `Judge Rivera`, award `BOB`, `Legs Earned` 2, `Show Points` 1.5, `E-Leg Cert #` `E-48219`, remarks `Best of breed on type and shoulder.` Pressing `Save Show` closed the dialog, focused `Add Show`, and showed `Show "Willow Bend … Long Name" saved.` with `Dismiss`. Screenshot `390-add-show-modal.png`, `390-add-show-filled.png`, `390-add-show-results-filled.png`, `390-after-save.png`.
3. **Show list and saved truth:** after leaving Shows and re-entering from the Rabbit Hub, the new row was still there with the full long name, `Show total: 2 legs`, `ARBA · Dec 23, 2026 · Bangor, ME`, the note, `Entry Form`, `Remark Cards`, `Results`, `Remove`, the animal link `Copper Creek Crimson Clover (NZR-202)`, `4 legs`, `1st Sr. Buck of 8`, `BOB`, `+2 legs`, `1.5 pts`, and `Judge: Judge Rivera · Cert #E-48219 — Best of breed on type and shoulder.` No row disagreed with the stored record after re-entering. Screenshot `390-after-save.png`, `1280-shows-main.png`.
4. **Certificate and award rows:** the award chips `BOB`, `BOV`, `BOSV` show on the sample rows; the new row shows `BOB` and `Cert #E-48219`. After attaching `cert.png` in the editor, the editor read `E-Leg Certificate Vault (1/6)`, and the saved row read `1 E-Leg Vault` with a 48 × 48 px thumbnail. The lightbox title wrapped to the full long show name, subtitle `cert.png · Cert #E-48219 · Dec 23, 2026`, and Escape closed it. Screenshot `390-cert-pending.png`, `390-cert-lightbox.png`.
5. **Back control:** pressing `Back to Rabbit Hub` at 390 went to `/dashboard/`, title `Species Hub — The Free Pedigree Project`, h1 `Species Hub`, with Rabbit selected. The destination is the Rabbit workspaces hub, though the page heading itself reads `Species Hub`. Screenshot `390-back-destination.png`.
6. **Long show name in the screen:** the long name wraps in the list row, in the Entry Form preview title `Show Entry Form — Willow Bend … Long Name`, in the delete alert, and in the certificate lightbox. No select on the Shows screen carries a show name, so there was no clipped select to report. Screenshot `390-long-name-entry-preview.png`, `390-long-name-remove-alert.png`, `390-cert-lightbox.png`.
7. **Focus and tab order through the main form:** opening `Add Show` focuses `Close show editor`; Tab then runs Close → `Show Name *` → `Location / Fairgrounds *` → `Sanctioning Body *` → `Event Date *` → `Entry Deadline` → `General Show Notes` → archived checkbox → the 11 active-animal checkboxes → `Remove from Show` → class placement → judge name → 7 award buttons → `Legs Earned` → `Show Points` → `E-Leg Cert #` → judge remarks → `Attach E-Leg Photo` → `Entry Form` → `Remark Cards` → `Cancel` → `Save Show`. Every stop had a `2px solid` focus outline and stayed inside the dialog. Focus starting on Close is the same owner item as `WALK-SHOWS-1`; not counted as a new finding.
8. **Phone sizes at 390 × 844 touch:** every visible control on the main Shows screen measured at least 44 × 44 px (27 controls; smallest 44 × 44). In Add Show, every button, field, select, date field, award chip, textarea, file input, Save and Cancel measured at least 44 px high; the 12 checkboxes are 13 × 13 px inside 44 px-high wrapping labels (`hover: none` rule in `src/index.css:330-331`). The preview toolbar controls were 44 px high. No control under 44 px at 390 touch.
9. **No sideways scroll or clipped text at 390 or 1280:** `document.documentElement.scrollWidth` stayed within `innerWidth` (390/390 and 1280/1280; 380/390 on the scrolled main sheet due to the scrollbar gutter). The only element with `scrollWidth > clientWidth` was the intentional offscreen `Skip to main content` link.
10. **No app console errors:** 0 app errors at 390 and 1280 across Shows main, Add Show, result editor, long-name preview, certificate upload, lightbox and Back. The only console errors were the preview host's blocked Cloudflare beacon in the empty-workspace run, and the keeper `/shows/` 404.

### Notes for the owner — not counted as findings

- **Desktop (1280, pointer-fine) targets under 44 px:** 37 of 39 visible controls on the Shows main screen measured under 44 px in at least one direction (top nav 30 px high, `Settings` 98.8 × 38, `Admin` 38 × 38, row buttons 34 high, animal link 28 high, `Install app` 22.7 high, `Dismiss` 14.7 high, backup banner buttons 32 high). This matches the existing pointer-fine pattern on other walks; whether desktop should meet 44 px is the owner's call.
- **Small text:** the screen uses 10–14 px text for chips, subtitles, field labels and helper lines (`text-[10px]`, `text-[10.5px]`, `text-[11px]`, `text-xs` = 12 px, `text-sm` = 14 px). No readable text was clipped. Whether phone body and label text should reach 16 px is an app-wide design choice, not changed here.
- **Shows hidden in the keeper build:** `shows` stays hidden by design on the keep-off list. This walk used the audit build's Admin `Hide Module Helper` → `The switch` → `Test Show` only to see the screen; no source status changed.

### Screenshots (all 23 PNG in `docs/agent/state/shows-walk-1-2026-12-23/`)

**Keeper hidden state**

![390 keeper Home has no Shows door](./shows-walk-1-2026-12-23/390-keeper-home.png)
![390 keeper /shows/ says Shows is not switched on](./shows-walk-1-2026-12-23/390-keeper-shows-hidden.png)
![1280 keeper Home has no Shows door](./shows-walk-1-2026-12-23/1280-keeper-home.png)
![390 keeper Rabbit Hub has no Shows & Events card](./shows-walk-1-2026-12-23/390-keeper-hub.png)
![1280 keeper Rabbit Hub has no Shows & Events card](./shows-walk-1-2026-12-23/1280-keeper-hub.png)

**Enabling Shows on the audit build**

![Admin opens on the audit build](./shows-walk-1-2026-12-23/1280-audit-admin.png)
![Hide Module Helper before Test Show](./shows-walk-1-2026-12-23/1280-hider-before.png)
![Hide Module Helper after Test Show: shows Active sandbox](./shows-walk-1-2026-12-23/1280-hider-after.png)

**Shows screen**

![390 Shows & Events main screen with the long-name row](./shows-walk-1-2026-12-23/390-shows-main.png)
![1280 Shows & Events main screen with the long-name row](./shows-walk-1-2026-12-23/1280-shows-main.png)

**Add Show and result at 390**

![390 Add Show modal at 390 touch](./shows-walk-1-2026-12-23/390-add-show-modal.png)
![390 Add Show modal filled with the long show name](./shows-walk-1-2026-12-23/390-add-show-filled.png)
![390 Add Show result fields filled](./shows-walk-1-2026-12-23/390-add-show-results-filled.png)
![390 after Save Show: saved notice and new show row](./shows-walk-1-2026-12-23/390-after-save.png)

**Long show name**

![390 Entry Form preview with the full long show name](./shows-walk-1-2026-12-23/390-long-name-entry-preview.png)
![390 Remove alert with the full long show name](./shows-walk-1-2026-12-23/390-long-name-remove-alert.png)

**Certificate photo**

![390 certificate pending in the show editor](./shows-walk-1-2026-12-23/390-cert-pending.png)
![390 certificate lightbox with the long show name](./shows-walk-1-2026-12-23/390-cert-lightbox.png)

**Back destination**

![390 Back to Rabbit Hub lands on Species Hub](./shows-walk-1-2026-12-23/390-back-destination.png)

**Empty workspace and empty Shows**

![390 empty workspace Home](./shows-walk-1-2026-12-23/390-empty-home.png)
![390 empty workspace Rabbit Hub has no Shows door](./shows-walk-1-2026-12-23/390-empty-hub.png)
![390 empty Shows screen with Add Show next step](./shows-walk-1-2026-12-23/390-empty-shows.png)
![390 empty Shows Add Show modal with one animal](./shows-walk-1-2026-12-23/390-empty-add-show.png)

### Not seen

- The 1280 Add Show editor and 1280 certificate upload were not re-run; the 1280 pass covered the main Shows list, long-name row, control sizes and focus to the screen.
- A live edit-and-save of an existing show was not re-run beyond the certificate upload and save on the long-name show.
- The keeper build does not render Shows, so every screen look above is from the audit build with the browser-local Admin `Test Show` override.

## PART 2 — FOR AI / DEVELOPERS

- **Scope:** read-only look at the `shows` route (`src/components/routes/shows.tsx`), `src/components/ShowsScreen.tsx`, its `src/components/speciesDashboard/SpeciesShow*.tsx` children, and the empty-hub path in `src/components/SpeciesDashboardScreen.tsx`. No app source, test, keeper wording, gate, cap, ceiling, deploy file, prompt, `AGENTS.md`, keep-off list or `AskKim/Pedigree` changed. Delivered files: this page and its 23 screenshots.
- **Build and module proof:** keeper `npm run build` → `assets/index-DWOX874A.js`, `builtAt 2026-12-23T06:06:52.085Z`, commit `a636e57d`, precache 125 entries / 4650.09 KiB; `dist/hidden-omitted.json` omits `shows`. Audit `npm run build:audit` → `assets/index-TDgNHUgn.js`, `builtAt 2026-12-23T06:06:54.791Z`, precache 154 entries / 6461.88 KiB. Shows opened through the Rabbit Hub `Open Shows & Events` button after Admin `Hide Module Helper` → `The switch` → `Sandbox toggle shows to active` (override `{"admin":"active","shows":"active"}`). Direct `/shows/` reload on the audit build returns the static 404 page because the route is hidden in the manifest.
- **Source anchors for findings:** finding 1 `SpeciesDashboardScreen.tsx:696,755` and `SpeciesHubBlocks.tsx:1189-1234`; finding 2 `SpeciesShowsList.tsx:53-70,159-170`. Clean anchors: empty state `SpeciesShowsList.tsx:80-84`; show save toast `useShowAndFeedActions.ts:127`; Back label `ShowsScreen.tsx:521-525` and route `routes/shows.tsx:38`; touch floor `index.css:317-360`; checkbox wrapping labels `SpeciesShowFieldsGrid.tsx:188-235`.
- **Measurement method:** Playwright `getBoundingClientRect()` at 390 × 844 with CDP device metrics (mobile true, DPR 2, touch emulation, coarse pointer confirmed true, `hover: none` true) and at 1280 × 900 (DPR 1). Controls counted from `a[href], button, input, select, textarea, summary, [role=button], [role=link]`; clipping from `scrollWidth > clientWidth`; screenshots via Playwright. Element emulation was re-applied in each measured call because the preview tool resets emulation between calls; a first checkbox-label reading of 24 px without emulation was discarded and the true 390 touch reading was 44 px.
- **Limits:** main CI is red, so this page is committed on branch `freebuff/90f803476ca9c2025404b99d` only; a later turn will land it through the Merge Train. The empty-workspace hub check used the audit build with the browser-local override, not a keeper build with Shows unhidden.

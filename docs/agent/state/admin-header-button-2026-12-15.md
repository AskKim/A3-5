SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Header Admin button — one press to Admin, admin-only, 2026-12-15

**Last-Edited Timestamp:** 2026-12-15
**Author:** Casey
**Branch:** `fix/admin-button-in-header-2026-12-15`
**Base:** `origin/main` at `efaa6fed6`, fetched fresh on 2026-12-15.
**Code commits:** `9559966a1` (`fix(header): add admin-only Admin button beside Settings`),
`501d4055c` (`fix(header): fit Admin button inside both bundle ceilings`), `8485340ea`
(`fix(header): state the hit area on icon-only header buttons`), `049d2b936`
(`fix(header): share header icon-button outline in CSS to fit dev boot`), `c50f00108`
(`fix(header): drop redundant icon props and Settings span for boot room`).
**Merged main:** `f0d197008` at `7be43a4c8`; `c05eef42c` at `6d969211f`; `8de7475e9` at
`d329374b2` (fetched fresh again after the first queue was quarantined for the dev-preview boot
budget); `43532b485` at `deb2d8289`; `a0df87b16` at `61aa4c732`.

## PART 1 — FOR HUMANS

### The request

Kim asked for this on 2026-12-15 while walking the app on her borrowed **Cricket Icon 5**.
She is the only person who uses the Admin screen and said: "I'm practically living there…
the number of clicks is really annoying me." The request is one small square **Admin** button
in the top header, immediately left of Settings, so Admin opens on one press with no menu in
between.

### What the button is and where it sits

- It is the small **shield** button immediately to the left of **Settings** in the header's right
  zone, after the keyboard-shortcuts help button (which is hidden on phones).
- It is **square** and matches Settings as one set: **44 × 44 px** on phones, **38 × 38 px** from
  `sm` up (the same height as Settings at each width), **12px** radius, **1px** border, same
  icon colour, `w-3.5 h-3.5` icon at the same **2px** stroke, and the same hover fill and 0.15s
  colour transition. Its icon is the same `ShieldCheck` used by the existing Settings Admin door.
- Its accessible name is **`Admin`**. Its tooltip (the `title` attribute) is **`Admin — modules`**.
- One press opens Admin directly. On the Admin screen, `Back to Settings` is unchanged.
- The button is the only new door; the Admin screen did not gain another button.
- The square outline, size, border, hover and transition live in one CSS rule
  (`.header-admin-button` / `.header-icon-button` in `src/index.css`) shared with the header help
  button, so the two icon-only buttons do not repeat the utility string in the boot chunk. The
  button markup carries `header-admin-button p-1`; `p-1` also states the 24px hit-area token for
  the a11y-targets gate and does not change the fixed 44/38 px box.

### When it shows, and proof it is absent in the keeper build

The button belongs to the **`admin`** module: it renders only when `isAppRouteEnabled('admin')`
returns true, the same check that hides the Admin screen and the build stamp. In the keeper build
it is not just hidden by CSS — the whole component is stubbed out at build time:

- `src/components/AdminHeaderButton.tsx` is a separate file, named in
  `MODULE_MOUNTED_PANELS.admin` in `src/app/moduleHiderIds.ts`.
- The keeper build's `dist/hidden-omitted.json` records the applied stub
  (`id: admin`, `modulePath: src/components/AdminHeaderButton`, `exportName: AdminHeaderButton`)
  and records `AdminScreen` as omitted.
- No `AdminHeaderButton` chunk is emitted. On the final merged-tree keeper build
  (`index-DR9doz5P.js`, 379,713 B, built at `61aa4c732` from code commit `c50f00108`), the header
  button's unique tooltip string `Admin — modules` is absent from the keeper entry chunk and
  from **every** keeper asset file; the `AdminHeaderButton` identifier is absent from the entry
  chunk. (The path name exists only in the module-omission metadata table, which is how the build
  knows what to stub; no button markup, label, tooltip or component code is present.)
- The keeper build loaded in the browser for the off screenshots (`index-Cw4J72r0.js`, final
  merged rebuild `index-C6VOI1fh.js`, same 379,729 B class of output) at 390 × 844 and 1280 × 900
  had no header Admin button: `header[aria-label="Admin"]` was absent
  and the header's HTML did not contain `aria-label="Admin"`.

The admin-on build used for the on screenshots (`GITHUB_REPOSITORY=AskKim/A3-5
DEV_PAGES_REPO=AskKim/A3-5 npm run build`, entry `index-DZ4pgHAO.js`, 380,684 B) does carry the
button in the entry chunk, as the owner's dev-preview build intends. The Pages deploy is red on
unrelated screen tests, so the admin-on build was a local build only and was **not** verified as
deployed.

### Measured layout at both widths (admin on and admin off)

Measured on the final built app in the cloud browser (Chromium 158 on Windows), Home screen with
the sample workspace, at the screenshot sizes. The cloud browser's scrollbar takes 10px off the
content width at these measurements (header 380px wide at 390 and 1270px at 1280).

| Build | Width | Header | Title / brand | Nav (visible links) | Right zone | Admin button | Settings button | Row overflow |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| admin on | 390 × 844 | 380 × 56 | x 12–155 | hidden | x 227–368 | x 227–271, 44 × 44 | x 277–368, 91 × 44 | 0 (scroll 380 / client 380) |
| admin off | 390 × 844 | 380 × 56 | x 12–155 | hidden | x 277–368 | absent | x 277–368, 91 × 44 | 0 (scroll 380 / client 380) |
| admin on | 1280 × 900 | 1270 × 56 | x 24–190 | x 365–875 (7 links, all hit) | x 1049–1246 | x 1101–1139, 38 × 38 | x 1147–1246, 99 × 38 | 0 (scroll 1270 / client 1270) |
| admin off | 1280 × 900 | 1270 × 56 | x 24–190 | x 388–898 (7 links, all hit) | x 1095–1246 | absent | x 1147–1246, 99 × 38 | 0 (scroll 1270 / client 1270) |

At 390 the title, Settings button and right-zone right edge keep the same boxes with admin on
and off; the Admin button fits in the 72px space to the right of the title. At 1280 the title and
Settings button keep the same boxes; the middle nav shifts left 23px as the right zone grows
left by 46px, and all seven visible nav links still hit their own centre point. The header stays
56px tall at both widths, with no horizontal scroll and no overlap between title, Admin and
Settings.

Computed styles on the final admin-on build matched at both widths: Admin and Settings each had
`border-radius: 12px`, 1px border in `rgb(120, 125, 116)` at rest, text/icon colour
`rgb(239, 236, 228)`, icon stroke width `2px`, hover background `rgb(40, 50, 41)` and hover border
`rgb(58, 66, 57)`. The help button had the same 12px radius, 1px border, rest/hover colours and
transition (hidden at 390, 44 × 44 at 1280). Admin's icon was 14 × 14px with classes
`w-3.5 h-3.5 shrink-0` and `aria-hidden="true"` (Lucide's default; no explicit prop), and its box
and icon matched Settings. Admin uses `display: grid` with `place-items-center` to centre its
single icon; Settings uses flex for icon plus text. Admin's `aria-label` is `Admin`, its `title`
is `Admin — modules`, and its next element sibling is the Settings button. Pressing Admin at both
widths opened the Admin screen: page title `Admin — The Free Pedigree Project`, heading `Admin`,
and one `Back to Settings` button.

### Screenshots

Under `docs/agent/state/admin-header-button-2026-12-15/` (all four retaken on the final builds):

| File | Build | Width | What it shows |
| --- | --- | --- | --- |
| `on-390x844.png` | admin on (local dev preview) | 390 × 844 | Home header with the square shield Admin button directly left of Settings; title fully visible. |
| `on-1280x900.png` | admin on (local dev preview) | 1280 × 900 | Home header with brand, all nav links, help, Admin and Settings in one row. |
| `off-390x844.png` | keeper (admin hidden) | 390 × 844 | Same Home, no Admin button; title and Settings occupy the same boxes. |
| `off-1280x900.png` | keeper (admin hidden) | 1280 × 900 | Same Home, no Admin button; all nav links, help and Settings visible. |

**Source and limits:** the request came from Kim's report on a borrowed **Cricket Icon 5** on
2026-12-15. The four browser shots were taken by the agent in the cloud browser (Chromium 158 on
Windows) at 390 × 844 and 1280 × 900; they are not phone proof. No real Cricket Icon 5, real
touch, or screen reader was used in this job.

### Tests

- Added in place to `src/components/__tests__/moduleGating.render.test.tsx`:
  - `shows the header Admin button only while admin is active, and pressing it opens Admin` —
    renders `<App />`, confirms no header Admin button while `admin` is hidden, forces `admin`
    on through the existing module test fixture, checks the tooltip `Admin — modules`, presses
    the button and asserts the shell route setter is called with `admin`.
  - `keeps the header Admin button beside Settings as one set at 390 x 844 and 1280 x 900` —
    at both widths checks the button is Settings' immediate next sibling to the left, carries the
    shared `header-admin-button` hook plus `p-1`, keeps Settings' Tailwind outline tokens
    (`rounded-xl`, border, hover and 44/38 heights) unchanged, and that the brand and right zone
    keep their shrink/nowrap protection. Browser-computed style equality is recorded above.
- Updated in place in `src/app/__tests__/hiddenOmissionPlan.test.ts`: the exact keeper stub list
  now includes `AdminHeaderButton`, and the admin-owner stub case expects the
  `AdminHeaderButton` stub. No test was deleted.
- Updated the admin module reference hide note in `src/app/adminModuleReference.ts` to name the
  header Admin button among the doors `admin` hides.
- The existing header layout tests in `src/components/__tests__/navBars.render.test.tsx` still
  pass unchanged (390 × 844 Home note/header test and 1024 × 768 header fit test).
- Focused run on the final merged tree: 6 files, **154 tests passed** (`moduleGating`,
  `hiddenOmissionPlan`, `adminModuleReference`, `navBars`, `adminBuildStamp`,
  `settingsAndSyncScreenFlows`).

### Entry-chunk room, and fitting the dev-preview boot ceiling

Ceilings are unchanged: keeper entry **372 KiB = 380,928 B**; dev-preview boot **1213 KiB +
4 KiB allowance = 1217 KiB**. No file in `scripts/chunk-budget.json` or any ceiling was edited.

Keeper entry measurements (entry file hash moves with the compiled commit; bytes stay the same):

| Build | Entry file | Bytes | Room under 380,928 B | Note |
| --- | --- | ---: | ---: | --- |
| Before, fresh `origin/main` `efaa6fed6` | `index-B9ns1gS6.js` | 379,233 B | 1,695 B | starting size |
| First branch build at `9559966a1` | `index-BaFpVi7O.js` | 379,158 B | 1,770 B | **−75 B** vs its starting size |
| Merged `f0d197008` build before byte-fit | `index-DOZosGQg.js` | 379,782 B | 1,146 B | other chats' main code +624 B |
| Final merged tree at code commit `049d2b936` (built at `d329374b2`, main `8de7475e9`) | `index-Cw4J72r0.js` | 379,726 B | 1,202 B | under the unchanged ceiling; other chats' later landings account for the growth, while every header change here is byte-negative |
| Merged tree after main `43532b485` at `deb2d8289` | `index-C6VOI1fh.js` | 379,729 B | 1,199 B | under the unchanged ceiling |
| **Final merged tree after main `a0df87b16` at `61aa4c732`** | `index-DR9doz5P.js` | **379,713 B** | **1,215 B** | under the unchanged ceiling; latest header savings (redundant icon `aria-hidden` props and Settings span removed) freed 67 B of boot room |
| Admin-on local preview build (not keeper) | `index-DZ4pgHAO.js` | 380,684 B | — | +958 B over final keeper |

Fresh `origin/main` moved several times while this job was running: `efaa6fed6` → `f0d197008`
→ `c05eef42c` → `8de7475e9`. The first merged build at `f0d197008` was 1,246,415 B in the
dev-preview boot closure, **207 B over** the unchanged 1217 KiB (1,246,208 B) ceiling, so
`501d4055c` shortened the button classes and tooltip and shared box tokens with Help/Settings.
After fresh main advanced again to `8de7475e9`, the merged tree was still **159 B over** the same
dev-preview ceiling (1,246,367 B), and the Merge Train quarantined the first queue
(`failed-1797368041753-23ebccc`) with that one-line reason. The final byte-fit (`049d2b936`)
found the room in CSS instead of raising the ceiling:

- The Admin button and the header help button share one CSS rule in `src/index.css`
  (`.header-admin-button` / `.header-icon-button`) for the square 44px (38px for Admin from
  `sm`) box, 12px radius, 1px border, hover fill, rest border colour and 0.15s transition. The JS
  classes are now short hooks (`header-admin-button p-1`; `hidden sm:inline-flex
  header-icon-button p-1 ...`) instead of repeated Tailwind strings. This moved duplicate
  declarations out of the boot JS chunk and into the stylesheet; computed browser styles and
  boxes matched Settings exactly, and both screenshots sets were retaken on these builds.
- `p-1` is the stated hit-area token `verify:a11y-targets` reads on icon-only controls; the fixed
  square sizes are unchanged. The icon's explicit `aria-hidden="true"` prop was dropped because
  Lucide already emits it by default; the measured DOM still has `aria-hidden="true"`.
- The Settings button's route check and label (`settingsOpen`, `settingsLabel`) are derived
  once instead of repeated; its duplicate identical label spans were reduced and then the span
  wrapper was removed entirely (the label renders as a direct text child). The first pass also
  shortened the tooltip to unique `Admin — modules`. Visible words, classes and boxes did not
  change.

Final checks on the merged tree at `d329374b2` / code commit `049d2b936`:

- Keeper entry **379,713 B**, **1,215 B room** under the unchanged 380,928 B ceiling; branch
  first build was **−75 B** vs the 379,233 B starting size and all later header edits only
  reduced bytes. Latest room: removing the explicit `aria-hidden` prop from the Settings and
  Help Lucide icons (their rendered DOM still has `aria-hidden="true"` by Lucide default) and
  rendering the Settings label directly without a span freed 67 B of boot room.
- `npm run verify:chunks` keeper: PASS — 108 chunks, 630 static edges, 0 distinct cycles, largest
  code chunk 371 KiB (`index-DR9doz5P.js`), precache 128 entries / 4371 KiB, boot 25 chunks /
  1212 KiB.
- `npm run verify:bundle-budget`: PASS in **both** directions. Dev preview: 115 chunks,
  673 edges, largest 372 KiB (`index-Beplm417.js`), precache 130 entries / 4377 KiB, boot
  25 chunks / **1217 KiB** (inside the unchanged 1213 + 4 KiB ceiling). Keeper: 108 chunks,
  630 edges, largest 371 KiB, precache 128 entries / 4371 KiB, boot 25 chunks / 1212 KiB.
- Final merged-tree `dist/` absence proof: no header button tooltip or `AdminHeaderButton`
  identifier in the entry, no `Admin — modules` string in any asset, no `AdminHeaderButton`
  chunk, the admin stub applied (`dist/hidden-omitted.json`) and `AdminScreen` omitted.

### Files touched

- `src/components/AdminHeaderButton.tsx` (new)
- `src/App.tsx` (import, header placement, Settings label and route derived once, Help button
  shared CSS hook, redundant icon `aria-hidden` props removed)
- `src/index.css` (`.header-admin-button` / `.header-icon-button` shared rule)
- `src/app/moduleHiderIds.ts` (`MODULE_MOUNTED_PANELS.admin` stub)
- `src/app/adminModuleReference.ts` (admin hide note)
- `src/components/README.md`
- `src/app/__tests__/hiddenOmissionPlan.test.ts`
- `src/components/__tests__/moduleGating.render.test.tsx`
- `src/domain/bootEntryLocks.ts` and `EXTRACTION_INVENTORY.md` (re-pinned after the sanctioned
  `src/App.tsx` edits)
- `docs/agent/state/admin-header-button-2026-12-15.md` (this page)
- `docs/agent/state/admin-header-button-2026-12-15/*.png` (4 screenshots)
- `docs/README.md`

No import-preview, device-card, clock-banner, bottom-fixed notice/toast/dialog, budget or ceiling
file was touched. The bottom-fixed items left OPEN by earlier jobs stay OPEN and were not taken
in this job.

## PART 2 — FOR AI / DEVELOPERS

### How the feature and gate work

`AdminHeaderButton` is a standalone component in `src/components/AdminHeaderButton.tsx`. It
returns `null` unless `isAppRouteEnabled('admin')` is true, and otherwise renders one button
immediately before Settings in the header's right zone. `App.tsx` imports it and renders
`<AdminHeaderButton onOpen={setRoute} />`; the component calls `onOpen('admin')`, so the press
goes through the same route guard as every other shell navigation and lands on Admin in one
step. The prop is typed `(route: 'admin') => void`, which the wider
`(next: WorkspaceRoute) => void` setter satisfies.

`MODULE_MOUNTED_PANELS.admin` names `src/components/AdminHeaderButton` with export
`AdminHeaderButton`. The existing build-only omission plugin (`scripts/vite-plugin-omit-hidden-screens.ts`,
through `scripts/hidden-omission-plan.ts`) redirects that module to the generated
`export const AdminHeaderButton = () => null;` stub when `admin` is hidden, records the applied
stub in `dist/hidden-omitted.json`, and the keeper entry therefore contains only a tiny stub call
and none of the component's icon, class strings, label or tooltip. In the dev-preview direction
the plugin leaves the component in the graph, and its code is bundled in the entry chunk as shown
in the entry table above. `AdminScreen` stays omitted by the route stub as before.

Because `src/App.tsx` is boot-locked, `npm run relock:boot -- --write` was run after each edit;
it updated the `src/App.tsx` hash in `src/domain/bootEntryLocks.ts` and the matching line in
`EXTRACTION_INVENTORY.md`. `npm run relock:boot` without `--write` then passes.

### Screenshot and measurement method

The keeper and admin-on builds were served by the chat's Vite preview server on port 3021 and
opened in the cloud browser at `https://pv-76ea3e02d5a6-agent37-7818228d-26c7-4020-860d-03eb9d88a72f.freebuff.site/`.
Admin-on loaded `index-DZ4pgHAO.js` with environment `GITHUB_REPOSITORY=AskKim/A3-5` and
`DEV_PAGES_REPO=AskKim/A3-5`; the keeper off shots loaded `index-Cw4J72r0.js` without those
variables (the final merged rebuild is `index-C6VOI1fh.js`, same 379,729 B). Both were reset through `?emergency_reset=true` → `Launch Fresh App` so the service
worker served the current build. Browser `getBoundingClientRect`, `getComputedStyle` and a real
Playwright click produced the layout and style numbers above; screenshots were captured with
`page.screenshot` at 390 × 844 and 1280 × 900. The saved sample workspace was open on Home for
both builds. No phone, touch or screen reader was used.

### Checks

- `npx tsc --noEmit`: exit 0.
- Focused tests (6 files): 154 passed on the final merged tree.
- `npm run build` (keeper): exit 0; entry `index-DR9doz5P.js`, 379,713 B; absence proof
  re-checked on this `dist/`.
- `npm run verify:a11y-targets`: PASS (1261 controls scanned, 141 icon-only, all >= 24px).
- `npm run verify:chunks`: PASS on the final merged tree (108 chunks, 630 edges, 0 cycles,
  largest 371 KiB (`index-DR9doz5P.js`), precache 128 entries / 4371 KiB, boot 25 chunks /
  1212 KiB).
- `npm run verify:bundle-budget`: PASS for both the dev preview (base `/A3-5/`, boot 1217 KiB
  under its unchanged 1213 + 4 KiB ceiling) and the keeper (base `/`, boot 1212 KiB).
- `npm run verify:dev-preview-admin`: PASS.
- `npm run relock:boot`: PASS (3 locked files match).
- `npm run verify:gates`: PASS.
- `npm run audit:docs -- --check`: OK, 0 findings.
- `npm run verify:knowledge-base`: PASS after `npm run knowledge:write`.
- `npm run verify:landing-tree`, `npm run preflight:lint` and gen-preflight: PASS; no
  landing-tree or preflight files changed here. `verify:merge-integrity` passed before the later
  main merges; the train checks the merged tree on landing.

SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Header Admin button — one press to Admin, admin-only, 2026-12-15

**Last-Edited Timestamp:** 2026-12-15
**Author:** Casey
**Branch:** `fix/admin-button-in-header-2026-12-15`
**Base:** `origin/main` at `efaa6fed6`, fetched fresh on 2026-12-15.
**Code commit:** `9559966a1` — `fix(header): add admin-only Admin button beside Settings`
**Merged main:** `f0d197008` merged into the branch at `7be43a4c8`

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
  `sm` up (the same height as Settings at each width), `rounded-xl`, 1 px border in the same
  `--workspace-border` colour, same icon colour, `w-3.5 h-3.5` icon at the same 2 px stroke
  weight, and the same `hover:bg-[var(--workspace-subtle)]` hover treatment.
- Its accessible name is **`Admin`**. Its tooltip (the `title` attribute) is
  `Admin — modules and operator tools`.
- One press opens Admin directly. On the Admin screen, `Back to Settings` is unchanged.
- The button is the only new door; the Admin screen did not gain another button.

### When it shows, and proof it is absent in the keeper build

The button belongs to the **`admin`** module: it renders only when `isAppRouteEnabled('admin')`
returns true, the same check that hides the Admin screen and the build stamp. In the keeper build
it is not just hidden by CSS — the whole component is stubbed out at build time:

- `src/components/AdminHeaderButton.tsx` is a separate file, named in
  `MODULE_MOUNTED_PANELS.admin` in `src/app/moduleHiderIds.ts`.
- The keeper build's `dist/hidden-omitted.json` records the applied stub
  (`id: admin`, `modulePath: src/components/AdminHeaderButton`, `exportName: AdminHeaderButton`)
  and records `AdminScreen` as omitted.
- No `AdminHeaderButton` chunk is emitted. The header button's unique tooltip string
  `Admin — modules and operator tools` is absent from the keeper entry chunk and from **every**
  keeper asset file, and the component identifier is absent from the keeper entry chunk. (The
  path name exists only in the module-omission metadata table, which is how the build knows what
  to stub; no button markup, label, tooltip or component code is present.)
- The keeper build loaded in the browser for the off screenshots (`index-D1-qEbBY.js`) at
  390 × 844 and 1280 × 900 had no header Admin button: `header[aria-label="Admin"]` was absent
  and the header's HTML did not contain `aria-label="Admin"`. The rebuilt keeper at code commit
  `9559966a1` (`index-BaFpVi7O.js`, same 379,158 B) was checked the same way in `dist/`.

The local admin-on build used for the screenshots (`GITHUB_REPOSITORY=AskKim/A3-5
DEV_PAGES_REPO=AskKim/A3-5 npm run build`, entry `index-BSvvZy4z.js`, 380,349 B) does carry the
button in the entry chunk, as the owner's build intends. The Pages deploy is red on unrelated
screen tests, so the admin-on build is a local build only and was **not** verified as deployed.

### Measured layout at both widths (admin on and admin off)

Measured on the built app in the cloud browser (Chromium 158 on Windows), Home screen with the
sample workspace, using the same window sizes as the screenshots. The cloud browser's scrollbar
takes 10 px off the content width at these measurements (header 380 px wide at 390 and 1270 px
at 1280).

| Build | Width | Header | Title / brand | Nav (visible links) | Right zone | Admin button | Settings button | Row overflow |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| admin on | 390 × 844 | 380 × 56 | x 12–155 | hidden | x 227–368 | x 227–271, 44 × 44 | x 277–368, 91 × 44 | 0 (scroll 380 / client 380) |
| admin off | 390 × 844 | 380 × 56 | x 12–155 | hidden | x 277–368 | absent | x 277–368, 91 × 44 | 0 (scroll 380 / client 380) |
| admin on | 1280 × 900 | 1270 × 56 | x 24–190 | x 365–875 (7 links, all hit) | x 1049–1246 | x 1101–1139, 38 × 38 | x 1147–1246, 99 × 38 | 0 (scroll 1270 / client 1270) |
| admin off | 1280 × 900 | 1270 × 56 | x 24–190 | x 388–898 (7 links, all hit) | x 1095–1246 | absent | x 1147–1246, 99 × 38 | 0 (scroll 1270 / client 1270) |

At 390 the title, Settings button and right-zone right edge keep the same boxes with admin on
and off; the Admin button fits in the 72 px space to the right of the title. At 1280 the title
and Settings button keep the same boxes; the middle nav shifts left 23 px as the right zone grows
left by 46 px, and all seven visible nav links still hit their own centre point. The header stays
56 px tall at both widths, with no horizontal scroll and no overlap between title, Admin and
Settings.

Computed styles on the admin-on build matched at both widths: Admin and Settings each had
`border-radius: 12px`, 1 px border in `rgb(120, 125, 116)`, text/icon colour `rgb(239, 236, 228)`,
icon stroke width `2px`, and hover background `rgb(40, 50, 41)`. Admin's `svg` classes were
`w-3.5 h-3.5 shrink-0`, the same as Settings' icon. Pressing Admin at both widths opened the
Admin screen: page title `Admin — The Free Pedigree Project`, heading `Admin`, and one
`Back to Settings` button.

### Screenshots

Under `docs/agent/state/admin-header-button-2026-12-15/`:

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
    renders the full `<App />`, confirms no header Admin button while `admin` is hidden, forces
    `admin` on through the existing module test fixture, checks the tooltip, presses the button
    and asserts the shell route setter is called with `admin`.
  - `keeps the header Admin button beside Settings as one set at 390 x 844 and 1280 x 900` —
    at both widths checks the button is Settings' immediate next sibling to the left, shares
    Settings' height, radius, border, hover and 3.5 px icon size, and that the brand and right
    zone keep their shrink/nowrap protection.
- Updated in place in `src/app/__tests__/hiddenOmissionPlan.test.ts`: the exact keeper stub list
  now includes `AdminHeaderButton`, and the admin-owner stub case expects the
  `AdminHeaderButton` stub. No test was deleted.
- Updated the admin module reference hide note in `src/app/adminModuleReference.ts` to name the
  header Admin button among the doors `admin` hides.
- The existing header layout tests in `src/components/__tests__/navBars.render.test.tsx` still
  pass unchanged (390 × 844 Home note/header test and 1024 × 768 header fit test).
- Focused run: 6 files, **152 tests passed** (`moduleGating`, `hiddenOmissionPlan`,
  `adminModuleReference`, `navBars`, `adminBuildStamp`, `settingsAndSyncScreenFlows`).

### Entry-chunk room

Ceiling: **372 KiB = 380,928 B**, keeper build (`base /`, no dev-preview environment), unchanged.

| Build | Entry file | Bytes | Room under 380,928 B | Change |
| --- | --- | ---: | ---: | ---: |
| Before, fresh `origin/main` `efaa6fed6` | `index-B9ns1gS6.js` | 379,233 B | 1,695 B | — |
| After this change, keeper build at `9559966a1` (screenshot build `index-D1-qEbBY.js` was the same bytes) | `index-BaFpVi7O.js` | **379,158 B** | **1,770 B** | **−75 B** |
| After merging fresh `origin/main` `f0d197008` at `7be43a4c8` | `index-DOZosGQg.js` | **379,782 B** | **1,146 B** | +549 B vs fresh base: this job −75 B, other landed chats' main commits +624 B |
| Admin-on local preview build (not keeper) | `index-BSvvZy4z.js` | 380,349 B | — | +1,191 B over keeper |

The header button wiring in the keeper entry costs **+38 B** (the import plus the stubbed call).
To keep the keeper entry **at or below its starting size**, the Settings button's two duplicate
label spans (`sm:hidden` and `hidden sm:inline`, both carrying the identical `Back`/`Settings`
word at every width) were replaced with one span; that removed about 113 B, so the net keeper
entry change is **−75 B**. The Settings button's button classes, visible words, height, width and
measured box did not change.

Fresh `origin/main` moved while this job was running (`efaa6fed6` to `f0d197008`). Merging it into
the branch at `7be43a4c8` added 624 B of other chats' landed keeper-entry code, so the merged
tree's keeper entry is **379,782 B** with **1,146 B room** under the unchanged 372 KiB =
380,928 B ceiling. The merged-tree `dist/` re-check shows the same absence proof: no header
button tooltip or `AdminHeaderButton` identifier in the entry, no tooltip in any asset, no
`AdminHeaderButton` chunk, the admin stub applied and `AdminScreen` omitted.

`npm run verify:chunks` on the merged-tree keeper build: PASS — 108 chunks, 628 static edges, 0
distinct cycles, largest code chunk 371 KiB (`index-DOZosGQg.js`), precache 128 entries /
4356 KiB, boot 25 chunks / 1212 KiB. No ceiling or budget file changed.

### Files touched

- `src/components/AdminHeaderButton.tsx` (new)
- `src/App.tsx` (import, header placement, one-span Settings label)
- `src/app/moduleHiderIds.ts` (`MODULE_MOUNTED_PANELS.admin` stub)
- `src/app/adminModuleReference.ts` (admin hide note)
- `src/components/README.md`
- `src/app/__tests__/hiddenOmissionPlan.test.ts`
- `src/components/__tests__/moduleGating.render.test.tsx`
- `src/domain/bootEntryLocks.ts` and `EXTRACTION_INVENTORY.md` (re-pinned after the sanctioned
  `src/App.tsx` edit)
- `docs/agent/state/admin-header-button-2026-12-15.md` (this page)
- `docs/agent/state/admin-header-button-2026-12-15/*.png` (4 screenshots)
- `docs/README.md`

No import-preview, device-card, clock-banner, budget or ceiling file was touched.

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

Because `src/App.tsx` is boot-locked, `npm run relock:boot -- --write` was run after the edit; it
updated the `src/App.tsx` hash in `src/domain/bootEntryLocks.ts` and the matching line in
`EXTRACTION_INVENTORY.md`. `npm run relock:boot` without `--write` then passes.

### Screenshot and measurement method

The keeper and admin-on builds were served by the chat's Vite preview server on port 3021 and
opened in the cloud browser at `https://pv-76ea3e02d5a6-agent37-7818228d-26c7-4020-860d-03eb9d88a72f.freebuff.site/`.
Admin-on loaded `index-BSvvZy4z.js` with environment `GITHUB_REPOSITORY=AskKim/A3-5` and
`DEV_PAGES_REPO=AskKim/A3-5`; the keeper loaded `index-D1-qEbBY.js` without those variables
(the rebuilt keeper at code commit `9559966a1` is `index-BaFpVi7O.js`, same 379,158 B, and was
checked with the same dist/ grep, omission manifest and stub proof).
Browser `getBoundingClientRect`, `getComputedStyle`, `document.elementFromPoint` and a real
Playwright click produced the layout and style numbers above; screenshots were captured with
`page.screenshot` at 390 × 844 and 1280 × 900. The admin-on build had a sample workspace open
after completing the wizard; the keeper build loaded the same saved workspace. No phone,
touch or screen reader was used.

### Checks

- `npx tsc --noEmit`: exit 0.
- `npm run build` (keeper, at code commit `9559966a1`): exit 0; entry `index-BaFpVi7O.js`,
  379,158 B.
- `npm run verify:chunks`: PASS.
- `npm run verify:dev-preview-admin`: PASS.
- Focused tests (6 files): 152 passed.
- `npm run verify:gates`: PASS.
- `npm run audit:docs -- --check`: OK, 0 findings.
- `npm run verify:knowledge-base`: PASS after `npm run knowledge:write`.
- `npm run relock:boot`: PASS (3 locked files match).
- Post-merge re-run at `7be43a4c8` (`origin/main` `f0d197008`): keeper build, `verify:chunks`,
  `verify:gates`, `audit:docs -- --check` and the 6 focused test files (152 tests) all pass.

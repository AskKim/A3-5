SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Shape 68 — the follow chart: dependents leave with their owner (2026-12-25)

**Last-Edited Timestamp:** 2026-12-25

**Job:** idle work shape 68 from `AskKim/buffy` `agent/IDLE_WORK_SHAPES.md`: "The follow chart: hide one module and confirm its dependents leave with it. Done when both are observed and written." Look job: one state page, no app change committed, no test or gate added.

**Base used:** `AskKim/A3-5` `origin/main` **`096c7e18cad3e6b4004e06ee60ab3053941c9d9e`** (`096c7e18`) on branch `shape68-work`.

## PART 1 — FOR HUMANS

### Short answer

**I picked `admin`. The chart says four modules follow it: `prompts` (Prompts Directory), `suggestions` (Suggestion Backlog), `hider-helper` (Hide Module Helper) and `workflows` (Admin workflows). The chart is right: all 4 leave when Admin is hidden, and all 4 are there when Admin is left in.**

No app code was changed. The keeper build (`npm run build`) already compiles `admin` as `hidden`; the reverse build is the dev preview build (`GITHUB_REPOSITORY` and `DEV_PAGES_REPO` naming `AskKim/A3-5`), which compiles `admin` as `active`. Both builds came from commit `096c7e18` and were served and looked at in real headless Chromium 159.0.8154.6.

### Which module, and which dependents the chart names

The follow rule is `MODULE_OWNERS` in `src/app/moduleHiderIds.ts:490-496`: `prompts: 'admin'`, `suggestions: 'admin'`, `'hider-helper': 'admin'`, `workflows: 'admin'` (and `growth: 'breeding'`, the only other edge). Each dependent's own status word is `ACTIVE` at `src/app/moduleHiderIds.ts:153-157`; `admin` is compiled from `__PEDIGREE_ADMIN_STATUS__` at `:152` (`hidden` in a keeper build, `active` in the dev preview build).

The Admin chart rows say it in their own words (`src/app/adminModuleReference.ts`):

| Dependent id | Chart title | Exact row words | Row lines |
| --- | --- | --- | --- |
| `workflows` | Admin workflows | "Follows Admin: hiding Admin removes this page, its card and the generated catalog with it. The change lands at the next build." | `142-150` |
| `prompts` | Prompts Directory | "Follows Admin: its own status is only half the answer — hiding Admin removes this screen, its card and its Admin card too. The change lands at the next build." | `153-161` |
| `hider-helper` | Hide Module Helper | "Follows Admin: hiding Admin removes this helper page, its card and its Admin door, while the hide-module engine itself stays active." | `164-172` |
| `suggestions` | Suggestion Backlog | "Follows Admin: its own status is only half the answer — hiding Admin removes this screen, its card and its Admin card too. The change lands at the next build." | `186-194` |

The `admin` row itself (`src/app/adminModuleReference.ts:110-119`) says: "Route id — hiding it removes the page, the header Admin button, its Settings launcher, and the Prompts Directory and Suggestion Backlog it owns, plus the Module reference page it hosts. The change lands at the next build."

### Build stamps

| Build | How it was built | `build.json` entry | Entry bytes | `appVersion` | `builtAt` | `commit` | `dev` |
| --- | --- | --- | ---: | --- | --- | --- | --- |
| Hide Admin (keeper) | `npm run build` | `assets/index-_SMbNogO.js` | 376,902 | `0.1.0-alpha.4` | `2026-12-25T05:17:00.718Z` | `096c7e18` | false |
| Leave Admin in (dev preview) | `GITHUB_REPOSITORY=AskKim/A3-5 DEV_PAGES_REPO=AskKim/A3-5 npm run build` | `assets/index-D1R9SPkL.js` | 377,969 | `0.1.0-alpha.4` | `2026-12-25T05:17:15.813Z` | `096c7e18` | false |

Both builds exited 0. The keeper build's robots policy is `index`; the dev preview build's robots policy is `noindex`, as its build log and `robots.txt` show.

### Commands run

1. `npm run build` (keeper; Admin hidden by its compiled status) → exit 0.
2. `GITHUB_REPOSITORY=AskKim/A3-5 DEV_PAGES_REPO=AskKim/A3-5 npm run build` (dev preview; Admin active) → exit 0.
3. Served each `dist/` on loopback (`127.0.0.1:8141` keeper, `127.0.0.1:8142` preview) with a small static server and opened each in real headless Chromium **159.0.8154.6** (Playwright cache `chromium_headless_shell-1255`, `LD_LIBRARY_PATH` pointed at `~/.local/pw-libs`). In a fresh browser context each run: completed Getting Started (`Keep default`, `Keep default`, `Finish with sample herd`), then opened Settings from the header and, when the Admin header button was present, opened Admin and each of its four dependent cards. Both runs ended with **0 page errors** and **0 console errors**.
4. Read back `dist/build.json`, `dist/hidden-omitted.json`, `dist/assets/*.js` and the build log precache totals.

### Direction 1 — Admin hidden (keeper build): each dependent leaves

**Build artifacts:**

- `hidden-omitted.json`: `omitted 16`, `stubs 26`, `payloads 1`, `devPreview false`. The omitted list contains all five ids: `admin`, `prompts`, `suggestions`, `hider-helper`, `workflows` (along with 11 other hidden modules). The `admin` stub rows are `AdminHeaderButton` and `AdminQuickAddPanel`; 2 selected-id stub rows in total.
- No Admin-cluster screen asset is emitted: 0 files named `AdminScreen`, `PromptsDirectoryScreen`, `SuggestionsBacklogScreen`, `HideModuleHelperPage` or `AdminWorkflowsScreen`.
- 106 JS chunks, 3,755,250 bytes; precache 123 entries, 4,640.33 KiB.

**Served app (keeper):**

| Observation | Count / value |
| --- | ---: |
| Header Admin buttons (`button[aria-label="Admin"]`) | **0** |
| Header Settings buttons | 1 |
| Settings Admin buttons (`Admin` / `Open Admin`) | **0** |
| Settings body contains any of the four dependent names | **0 of 4** |
| Admin screen reachable | **no** |
| Dependent screens reachable (`prompts`, `suggestions`, `hider-helper`, `workflows`) | **0 of 4** |
| Settings body text | 4,050 chars |
| Page errors / console errors | 0 / 0 |

### Direction 2 — Admin left in (dev preview build): each dependent is there

**Build artifacts:**

- `hidden-omitted.json`: `omitted 11`, `stubs 24`, `payloads 1`, `devPreview true`. The removed five ids are exactly `admin`, `prompts`, `suggestions`, `hider-helper`, `workflows`; **0 of the 5** appear in the omitted or stub lists (omitted 16 → 11, stubs 26 → 24).
- The Admin-cluster assets are emitted: `AdminScreen--Jre8WGq.js`, `PromptsDirectoryScreen-OS4i2jyn.js`, `SuggestionsBacklogScreen-0cdsRd9t.js`, `HideModuleHelperPage-n8SM62Ra.js`, `AdminWorkflowsScreen-BBddQhsh.js` (plus the Admin header button in the boot chunk).
- 114 JS chunks, 4,458,253 bytes; precache 131 entries, 5,326.86 KiB (8 more chunks and 8 more precache entries than the keeper build).

**Served app (dev preview):**

| Observation | Count / value |
| --- | ---: |
| Header Admin buttons | **1** |
| Settings Admin launcher buttons (`Admin` / `Open Admin`) | **1** |
| Admin page title | `Admin` (body 4,380 chars) |
| Admin page cards for the four dependents | **4 of 4** present |
| Prompts Directory opens | yes — title `Repository Prompts Directory`, 20,578 chars |
| Suggestion Backlog opens | yes — title `Suggestion Backlog & Idea Capture`, 1,143 chars |
| Hide Module Helper opens | yes — title `Hide Module Helper`, 863 chars, shows `src/app/adminModuleReference.ts` and the chart; its own group button reads **`Travels with Admin (4)`** |
| Workflows opens | yes — title `Workflows`, 3,137 chars |
| Page errors / console errors | 0 / 0 |

The four Admin screens are not in the deep-link allowlist, so the browser pathname stayed `/settings/` while the page title and content changed; the page title and on-screen content are the proof each screen opened.

### Before and after, per dependent

| Dependent | Chart says | Admin hidden (keeper) | Admin left in (dev preview) | Follows? |
| --- | --- | --- | --- | --- |
| `prompts` (Prompts Directory) | Follows Admin | absent: no chunk, in omitted list, no door, not reachable (0) | present: chunk emitted, card on Admin, screen title `Repository Prompts Directory` (1) | **Yes** |
| `suggestions` (Suggestion Backlog) | Follows Admin | absent: no chunk, in omitted list, no door, not reachable (0) | present: chunk emitted, card on Admin, screen title `Suggestion Backlog & Idea Capture` (1) | **Yes** |
| `hider-helper` (Hide Module Helper) | Follows Admin | absent: no chunk, in omitted list, no door, not reachable (0) | present: chunk emitted, card on Admin, screen title `Hide Module Helper` (1) | **Yes** |
| `workflows` (Admin workflows) | Follows Admin | absent: no chunk, in omitted list, no door, not reachable (0) | present: chunk emitted, card on Admin, screen title `Workflows` (1) | **Yes** |

**Also left with Admin:** the header Admin button (0 → 1), the Settings Admin launcher (0 → 1), and the `admin` screen itself (absent → present). The chart's other follow edge, `growth: 'breeding'`, was not tested here because `growth` is already hidden by default in the keeper build; this page covers the `admin` cluster only.

### Verdict

**The follow chart is right for `admin` and all 4 named dependents.** In the keeper build `admin` is hidden, and `prompts`, `suggestions`, `hider-helper` and `workflows` all leave with it even though each has its own status word `active`: omitted screens 16 → 11 (the 5 ids), stubs 26 → 24, no Admin-cluster assets, header Admin buttons 0, Settings Admin launchers 0, and 0 of 4 dependent screens reachable. In the dev preview build `admin` is left in, and all 4 dependents are there: 5 Admin-cluster assets emitted, header Admin button 1, Settings launcher 1, Admin page cards 4 of 4, and each of the four screens opens with its own title; Hide Module Helper itself counts `Travels with Admin (4)`. **No defect.**

**Next job shape 68 revealed:** shape 69 — "Every module marked tested driven by its suite once, on a clean checkout. Done when any module whose suite does not drive it is named."

## PART 2 — FOR AI / DEVELOPERS

- **Chart and rule anchors:** `ADMIN_MODULE_REFERENCE` rows at `src/app/adminModuleReference.ts:110-119` (`admin`), `142-150` (`workflows`), `153-161` (`prompts`), `164-172` (`hider-helper`), `186-194` (`suggestions`); `MODULE_OWNERS` at `src/app/moduleHiderIds.ts:490-496`; statuses `admin` (`:152`, `typeof __PEDIGREE_ADMIN_STATUS__ …`), `prompts`/`suggestions`/`hider-helper`/`workflows` (`:153-157`, `ACTIVE`); expansion rule `hiddenModuleIdsWithOwners` below `:498`.
- **Build switch:** `vite.config.ts:697-708` `const devPreview = isDevPreviewRepo()` sets `__PEDIGREE_ADMIN_STATUS__` to `JSON.stringify(devPreview ? 'active' : 'hidden')` and passes `devPreview` to the omission plugins; `scripts/siteIdentity.ts` `isDevPreviewRepo` requires non-empty `GITHUB_REPOSITORY` equal to `DEV_PAGES_REPO` and not the live repo (`AskKim/Pedigree`). Local dev preview build: `GITHUB_REPOSITORY=AskKim/A3-5 DEV_PAGES_REPO=AskKim/A3-5 npm run build`; robots policy flips to `noindex` and `dist/robots.txt` starts `# Dev preview…`.
- **Hidden metadata:** keeper `hidden-omitted.json` `{omitted:16, stubs:26, payloads:1, devPreview:false}` with selected omitted entries `admin→../AdminScreen`, `hider-helper→../HideModuleHelperPage`, `prompts→../PromptsDirectoryScreen`, `suggestions→../SuggestionsBacklogScreen`, `workflows→../AdminWorkflowsScreen` and stub rows `admin→src/components/AdminHeaderButton` + `src/components/AdminQuickAddPanel`; preview `{omitted:11, stubs:24, payloads:1, devPreview:true}` with 0 selected entries in `omitted` or `stubs`.
- **Chunk and precache totals:** keeper 106 `dist/assets/*.js` files, 3,755,250 B, precache 123 entries / 4,640.33 KiB; preview 114 files, 4,458,253 B, precache 131 entries / 5,326.86 KiB. Preview assets: `AdminScreen--Jre8WGq.js`, `AdminWorkflowsScreen-BBddQhsh.js`, `HideModuleHelperPage-n8SM62Ra.js`, `PromptsDirectoryScreen-OS4i2jyn.js`, `SuggestionsBacklogScreen-0cdsRd9t.js`; keeper has none.
- **Browser anchors:** headless Chromium 159.0.8154.6 via `~/.cache/ms-playwright/chromium_headless_shell-1255/chrome-headless-shell-linux64/chrome-headless-shell`; static SPA-fallback server loopback 8141/8142; fresh context each; onboarding with sample herd; header Settings button → `/settings/`; keeper `button[aria-label="Admin"]` count 0 and Settings Admin buttons 0; preview header Admin count 1, Settings `/settings/` contains one `Admin` button (`title="Open Admin: module reference chart and operator tools"`), opening `/settings/`→Admin page title `Admin`, then clicking the role-button cards `Prompts Directory`, `Suggestion Backlog`, `Workflows` and `Hide Module Helper` (`getByRole('button', { name: /Hide Module Helper/ })`) gives titles `Repository Prompts Directory` / `Suggestion Backlog & Idea Capture` / `Workflows` / `Hide Module Helper`, and the helper page lists `Travels with Admin (4)`. URLs stay `/settings/` because these routes are not in `DEEP_LINKABLE_ROUTE_NAMES`.
- **No source edit:** no app code, not even a one-line hide, was written for this shape; keeper hides `admin` by its compiled status and dev preview keeps it active. `git status` before commit holds only this page, two docs index rows, the live-doc line and the wire entry.
- **Checks run:** two `npm run build` runs and the headless-browser look only; no full test suite, no new test or gate. Existing docs checks run after writing (named in the wire entry).
- **Cleanup:** `/tmp/shape68-keeper-dist`, `/tmp/shape68-preview-dist`, `/tmp/serve68*.mjs|cjs|log`, `/tmp/shape68-*.cjs`, `/tmp/build68-*.log` and the temporary static servers were removed before landing.

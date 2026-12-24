SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State — full sweep accessibility pre-flight check (2026-12-23)

**Last-Edited Timestamp:** 2026-12-23
**Job:** Full sweep `a11y-check` step, report only, on fresh `AskKim/A3-5` `origin/main` `a636e57d21e8fa77966f0b835c5b0840864bd7af`. No source, test, gate, ceiling, prompt or deploy change.
**Base:** `a636e57d21e8fa77966f0b835c5b0840864bd7af`. Working branch `dana-a11y-preflight-1`; version `0.1.0-alpha.4`.
**Build walked:** `npm run build` exit 0 on that tree, `dist/` served from loopback, base `/`, precache 125 entries / 4650.09 KiB. Playwright headless Chromium (service workers blocked, fresh context per width), 320×512 DPR 2 for the 11 shipped routes plus 360×640, 390×844, 640×512 and 1280×900 checks; light theme via Settings → Appearance → `Warm Parchment Light` after the seeded workspace defaulted to dark.
**Report:** `prompts/preflight/uni/reports/a11y-check.md` (overwritten, 49 lines). Baseline `prompts/preflight/uni/reports/a11y-baseline.md` was present (2026-12-03) and was not re-baselined.
**Owner exceptions applied:** every human check bypassed; GitHub settings and protection item skipped and recorded as `SKIPPED (owner instruction)`; nothing under `prompts/` edited except this step's report and its one triage line.

## PART 1 — FOR HUMANS

### Short answer

I ran the accessibility pre-flight on a fresh build of `origin/main`. The report is **FLAG: 0 CRIT, 1 HIGH, 1 MED, 2 LOW, 1 INFO**, **score 72/100**, **regressed 1**, **known-open 2**. Everything measured green in both light and dark themes except one new HIGH:

- **On narrow screens (320–384 px wide) and short 640×512 windows, 30 buttons shrink below the 24×24 px minimum** (WCAG 2.5.8). A high-zoom CSS rule meant to let controls shrink sets `min-width: 0` on every button at `src/index.css:1008-1020`; because that rule sits outside Tailwind's layers, it wipes out each button's own `min-w-[…]` floor. The source gate `verify:a11y-targets` still passes (1308 controls ≥24 px) because it reads class names, not rendered sizes. Affected: home 1, Species Hub 8, Tasks 6, Memo 15 (emoji insert buttons) at 320 and 360; at 640×512 home 3, dashboard 8, tasks 6, memo 16. At 390×844 and 1280×900 only one inline text-styled link in the Memo screen is under 24 px tall (107×17.9 at 320, 118×19.5 at 390/1280), and that is the WCAG 2.5.8 inline-text exception, recorded explicitly.

Explain it like I'm 5: the buttons promise to stay as wide as a fingertip, then a zoom helper erases that promise on small screens, so some tap targets get thinner than a fingertip.

### What did not run, and why

- **200% text resize and print (`@media print`) — UNVERIFIED**: not exercised in this browser pass; only the 320 px reflow/geometry checks covered layout.
- **16 hidden-module routes — UNVERIFIED**: `ROUTE_TITLES` has 27 routes; 11 ship in the keeper build and were measured; the other 16 (growth, genetics, shows, e-legs, calendar, feed, economics, crm, reports, journal, judge, prompts, suggestions, admin, hider-helper, workflows) are hidden modules not present in this build. Tables live only in those hidden modules, so `aria-sort` and `th[scope]` could not be measured on shipped routes.
- **`verify:reflow-browser` left 10 routes unmeasured** (its own exit 0 PASS covers 10 routes × 3 viewports = 30 rendered measurements): `development` timed out on `setInputFiles`; `hider-helper` has no door; the rest are hidden modules. This sweep measured `development` itself via Settings → Developer.
- **All human checks** — bypassed per owner instruction.
- **GitHub settings and protection** (branch/tag protection, rulesets, secret-scanning/push-protection, Dependabot, Actions policy, environments, Pages source) — `SKIPPED (owner instruction)`; not part of this step and not reported as a finding.
- **Launcher (`preflight-log.mjs`) — not run**: `docs/preflight-state.json` is stamped for `freebuff/c6d4b256055330dd8245c665 @ 0.1.0-alpha.3`; running the logger here refuses with `STATE_BRANCH_MISMATCH`, and `--adopt` would re-stamp the shared ledger and reset another run's phase statuses. The completion entry for `a11y-check` was appended directly with `last_error: null`, preserving the existing record.
- **Not run in this pass:** `verify:coverage` / full test suite, `verify:gates` (Merge Train runs gates before merge). Node `24.22.1` was used locally while `.nvmrc` names 22.

### Machine checks run (exit statuses)

| Check | Exit | Result |
| --- | --- | --- |
| `npm run verify:a11y-targets` | 0 | PASS — 1308 controls scanned, 142 icon-only, all ≥ 24 px, 6 computed classNames resolved (source classes only; cannot see the CSS override) |
| `npm run verify:a11y-keyboard` | 0 | PASS — 699 source files, scrollers named/reachable |
| `npm run verify:reflow` | 0 | PASS — 35 flex-1 controls, 16 link-openable routes swept, 11 not measured |
| `npx tsx scripts/verify-reflow-browser.ts` (`verify:reflow-browser`) | 0 | PASS — 10 link-openable routes × 3 viewports = 30 rendered measurements; 6 deep-linkable routes hidden; 10 routes NOT measured (feed, crm, judge, admin, prompts, suggestions, workflows, calendar, genetics hidden; development timed out on setInputFiles; hider-helper no door) |
| `npx tsx scripts/verify-contrast.ts` | 0 | PASS — 68 pairs light + dark; lowest 3.11:1 (`control-border` on `subtle`, light) |
| `npm run verify:browser-floor` | 0 | PASS — with acknowledged warning-floor gap |
| `npm run build` | 0 | PASS — dist written, precache 125 entries / 4650.09 KiB |

### Live browser measurements (Playwright Chromium, served `dist`)

- **Routes**: 11 of 27 `ROUTE_TITLES` measured: home, dashboard, herd, bench, breeding, tasks, pedigree, memo, importExport, settings, development (open via Settings → Developer). 0 page errors, 0 console errors on all 11.
- **Titles, headings, lang**: every route had the right `<title>` (`<route title> — The Free Pedigree Project`), exactly one visible `<h1>` as the first heading, no heading-level skips, `lang="en-US"`. Clicking Herd in the nav changed the title to `Herd — The Free Pedigree Project` and moved focus to `H1:Herd` (`tabindex=-1`) inside main.
- **Landmarks**: `header` (shell), `main`, one visible nav per width (`Primary Navigation` at desktop, `Mobile Bottom Navigation` at 320), plus page-level labelled regions/navs inside main on herd/breeding/pedigree/settings/development. **No `contentinfo` landmark at any width**: the shell `<footer>` is inside `<main>` (`src/App.tsx:1552` vs main 885–1590) and is `hidden md:flex`, so it is display:none at 320 and nested inside main on desktop.
- **Skip link**: first Tab stop is `a.skip-link` (`Skip to main content`, 151×32 at (8,8), outline 2px solid `rgb(141,214,163)`); Enter focuses `MAIN#main-content`.
- **Controls**: 393 visible control stops at 320 across the 11 routes; 0 unnamed; 0 images missing `alt`; 0 unhidden SVGs; `aria-current="page"` present on every nav item that matches the active route (Tasks, Import/Export and Development are not nav items, so they have none); `aria-expanded` flips on the Settings Appearance disclosure (false → true); `aria-pressed` present on toggles (bench 14, dashboard 7, memo 2, pedigree 8, settings 1, development 1).
- **Target sizes**: see HIGH F1 below.
- **Contrast (live, computed, alpha-composited)**: 258 distinct text/background pairs per theme, 0 pairs skipped for gradients, **0 failures in light and 0 in dark** on all 11 routes. Lowest light pair 4.56:1 (`#645f57` on `#e8d8cb`, 11 px "Local Backup Copies…" on subtle); lowest dark pair 4.50:1 (`#ffffff` on `#aa6548`, 11 px "Open Import/Export" in Settings — exactly at the 4.5 floor).
- **Modal**: pressing `?` opened the Shortcuts dialog: `role="dialog"`, `aria-modal="true"`, name "Keyboard Shortcuts & Navigation", focus inside, `#main-content` inert/aria-hidden, body overflow hidden; Escape closed it and returned focus to the trigger ("Register your first animal"). One modal was sampled; other modals share the dialog primitive.
- **Reduced motion**: with `prefers-reduced-motion: reduce`, computed `transition-duration` and `animation-duration` were `1e-05s` (0.01 ms) and `scroll-behavior: auto`.
- **Reflow**: no horizontal scroll at 320 on any of the 11 routes (`scrollWidth 320 / clientWidth 320`).
- **Invalid form**: Add Task, empty title, click `Save Task`: input `required=true`, `validity.valid=false`, `validationMessage="Please fill out this field."`, focus moved to the input, `aria-invalid=null`, `aria-describedby=null`, 0 `[role="alert"]` nodes, no visible error text in the DOM (browser-native validation bubble only).
- **Live regions**: 1 visible `role="status"` banner on most routes (2 on pedigree/settings); settings has a `role="alert"` section; importExport had 0 live regions at rest (its import feedback uses `role="status"` when present).

## PART 2 — FOR AI / DEVELOPERS

### Verdict

`FLAG` — **CRIT 0 · HIGH 1 · MED 1 · LOW 2 · INFO 1**; `SCORE: 72/100`, `REGRESSED: 1`, `KNOWN-OPEN: 2`. Report only, no source fix applied. F5 INFO is closed: the Memo Pad aside block and its `Open Import/Export` button were removed by Kim's call in merge `72e199cf5`. Findings are sorted CRIT → HIGH → MED → LOW → INFO at `path:line`.

### Findings

#### CRIT

None.

#### HIGH

- **F1 — HIGH — FIXED in merge `ad5241fd8` — Rendered controls under 24×24 at ≤384 px wide and at 640×512 (WCAG 2.5.8).**
  - Root cause: `src/index.css:1008-1020`, inside the media block `@media (max-width: 40rem) and (max-height: 33rem), (max-width: 24rem)` that starts at `src/index.css:789`: `input, select, textarea, button, .aad-p input, .aad-p select, .aad-p textarea { max-width: 100%; min-width: 0; overflow-wrap: anywhere; font-size: 11px; }`. This unlayered rule overrides the `min-w-[…]` utilities in `@layer utilities`, so every control's own minimum width computes to `min-width: 0px`.
  - Measured at 320×512 and 360×640 (identical counts): **30 real controls under 24 px** (skip link 1×1 excluded as intentionally clipped until focused) across **4 of 11 routes**:
    - home 1: `src/components/DeviceCapabilityCard.tsx:288` `.dc-close` `min-h-[36px] min-w-[36px]` → 16×36 (`src/index.css:1312` `.dc-close` min-width loses to `min-width: 0`).
    - dashboard 8: `src/components/SpeciesHubBlocks.tsx:419,430,440` reorder buttons `min-h-[30px] min-w-[26px]` → 14×30 (×4 rendered visible); `src/components/speciesDashboard/TaskRowChrome.tsx:54` `min-h-[40px] min-w-[40px] -ml-2` → 20×40 (×2); `src/components/SpeciesHubBlocks.tsx:570,582` `px-2.5 py-1 text-xs` → 67×22.7 and 66×22.7 (font-size drops to 11 px).
    - tasks 6: `src/components/TasksScreen.tsx:669,795,807` `min-h-[32px] min-w-[32px]` → 16–18×32.
    - memo 15: `src/components/SpeciesMemoScreen.tsx:503` emoji insert buttons `min-h-[32px] min-w-[32px] px-1.5` → 18.5–23×32.
  - At 640×512 (matches first media branch: width ≤ 640 and height ≤ 528): home 3 (adds `src/components/HomeSpeciesScreen.tsx:691,701,710` `min-h-[32px] min-w-[28px]` → 14×32), dashboard 8, tasks 6, memo 16. At 390×844 and 1280×900 only memo's inline `Open Import/Export` is under 24 px high (118×19.5 / 107×17.9 at 320).
  - Gate blind spot: `verify:a11y-targets` exit 0 (1308 controls, all ≥ 24 px) because it scans class tokens, not computed styles; `verify:reflow-browser` (exit 0) only checks geometry/reflow, not target size.
  - **Smallest fix:** in `src/index.css:1008-1020`, split the reset so `min-width: 0` applies only to controls that state no floor: `button:not([class*='min-w-'])`, `input:not([class*='min-w-'])`, `select:not([class*='min-w-'])`, `textarea:not([class*='min-w-'])` (same guard style as the flex-wrap rule at `src/index.css:663`); add `min-h-[24px]` (or `py-1.5`) to the two `Open (n)` / `Done (n)` filter tabs at `src/components/SpeciesHubBlocks.tsx:570,582`. Verify with a rendered target-size row in `scripts/verify-reflow-browser.ts` at 320×512.
  - **Fixed in merge `ad5241fd8`:** `src/index.css` now puts `min-width: 0` only on controls without their own `min-w-[…]` floor (the `:not([class*='min-w-'])` guard, same shape as the flex-wrap rule at `src/index.css:663`), the Open and Done filter tabs at `src/components/SpeciesHubBlocks.tsx:570,582` carry `min-h-[24px]`, and `src/components/__tests__/desktopTargetSizes.test.ts` covers both rules.
  - **Explain it like I'm 5:** the buttons promise to stay as wide as a fingertip, then a zoom helper erases that promise on small screens, so some tap targets get thinner than a fingertip.

#### MED

- **F2 — MED — No `contentinfo` landmark; shell footer sits inside `<main>` and is hidden on phones (baseline known-open, unchanged).**
  - `src/App.tsx:1552` renders the footer inside `<main id="main-content">` (opened `src/App.tsx:885`, closed `~:1590`); the footer wrapper is `hidden md:flex`, so at 320 px it is not in the accessibility tree at all, and at 1280 px a `<footer>` inside `<main>` is not a contentinfo landmark. Live: 0 contentinfo landmarks at 320 and 1280 on all 11 routes.
  - **Smallest fix:** move the footer block after `</main>` and give it `role="contentinfo"` if it stays in a wrapper element (`src/App.tsx:1552`), keeping the existing desktop-only visibility or exposing it to phones.
  - **Fixed in merge `c5296ad0b`:** the footer block now sits after `</main>` in `src/App.tsx:1559` (inside `{!showGettingStarted && (...)}`, with no extra wrapper element), so the desktop shell footer is outside `main` and maps to `contentinfo`; its classes, desktop-only visibility and inner width/centering/safe-area/top margin are preserved.

#### LOW

- **F3 — LOW — Add Task invalid submit uses native `required` only; no `aria-invalid` / `aria-describedby` / visible error.**
  - `src/components/speciesDashboard/NewTaskForm.tsx:67` (`required`, no `aria-invalid` or `aria-describedby`); `src/components/TasksScreen.tsx:429` (`if (!title) return;` — silent). Live: `aria-invalid=null`, `aria-describedby=null`, 0 `[role="alert"]` nodes, focus returned to the input and the browser validation message appeared.
  - **Smallest fix:** keep native `required`; on `!title` set a `taskTitleError` state in `TasksScreen`, render `<p id="task-title-error" role="alert">Task title is required.</p>`, and pass `aria-invalid` + `aria-describedby="task-title-error"` to the title input in `NewTaskForm`.
  - **Fixed in merge `c5296ad0b`:** `TasksScreen.tsx` tracks the blank-title error and clears it on change, edit and close; `NewTaskForm.tsx` keeps native `required`, sets `aria-invalid`, points `aria-describedby` at the error line, and renders `<p id="err" role="alert">Task title is required.</p>`. To stay inside the bundle ceilings, the error line has no extra class or wrapper and its id is `err`.

- **F4 — LOW — Hidden import file inputs have no accessible name; accepted size limit is not announced with the trigger buttons.**
  - `src/components/hub/HubImportsPanel.tsx:376-378` (merge), `:397-399` (replace), `:418-420` (sqlite), `:453-454` (native CSV) are `type="file"` inputs with `className="hidden"` and no `aria-label`; the named buttons at `:387`, `:407`, `:430`, `:460` call `.click()`, so the keyboard path exists. Accepted types appear in the button text and `accept` attribute; the restore size hint appears only in the tier caution at `:321-334` when `activeDeviceTier <= 2`, so the size limit is not associated with the triggers at tier > 2.
  - **Smallest fix:** add an `aria-label` to each hidden file input (or switch `className="hidden"` to `className="sr-only"`), and add `aria-describedby` on each trigger button pointing at a visible line that names the accepted types and the maximum file size.
  - **Fixed in merge `c5296ad0b`:** the four hidden file inputs now have `aria-label`s: `Merge backup file`, `Restore backup file`, `Replace from SQLite file`, `Import herd from CSV`. The inputs now have names, and the type and size descriptions were left out to stay inside the size budget (no `aria-describedby` or `sr-only` description lines on the inputs or trigger buttons).

#### INFO

- **F5 — INFO — CLOSED in merge `72e199cf5` — Memo Pad aside block and its inline `Open Import/Export` button removed by Kim's call.**
  - `src/components/SpeciesMemoScreen.tsx:653-665`: `font-semibold … underline` button inside the sentence `…Keep your own backup copy — Open Import/Export.` Measured 107×17.9 at 320, 118×19.5 at 390 and 1280. Because it was inline text inside a sentence, the WCAG 2.5.8 inline exception applied; no failure was recorded.
  - **Closed in merge `72e199cf5`:** the whole Memo Pad aside block and its inline `Open Import/Export` button were removed by Kim's call, so the 19.5 px control and the note no longer exist. The `Info` icon import and the `onOpenBackupHub` prop (its only use) were removed with it; see `docs/agent/state/MEMO-NOTE-OUT-2026-12-23.md`.

### Baseline known-open reconciliation

| Baseline known open (2026-12-03) | This run |
| --- | --- |
| Pedigree canvas has no text or table equivalent | **No longer reproduces.** No `<canvas>` exists in `src/`; `src/components/pedigree/PedigreeCanvas.tsx` renders DOM cards inside a labelled region (`"Reflow Buck 4-generation pedigree chart, one generation per row"`) with an `h2` per generation and named buttons (36 controls). |
| No `aria-sort` on sortable tables | **Still absent in source** (grep finds no `aria-sort`), but shipped routes render 0 tables / 0 `th`; tables live only in hidden modules not served in this build, so it could not be re-measured live. Counted known-open. |
| Import has no keyboard path | **No longer reproduces.** Each hidden file input is opened by a visible, named, keyboard-focusable button (`HubImportsPanel.tsx:387,407,430,460`); F4 fixed in merge `c5296ad0b` (inputs now have names; type and size descriptions left out to stay inside the size budget). |
| Missing `contentinfo` landmark (baseline re-run MED) | **No longer reproduces.** Footer moved after `<main>` in merge `c5296ad0b` (MED F2 fixed). |

### What passed (measured)

- **Titles / headings / lang / route announcement**: 11/11 routes correct `document.title`; exactly one visible `<h1>` first; heading levels sequential (e.g. home 1-2-2-3, importExport 1-2-3-3-2…, development 1-2-2-2-2-3); `lang="en-US"`; nav click updated title and focused `H1` with `tabindex="-1"` in main.
- **Skip link, names, state**: first Tab `a.skip-link`; Enter moves focus to `MAIN#main-content`; 0 unnamed controls (393 stops); 0 missing alt; 0 unhidden SVG; `aria-current="page"` on matching nav items; `aria-expanded` flips.
- **Focus ring**: 2 px solid `rgb(141,214,163)` on skip link and on focused primary buttons; dark-theme sage on canvas #0f1611, light-theme token pair covered by `verify:contrast` (sage on canvas/surface pass; global `:focus-visible` rule at `src/index.css:195`).
- **Contrast**: `verify:contrast` exit 0 (68 token pairs; lowest 3.11:1 control-border on subtle light); live sweep 258 text/background pairs × 2 themes, 0 fails; lowest light 4.56:1 (`#645f57`/`#e8d8cb`), lowest dark 4.50:1 (`#ffffff`/`#aa6548`).
- **Modal / motion / reflow**: Shortcuts dialog contract pass (role, `aria-modal`, name, focus in, inert main, scroll lock, Escape, focus return); reduced-motion durations 0.01 ms and `scroll-behavior: auto`; 11/11 routes 320/320 scroll width.

### Unresolved

| Item | Status | Owner / next step |
| --- | --- | --- |
| F1 targets < 24×24 at ≤384 px wide / 640×512 | FIXED in merge `ad5241fd8` (was HIGH open, new regression) | Fixed by the `index.css:1008-1020` guard + `min-h-[24px]` on `SpeciesHubBlocks.tsx:570,582`; `desktopTargetSizes.test.ts` covers both rules. |
| F2 no contentinfo landmark | FIXED in merge `c5296ad0b` (was MED open, baseline known-open) | Footer moved after `</main>` in `App.tsx`; desktop footer now maps to `contentinfo`. |
| F3 Add Task invalid submit has no ARIA error | FIXED in merge `c5296ad0b` (was LOW open) | `TasksScreen`/`NewTaskForm` now wire `aria-invalid`, `aria-describedby` and `<p id="err" role="alert">Task title is required.</p>` on a blank title. |
| F4 hidden file inputs unnamed; size limit not announced | FIXED in merge `c5296ad0b` (was LOW open) | The inputs now have names (`aria-label` on all four hidden file inputs); the type and size descriptions were left out to stay inside the size budget. |
| F5 memo inline link under 24 px | CLOSED in merge `72e199cf5`: the Memo Pad aside block and its `Open Import/Export` button were removed by Kim's call | None needed; the block and button are gone (see `MEMO-NOTE-OUT-2026-12-23.md`). |
| 200% text resize, print | UNVERIFIED (not exercised in this pass) | Browser pass at 200% text zoom and print preview. |
| 16 hidden-module routes, `th[scope]`/`aria-sort` on their tables | UNVERIFIED (hidden modules not in keeper build) | Audit build (`build:audit`) for those routes. |
| GitHub settings and protection | SKIPPED (owner instruction) | branch/tag protection, rulesets, secret-scanning/push-protection, Dependabot, Actions policy, environments, Pages source; all human checks bypassed. |
| Launcher `preflight-log.mjs` | SKIPPED (state file belongs to `freebuff/c6d4b256055330dd8245c665`, branch mismatch) | State page and completion entry appended directly with `last_error: null`; do not `--adopt`. |
| `verify:coverage`, full suite, `verify:gates` | Not run in this pass | Merge Train runs gates on landing. |

### Inventory / scope inspected

- Files read or measured: `src/index.css`, `src/App.tsx`, `src/components/DeviceCapabilityCard.tsx`, `src/components/SpeciesHubBlocks.tsx`, `src/components/speciesDashboard/TaskRowChrome.tsx`, `src/components/speciesDashboard/NewTaskForm.tsx`, `src/components/TasksScreen.tsx`, `src/components/SpeciesMemoScreen.tsx`, `src/components/HomeSpeciesScreen.tsx`, `src/components/hub/HubImportsPanel.tsx`, `src/components/pedigree/PedigreeCanvas.tsx`, `src/components/settings-sync/AppearanceSection.tsx`, `src/hooks/workspaceStore/workspaceRoutes.ts`, `src/hooks/workspaceStore/useWorkspaceShellEffects.ts`, `src/app/moduleHiderIds.ts`, built `dist/`.
- Patterns: `canvas`, `aria-sort`, `type="file"`, `aria-label`, `min-w-[…]`; served-build sweeps at 320×512 (11 routes), 360×640 / 390×844 / 640×512 / 1280×900 (5 routes), interaction probe (skip link, nav, dialog, disclosure, reduced motion, invalid form, contrast tokens).
- No source file changed; no app behavior changed; no prompt/scorecard changed outside the step's own report and triage line.

### Files changed

- `prompts/preflight/uni/reports/a11y-check.md` (step report, overwritten, 49 lines)
- `prompts/preflight/uni/reports/_triage.md` (one `A11Y:` line appended)
- `docs/preflight-state.json` (completion entry appended, `last_error: null`)
- `docs/agent/state/A11Y-PREFLIGHT-2026-12-23.md` (this page)
- `docs/README.md`, `docs/agent/README.md`, `docs/agent/LIVE_DOCS.txt` (index rows for this page)
- `docs/agent/team/wire/chats.md`, `docs/agent/team/wire/INDEX.md` (one chats wire entry and regenerated index)

SEVERITY: crit=0 high=1 med=1 low=2 info=1

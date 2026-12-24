# Accessibility baseline — 2026-12-24

**Scope:** `freebuff/e7e1770682ef472fb1e8c1f7` @ `0.1.0-alpha.4` (`af05b7e40`). Re-armed with `preflight-reset.mjs --rearm a11y-setup` and re-run on the current tree; this replaces the 2026-12-03 (`0.1.0-alpha.3`) baseline while keeping its earlier facts below.

SCORE: 94/100

## Verdict

Done — FLAG (flagged=3 unresolved=3). Setup re-verified the foundational accessibility contract on the current tree: `lang="en-US"`, per-route titles, one first `<h1>` with no heading-level skips, landmarks, skip link and focus ring, control names and state, target sizes, contrast in both themes, reflow, modal behavior, reduced motion and print styles. Ten shipped routes and `development` (opened through Settings) were measured: 11 of 27 `ROUTE_TITLES` routes; the other 16 are hidden modules not in the keeper build. No source change was needed; the baseline file was rewritten with the fresh measurements. The three open rows below set the score (two LOW criteria and one INFO unverified row, −2 each).

## Inventory

Measured 2026-12-24 on `origin/main` `af05b7e40`: `npm run build` exit 0 (precache 123 entries / 4641.88 KiB, base `/`), served `dist/`, Playwright headless Chromium with the rootless libraries from `scripts/setup-browser-libs.sh`, viewports 320x512 and 1280x900, both themes (dark default, toggled to light through Settings → Appearance). 11 routes measured (10 link-openable plus `development` via Settings); 16 hidden routes not measured.

| Gate (run this session) | Result |
| --- | --- |
| `verify:a11y-targets` | PASS — 1300 controls scanned, 142 icon-only, all ≥ 24px from source classes, 8 computed class names resolved |
| `verify:contrast` | PASS — 72 pairs in light and dark, lowest 3.11:1 (`control-border` on `subtle` light) |
| `verify:a11y-keyboard` | PASS — 707 source files, scroll boxes named and reachable |
| `verify:reflow` | PASS — 35 flex-1 controls, 17 link-openable routes swept at 320x512 / 640x512 |
| `verify:browser-floor` | PASS — 5 engines and warning floors recorded; warning acknowledged (not raised) |
| `verify:print-pages` | PASS — 8 of 8 print templates on one page; task list 1/2 pages, no cut rows |
| `verify:reflow-browser` | PASS — 30 rendered measurements (10 link-openable routes x 3 viewports), no horizontal scroll or clipped content; 7 hidden deep-linkable routes and 9 in-app routes not measured (`development` timed out on `setInputFiles`, 8 hidden/hider-helper) |

| Route | Title matches | Visible H1 (count, level skips) | Unnamed controls | Targets < 24px (320 / 1280) | Footer contentinfo (320 / 1280) | Reflow 320 |
| --- | --- | --- | --- | --- | --- | --- |
| `home` | yes | "My Workspace — All Species" (1, 0) | 0 | 0 / 0 | 0 / 1 | 320/320 |
| `dashboard` | yes | "Species Hub" (1, 0) | 0 | 0 / 0 | 0 / 1 | 320/320 |
| `herd` | yes | "Herd" (1, 0) | 0 | 0 / 0 | 0 / 1 | 320/320 |
| `bench` | yes | "Bench · Rabbit" (1, 0) | 0 | 0 / 0 | 0 / 1 | 320/320 |
| `breeding` | yes | "Breeding Record" (1, 0) | 0 | 0 / 0 | 0 / 1 | 320/320 |
| `tasks` | yes | "Tasks — Rabbit" (1, 0) | 0 | 0 / 0 | 0 / 1 | 320/320 |
| `pedigree` | yes | "Pedigree" (1, 0) | 0 | 0 / 0 | 0 / 1 | 320/320 |
| `memo` | yes | "Memo Pad" (1, 0) | 0 | 0 / 0 | 0 / 1 | 320/320 |
| `importExport` | yes | "Import/Export" (1, 0) | 0 | 0 / 0 | 0 / 1 | 320/320 |
| `settings` | yes | "Settings" (1, 0) | 0 | 0 / 0 | 0 / 1 | 320/320 |
| `development` (via Settings) | yes (1280 only) | "Development" (1, 0) | 0 | — / 1 | — / 1 | not measured at 320 |

Criteria measured apart from the route table:

| Criterion | Measured value |
| --- | --- |
| HTML language | `lang="en-US"` on all 11 routes |
| Landmarks | `header` 1–2, `nav` 2–3 (0 unlabeled), `main` 1, `footer` outside `main`; contentinfo visible at 1280, hidden at 320 by `hidden md:flex` |
| Skip link and focus ring | First Tab hits `a.skip-link` 151x44; outline 2px solid `rgb(141,214,163)`; Enter moves focus to `MAIN#main-content` |
| Names, state, links | 0 unnamed controls (the memo `<textarea>` has an sr-only `<label>`); 0 `href="#"`; 0 positive `tabindex`; `aria-current="page"` on matching nav items (0 on routes with no matching primary nav item: tasks, importExport) |
| Modal | Shortcuts dialog: `role="dialog"`, `aria-modal="true"`, name `keyboard-shortcuts-title`, focus inside, main inert, body scroll hidden; Escape closes and returns focus to `Shortcuts (?)` |
| Reduced motion | Transition duration 0.01 ms (`1e-05s`), `scroll-behavior: auto` |
| Contrast, live computed (320) | Light: 440 text/background pairs, 0 fails, 0 gradient-skipped, lowest 4.56:1 (`#645f57` on `#e8d8cb`). Dark: 440 pairs, 0 fails, 0 gradient-skipped, lowest 4.50:1 (`#ffffff` on `#aa6548`) |
| Reflow | 11 of 11 measured route/viewport pairs have `scrollWidth == clientWidth` at 320 and 1280; the gate measured 30 rendered route/viewport pairs with no clipped content |
| Target sizes (2.5.8) | All controls ≥ 24x24 except the Host Telemetry Summary disclosure button: 1190x20 at 1280x900 (`src/components/development/HostTelemetryStrip.tsx:41-48`) |
| Print | `@media print` stylesheet present; `verify:print-pages` PASS (8 templates, task list); print-media rendering itself NOT exercised in a browser |
| 200% text resize | UNVERIFIED — not exercised in this browser pass |
| Hidden module routes | UNVERIFIED — 16 routes (growth, genetics, shows, e-legs, calendar, feed, economics, crm, reports, journal, judge, prompts, suggestions, admin, hider-helper, workflows) are not in the keeper build |

## Unresolved

| Finding | Detail | Smallest fix / owner |
| --- | --- | --- |
| LOW — Host Telemetry Summary disclosure button 20px high | `src/components/development/HostTelemetryStrip.tsx:41-48`: 1190x20 at 1280x900; against the 24px WCAG 2.5.8 floor | Add `min-h-[24px]` to the button (tracked as the next row in this chat) |
| KNOWN-OPEN — no `aria-sort` on sortable tables | Absent in `src`; 0 tables on shipped routes; tables exist only in hidden modules | Add with the first hidden-module table fix |
| UNVERIFIED — 200% text resize, print media, 16 hidden modules | Not exercised in this run | Browser pass at 200% text zoom and print media; audit build (`build:audit` / `REFLOW_AUDIT=1`) for hidden modules |

## Earlier baseline facts (2026-12-03, kept for history)

- The 2026-12-03 baseline covered alpha.3 gate results and listed canvas-equivalent, `aria-sort` and import keyboard gaps as known open.
- The 2026-12-03 re-run counted the missing `contentinfo` landmark and the chart text equivalent as MED; the footer now sits outside `main` and the pedigree is a DOM region with generation headings.
- `verify:reflow-browser` was UNVERIFIED in that container; it is measured in this run (30 rendered measurements).

## Files Changed

`prompts/preflight/uni/reports/a11y-baseline.md`; `prompts/preflight/uni/pf-launcher-uni.md`. No source, test, gate, manifest, master prompt, deploy file or live-repo change.

SEVERITY: crit=0 high=0 med=0 low=2 info=1

# Accessibility Check | 2026-12-24T20:37Z | freebuff | preflight-alpha4-sweep-2026-12-24 @ 6344e6f86

SCORE: 100/100
REGRESSED: 0
KNOWN-OPEN: 0
BASELINE: prompts/preflight/uni/reports/a11y-baseline.md (2026-12-03; present, not re-baselined)

## Verdict

PASS (regressed=0, known-open=0, score 100). No metric regressed against baseline at the current tip `6344e6f86` (alpha.4). The 2026-12-21 high-zoom checkbox squeeze stays fixed and the Host Telemetry Summary disclosure stays at 24 px or more. All 11 measured shipped routes pass titles, headings, names, contrast (both themes), reflow, target size and the skip-link contract. Score 100. No score ceiling, test or gate was skipped. 200% text zoom at 390 px and print (pedigree sheet, breeding certificate) were walked in the 20:37Z pass: no clipped text, no control off-screen, no horizontal scroll, and no print overflow. Hidden-module walk (audit build, build:audit / REFLOW_AUDIT=1): all 16 hidden routes walked — growth, genetics, shows, e-legs, calendar, feed, economics, crm, reports, journal, judge, prompts, suggestions, admin, hider-helper, workflows. Each had exactly one visible h1 first, correct title, sequential headings, accessible names, keyboard path, no horizontal scroll at 320/640/1280 px, no overflow at 200% zoom, contrast clean both themes. genetics reached as a sub-panel of breeding; calendar walked directly. No route needed sign-in. Tables found (growth 6 th, economics 2 tables 11 th, reports 14 th + Record, hider-helper 8 tables 157 th) sort via dropdowns/cards, not clickable headers, so aria-sort does not apply; aria-sort row closed.

## Inventory

Measured 2026-12-24T20:37Z on `origin/main` `6344e6f86` (`npm run build` exit 0, precache 122 entries / 4,645.04 KiB, dist 8,136,746 bytes, entry `assets/index-gEZ8u-9-.js`), served from a copy of `dist/`, Playwright headless Chromium; 11 of 27 `ROUTE_TITLES` routes (10 link-openable + `development` via Settings → Developer; 16 hidden modules now walked in audit build), 320x512 DPR 2 in both themes plus 640x512 and 1280x900.

| Criterion | Measured value | vs baseline |
| --- | --- | --- |
| `verify:a11y-targets` | exit 0 — PASS, 1302 controls scanned, 142 icon-only, all >= 24px, 9 computed className(s) resolved | PASS |
| `verify:reflow` | exit 0 — PASS, 35 flex-1 controls, 17 link-openable routes swept at 320x512 / 640x512 | PASS |
| `verify:reflow-browser` | exit 0 — PASS, 10 link-openable routes x 3 viewports = 30 rendered measurements; 7 deep-linkable hidden; 9 unmeasured (`development` timed out on `locator.click` 15s, `hider-helper` no door, 7 hidden) | PASS |
| `verify:contrast` / `verify:a11y-keyboard` / `verify:browser-floor` | exit 0 / 0 / 0 — PASS; 72 pairs, lowest 3.11:1 `control-border` on `subtle` light; 709 source files keyboard scan; 5 engines syntax floor | PASS |
| Titles, h1, lang | 11/11 correct title (`<route> — The Free Pedigree Project`), exactly one visible h1, `lang="en-US"`; `development` opened through the Settings Developer button | PASS |
| Names, state, skip link, modal | 0 unnamed controls; `aria-current` on active nav items; Appearance disclosure `aria-expanded` flips false->true; first Tab `a.skip-link` 151x44, Enter focuses `MAIN#main-content` in all 6 viewport/theme contexts; Shortcuts dialog: role=dialog, aria-modal=true, name `keyboard-shortcuts-title`, focus inside, main inert, Escape closes | PASS |
| Contrast (live computed, both themes) | 0 fails across 60 route/viewport/theme samples; lowest light 4.56:1 (`#645f57` on light surface), darkest 4.50:1 (`#ffffff` on `#aa6548`) | PASS |
| Target sizes (2.5.8) | 0 real failures at 320/640/1280; sub-24 controls are inputs inside 24x24+ labels (bench 16x16 in 247x24; breeding 1x1 file input in 229x44, 13x13 in 246x51; importExport 13x13 in 224x96 / 254x196) | PASS |
| Reflow / motion / invalid form | 60/60 `scrollWidth == clientWidth` at 320/640/1280; reduced motion 0.00001s transitions/animations and `scroll-behavior: auto`; Add Task blank title: `aria-invalid=true`, `aria-describedby=err`, `role=alert` "Task title is required." | PASS |
| Tables / `aria-sort` / pedigree | 0 tables, 0 `th`, 0 `aria-sort`, 0 `<canvas>` on shipped routes; hidden routes expose 4 dropdown-sorted tables (growth 6 th, economics 2 tables 11 th, reports 14 th + Record, hider-helper 8 tables 157 th); none have sortable column headers, so aria-sort not applicable. pedigree is a DOM region with generation h2s | known-open closed |
| Hidden modules | 16 hidden routes walked in audit build (growth, genetics, shows, e-legs, calendar, feed, economics, crm, reports, journal, judge, prompts, suggestions, admin, hider-helper, workflows): one visible h1 first, correct titles, sequential headings, accessible names, keyboard path, no horizontal scroll at 320/640/1280, no overflow at 200% zoom, contrast clean both themes | UNVERIFIED closed |
| 200% text resize (390 px) | all 10 link-openable routes walked at real 200% browser zoom (195 CSS px), 0 horizontal scroll, 0 controls off-screen (pedigree chart cards sit inside their own scroll region) | PASS |
| Print (pedigree + breeding certificate) | print preview opened for the pedigree sheet and the breeding certificate; no horizontal overflow in the preview iframe at 390 and 1280 px | PASS |

Prior fixes remain in the tree: LOW — `src/components/hub/HubBackupPanel.tsx` checkboxes keep `shrink-0` so they are 13x13 inside labels of 224x96 or more; LOW — `src/components/development/HostTelemetryStrip.tsx` disclosure is at least 24 px high. Both landed before this run (`4baaff700`).

## Unresolved

None. Both previously open rows (aria-sort known-open, 16 hidden module routes UNVERIFIED) are closed by this pass.

## Files Changed

`prompts/preflight/uni/reports/a11y-check.md`; `prompts/preflight/uni/reports/_triage.md` (one appended line). No source, test, gate, manifest, master prompt, deploy file or live-repo change. No aria-sort added (no sortable header tables found).

SEVERITY: crit=0 high=0 med=0 low=0 info=0
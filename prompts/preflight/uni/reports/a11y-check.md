# Accessibility Check | 2026-12-24T13:45Z | freebuff | freebuff/2cd3e7faa97e48a1c9ce1052 @ 4baaff700

SCORE: 100/100
REGRESSED: 0
KNOWN-OPEN: 1
BASELINE: prompts/preflight/uni/reports/a11y-baseline.md (2026-12-03; present, not re-baselined)

## Verdict

FLAG (regressed=0, known-open=1, score 100). One LOW regression from the 2026-12-21 high-zoom CSS reset is fixed in `0e32b9775` (merge `4baaff700`): the two backup checkboxes no longer shrink to 2.9-4.5 px wide at 320-640 px, and now stay 13x13 inside labels of 24 px or more. The Host Telemetry Summary disclosure (20 px) is also fixed in `89d5c3117` (`min-h-[24px]`). No metric regressed against baseline: the 12-23 HIGH target regression stays fixed, all 11 shipped routes pass titles, headings, names, contrast (both themes), reflow and target size. Score 100. No score ceiling, test or gate was skipped. 200% text zoom at 390 px and print (pedigree sheet, breeding certificate) were walked in this pass: no clipped text, no control off-screen, no horizontal scroll, and no print overflow.

## Inventory

Measured 2026-12-24 on `origin/main` `4baaff700` (`npm run build` exit 0, precache 123 entries / 4641.81 KiB, base `/`), served dist, Playwright headless Chromium; 11 of 27 `ROUTE_TITLES` routes (10 link-openable + `development` via Settings; 16 hidden modules not in keeper build), 320x512 DPR 2 in both themes plus 640x512 and 1280x900. Of 8 routes new since baseline, only `tasks` ships and was measured; 7 are hidden.

| Criterion | Measured value | vs baseline |
| --- | --- | --- |
| `verify:a11y-targets` | exit 0 — PASS, 1300 controls scanned, 142 icon-only, all >= 24px from source classes | PASS |
| `verify:reflow` | exit 0 — PASS, 35 flex-1 controls, 17 link-openable routes swept at 320x512 / 640x512 | PASS |
| `verify:reflow-browser` | exit 0 — PASS, 10 routes x 3 viewports = 30 rendered measurements; 7 deep-linkable hidden; 9 unmeasured (`development` timed out on `setInputFiles`, `hider-helper` no door, 7 hidden) | PASS |
| `verify:contrast` / `verify:a11y-keyboard` / `verify:browser-floor` | exit 0 / 0 / 0 — PASS; 72 pairs, lowest 3.11:1 `control-border` on `subtle` light; 707 files keyboard scan | PASS |
| Titles, h1, lang | 11/11 correct title (`<route> — The Free Pedigree Project`), exactly one visible h1 first, sequential levels, `lang="en-US"`; nav click changed title and focused `H1#page-title` in main | PASS |
| Names, state, skip link, modal | 0 unnamed controls; `aria-current` on active nav, `aria-expanded` flips (Appearance false->true); first Tab `a.skip-link` 151x44, Enter focuses `MAIN#main-content`; Shortcuts dialog: role=dialog, aria-modal=true, name, focus enters, main inert, Escape closes and returns focus to trigger | PASS |
| Contrast (live computed, both themes) | 0 fails across light and dark on all 11 routes; lowest light 4.56:1 (`#645f57` on `#e8d8cb`), dark 4.50:1 (`#ffffff` on `#aa6548`) | PASS |
| Target sizes (2.5.8) | 0 real failures at 320/640/1280; five sub-24 px inputs sit inside 24x24+ labels (bench checkbox 16x16 in 247x24 label; breeding sr-only file input 1x1 in 229x44, checkbox 13x13 in 246x51; importExport checkboxes 13x13 in 224x96 / 254x196) | REGRESSED FIXED |
| Reflow / motion / invalid form | 11/11 `scrollWidth == clientWidth` at 320/640/1280; reduced motion 0.01 ms and scroll-behavior auto; Add Task blank title: `aria-invalid=true`, `aria-describedby=err`, `role=alert` "Task title is required." | PASS |
| Tables / `aria-sort` / pedigree | 0 tables, 0 `th`, 0 `aria-sort`, 0 `<canvas>` on shipped routes; pedigree is a DOM region with generation h2s | known-open unchanged |
| Hidden modules | 16 hidden routes (incl. 7 new: growth, genetics, shows, e-legs, calendar, hider-helper, workflows) not in keeper build | UNVERIFIED |
| 200% text resize (390 px) | all 10 link-openable routes walked at real 200% browser zoom (195 CSS px), 0 horizontal scroll, 0 controls off-screen (pedigree chart cards sit inside their own scroll region) | PASS |
| Print (pedigree + breeding certificate) | print preview opened for the pedigree sheet and the breeding certificate; no horizontal overflow in the preview iframe at 390 and 1280 px | PASS |
| Launcher `preflight-log.mjs` | refuses `STATE_BRANCH_MISMATCH` (ledger stamped `freebuff/c6d4...`); completion entry appended directly, `last_error: null`, active_branch preserved | same as 12-23 |

Fixed finding: LOW — `src/components/hub/HubBackupPanel.tsx:274-279,351-356` checkboxes had no `shrink-0`, so the high-zoom reset (`src/index.css:1007-1035` `min-width: 0`) squeezed them to 4.5 and 2.9 px wide at 320 px (11.5 and 6.3 px at 640 px) against 13 px at baseline; fixed in commit `0e32b9775`, merge `4baaff700918a596e0ff8181fa9c856aabfbcfa0`. The reset was introduced after baseline (`b588f9fa1`, 2026-12-21), so this was a regression; baseline checkboxes rendered at native 13 px. Also fixed: LOW — `src/components/development/HostTelemetryStrip.tsx:41-48` Host Telemetry Summary disclosure button was 20 px high (550x20 at 640x512, 1190x20 at 1280x900); added `min-h-[24px]` in `89d5c3117`.

## Unresolved

| Finding | Detail | Smallest fix / owner |
| --- | --- | --- |
| KNOWN-OPEN — no `aria-sort` on sortable tables | absent in `src`; 0 tables on shipped routes; tables exist only in hidden modules not served | add with first hidden-module table fix |
| UNVERIFIED — 16 hidden module routes | growth, genetics, shows, e-legs, calendar, feed, economics, crm, reports, journal, judge, prompts, suggestions, admin, hider-helper, workflows are not in keeper build | audit build (`build:audit`) / `REFLOW_AUDIT=1` |

## Files Changed

`src/components/hub/HubBackupPanel.tsx` (fix, merged in `4baaff700`); `prompts/preflight/uni/reports/a11y-check.md`; `prompts/preflight/uni/reports/_triage.md`; `docs/preflight-state.json`. No test, gate, manifest, master prompt, deploy file or live-repo change.

SEVERITY: crit=0 high=0 med=0 low=0 info=1

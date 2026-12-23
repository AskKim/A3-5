# Accessibility Check | 2026-12-23T06:45:00Z | freebuff | dana-a11y-preflight-1 @ 0.1.0-alpha.4

SCORE: 72/100
REGRESSED: 1
KNOWN-OPEN: 2
BASELINE: prompts/preflight/uni/reports/a11y-baseline.md (2026-12-03; present, not re-baselined)

## Verdict

FLAG (regressed=1, known-open=2, score 72). One new HIGH: 30 rendered controls are under 24x24 CSS px at 320x512 and
360x640 (WCAG 2.5.8), because the unlayered high-zoom reset at `src/index.css:1008-1020` overrides Tailwind `min-w-[...]` utilities. `verify:a11y-targets` passes from class tokens only, so the gate cannot see it. All other measured criteria pass in light and dark on the 11 shipped routes.

## Inventory

Measured 2026-12-23 on fresh `origin/main` `a636e57d2` (`npm run build` exit 0, precache 125 entries / 4650.09 KiB, base `/`), served dist, Playwright headless Chromium, 11 of 27 `ROUTE_TITLES` routes (16 hidden modules not in keeper build), 320x512 DPR 2 + 390/640/1280 checks, both themes.

| Criterion | Measured value | vs baseline |
|---|---|---|
| `verify:a11y-targets` | exit 0 — PASS, 1308 controls scanned, 142 icon-only, all >= 24px from source classes | PASS (blind to rendered override) |
| `verify:reflow` | exit 0 — PASS, 35 flex-1 controls, 16 link-openable routes swept | unchanged, PASS |
| `verify:reflow-browser` | exit 0 — PASS, 10 routes x 3 viewports = 30 rendered; 6 deep-link hidden; 10 unmeasured (`development` timed out on `setInputFiles`; `hider-helper` no door) | was UNVERIFIED, PASS |
| `verify:contrast` / `verify:a11y-keyboard` / `verify:browser-floor` | exit 0 / exit 0 / exit 0 — all PASS; 68 contrast pairs, lowest 3.11:1 control-border on subtle light | unchanged, PASS |
| Titles, h1, lang | 11/11 routes correct title, exactly one h1 first, no level skips, `lang="en-US"`; Herd nav click set title and focused H1 (`tabindex=-1`) in main | measured, PASS |
| Skip link / focus ring / names | first Tab `a.skip-link` 151x32 at (8,8), ring 2px `rgb(141,214,163)`; Enter focused `MAIN#main-content`; 0 unnamed controls (393 stops), 0 img missing alt, 0 unhidden SVG; `aria-current` on every matching nav item; `aria-expanded` flips (Appearance false->true) | measured, PASS |
| Target sizes (2.5.8) | 30 controls < 24px at 320x512 and 360x640 on 4/11 routes (home 1, dashboard 8, tasks 6, memo 15) + 1 inline-text exception; 0 at 390x844; 640x512: home 3, dashboard 8, tasks 6, memo 16 | REGRESSED, FAIL |
| Contrast (live computed) | 258 text/bg pairs per theme, 0 gradient-skipped, 0 fails; lowest light 4.56:1 (`#645f57` on `#e8d8cb`), dark 4.50:1 (`#ffffff` on `#aa6548`) | measured, PASS |
| Modal / reduced motion / reflow | Shortcuts `?` dialog: role=dialog, aria-modal=true, name, focus enters, main inert, body locked, Escape closes and returns focus to trigger; reduce: durations 0.01ms, scroll-behavior auto; 11/11 routes 320/320 scrollWidth/clientWidth | measured, PASS (1 modal sampled) |
| Tables / `aria-sort` | 0 tables, 0 `th` on shipped routes; no `aria-sort` anywhere in `src` | KNOWN-OPEN (unchanged) |
| Footer / contentinfo | footer at `src/App.tsx:1552` sits inside main (885-1590) and is `hidden md:flex`; no contentinfo landmark at 320 or 1280 | KNOWN-OPEN MED |
| Pedigree / import keyboard | Pedigree is a DOM region "Reflow Buck 4-generation ..." with h2 per generation (0 `<canvas>` in src); 4 hidden file inputs opened by named buttons | baseline known-open no longer reproduces |
| Invalid form / 200% text / print | Add Task empty title: native `required` only (`aria-invalid=null`, `aria-describedby=null`, 0 role=alert); 200% text resize and print NOT measured | LOW; UNVERIFIED |

## Unresolved

| Finding | Detail | Smallest fix |
|---|---|---|
| HIGH — targets < 24x24 at <=384px wide / 640x512 | `src/index.css:1008-1020` (`min-width: 0` on all controls) inside media block from `:789`; `DeviceCapabilityCard.tsx:288` 16x36; `SpeciesHubBlocks.tsx:419,430,440` 14x30; `TaskRowChrome.tsx:54` 20x40; `SpeciesHubBlocks.tsx:570,582` 22.7 high; `TasksScreen.tsx:669,795,807` 16-18x32; `SpeciesMemoScreen.tsx:503` 18.5-23x32; `HomeSpeciesScreen.tsx:691,701,710` 14x32 at 640x512 | Guard the reset with `:not([class*='min-w-'])` for button/input/select/textarea as `src/index.css:663` does; add `min-h-[24px]` to the Open/Done tabs; add a rendered target-size row to `verify-reflow-browser` |
| MED — no contentinfo landmark (known-open) | `src/App.tsx:1552` footer inside main opened at `:885`, hidden below `md` | Move footer after `</main>` (`:1590`) or give it `role="contentinfo"` outside main |
| LOW — Add Task invalid submit has no ARIA error | `src/components/speciesDashboard/NewTaskForm.tsx:67` `required` only, no `aria-invalid`/`aria-describedby`; `TasksScreen.tsx:429` returns silently; 0 alert nodes | On `!title` set error state and wire `aria-invalid` + `aria-describedby` to a visible `role="alert"` line |
| LOW — hidden file inputs unnamed; size limit not announced | `src/components/hub/HubImportsPanel.tsx:376-378,397-399,418-420,453-454` (`className="hidden"`, no aria-label); size cap named only in tier caution `:321-334` when tier <= 2 | Add `aria-label` (or `sr-only`) on inputs; `aria-describedby` on trigger buttons to a visible types+max-size line |
| INFO — memo inline button 19.5px high (2.5.8 inline-text exception recorded) | `src/components/SpeciesMemoScreen.tsx:653-665`, 107x17.9 at 320 and 118x19.5 at 390/1280 inside a sentence | Optional `inline-flex items-center min-h-[24px] px-1 -mx-1` |
| UNVERIFIED — 200% text resize, print, 16 hidden modules | Not exercised this run; hidden routes (growth, genetics, shows, e-legs, calendar, feed, economics, crm, reports, journal, judge, prompts, suggestions, admin, hider-helper, workflows) are not in the keeper build | Browser pass at 200% text zoom and print; audit build for hidden modules |
| SKIPPED (owner instruction) — GitHub settings and protection | branch/tag protection, rulesets, secret-scanning/push-protection, Dependabot, Actions policy, environments, Pages source; all human checks bypassed | Owner-side only |

## Files Changed

`prompts/preflight/uni/reports/a11y-check.md`; `prompts/preflight/uni/reports/_triage.md`; `docs/preflight-state.json`; `docs/agent/state/A11Y-PREFLIGHT-2026-12-23.md`; `docs/README.md`; `docs/agent/README.md`; `docs/agent/LIVE_DOCS.txt`; `docs/agent/team/wire/chats.md`; `docs/agent/team/wire/INDEX.md`. No source, test, gate, prompt or deploy file changed.

SEVERITY: crit=0 high=1 med=1 low=2 info=1

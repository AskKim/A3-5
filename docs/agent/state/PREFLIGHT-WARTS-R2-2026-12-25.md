SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Preflight warts — row R2 (2026-12-25 order, run 2026-12-26)

**Last-Edited Timestamp:** 2026-12-26

**Row:** `R2` of `AskKim/staging` `plans/workorder-preflight-warts-2026-12-25.yaml` (LOW + INFO a11y from a11y-setup and a11y-check). Source report `prompts/preflight/uni/reports/a11y-check.md` is gitignored (`.gitignore:46`) and was not present on this machine, so the probe results live here; the local report was not rewritten.

**Base and build stamps:** `AskKim/A3-5` `main` `e74e79d87`. Audit build (`npm run build:audit`): entry `assets/index-D3X4R8sX.js`, `builtAt` `2026-12-26T00:33:40.182Z`, `dev: false`. Keeper build (`npm run build`): entry `assets/index-Bmwc8uIx.js`, `builtAt` `2026-12-26T00:39:16.079Z`, `dev: false`. Served from `dist/` on port 3017 with headless Chromium 159.0.8154.6 (Playwright 1255), spacebar library setup `scripts/setup-browser-libs.sh` into `~/.local/pw-libs`.

## PART 1 — FOR HUMANS

### Change

The Settings privacy link stays at the bottom of Settings, but its wrapper is now a plain `<div>` instead of a `<footer>` (`src/components/SettingsAndSyncScreen.tsx`). The app's one global footer (the shortcuts/docs bar in `src/App.tsx`) stays where it was, outside `<main>`. Two palette lows accepted by decision `2026-12-24-restore-alpha-1-warm-palette-and-picker` were not touched. No `aria-sort` was added.

### Proof

- `npx vitest run src/components/__tests__/privacyLinks.render.test.tsx` — PASS (1 test). One "Privacy and data map" link on Settings, one in About.
- Rendered Settings route on the keeper build: at 1280 × 900 it shows exactly **1 contentinfo footer**, outside `<main>` (the global footer); the privacy link is inside `<main>` and is no longer a `<footer>`; 0 footers inside `<main>`. At 390 × 844 the global footer is hidden by design (`hidden md:flex`), so contentinfo count is 0, and the privacy link is still present once, inside `<main>`.

### Probes from the report

| Probe | Result |
| --- | --- |
| Audit build with `REFLOW_AUDIT=1` | RAN — `npm run build:audit` then `REFLOW_AUDIT=1 npm run verify:reflow-browser` exited 0: `PASS (AUDIT BUILD — hidden modules on, not the shipping build) — 10 link-openable route(s) x 3 viewport(s) plus 0 in-app route(s) x 4 widths = 30 rendered measurements`. Limits: 7 deep-linkable screens are hidden in that build (growth, shows, e-legs, calendar, economics, reports, journal) and were not measured; all 9 in-app routes (`feed`, `crm`, `judge`, `development`, `admin`, `prompts`, `suggestions`, `workflows`, `genetics`) were NOT measured because their door click timed out (15000 ms), and `hider-helper` has no door plan. |
| 320 `development` | RAN — on the keeper build at 320 × 512, opened Settings and pressed the `Developer` button: title `Development — The Free Pedigree Project`, h1 `Development`, document scrollWidth 320 = clientWidth 320, no horizontal scroll, 0 clipped controls. |
| 200% zoom | RAN — Settings at 390 × 844 with root font size set to 200%: document scrollWidth 390 = clientWidth 390 (no horizontal page scroll), but 2 header buttons extend past the right viewport edge: `Settings` and `Back to All Species`. Recorded, not fixed in R2. |
| Print | RAN — `npm run verify:print-pages` exited 0: blank print pages PASS 8 of 8 templates (3G–6G portrait and landscape, one page each, no repeated block); task-list print pages PASS (short list one page; 20 chores two sheets with repeated header, no cut row, no split writing line). |
| Invalid form | RAN — Add Rabbit at 390 × 844 with an empty name, pressed `Save Rabbit`: the name input has `aria-invalid="true"` and `aria-describedby` pointing at the visible error, `role="alert"` announces `Enter a name for this animal before saving. An ear tattoo is optional and can be added later.`, dialog stays open. |
| Seeded pedigree canvas | RAN — Pedigree route on the seeded sample herd (`Cinnamon Hollow Ember`): there is no `<canvas>` element; the chart is an SVG inside `role="region"` named `Cinnamon Hollow Ember 4-generation pedigree chart (use arrow keys to pan, +/- to zoom, 0 to reset)`, containing 23 buttons and text (1297 characters); the SVG itself is `aria-hidden="true"`; 0 tables in `<main>`. |

### Limits

- The evidence report `prompts/preflight/uni/reports/a11y-check.md` is not in git and was not on this machine, so its exact "Unresolved" wording could not be compared line by line; the six probes were taken from the row text and run directly.
- The local report file does not exist here, so no local report edit was made.
- The reflow audit build did not measure the 9 in-app routes or the 7 hidden deep-linkable routes; `development` at 320 was covered by a separate door probe instead.
- The 200% zoom probe found two clipped header buttons and leaves that finding carried for a later row.

## PART 2 — FOR AI / DEVELOPERS

**Change:** `src/components/SettingsAndSyncScreen.tsx` line 308: `<footer className="pt-1 text-center">` → `<div className="pt-1 text-center">` (closing tag changed with it). Nothing else in the file changed.

**How the proof and probes ran:** `privacyLinks.render.test.tsx` under vitest/jsdom. Rendered Settings checked with Playwright against the served keeper `dist/` (fresh context, sample herd setup, `?route=settings`), counting `document.querySelectorAll('footer')`, whether each footer is inside `main`, the privacy link, and `page.getByRole('contentinfo').count()`. Probes used a throwaway Playwright script outside the repo (deleted before landing), served from `/tmp/f69-serve` on port 3017; `REFLOW_AUDIT=1 npm run verify:reflow-browser` ran against `npm run build:audit`; `npm run verify:print-pages` ran against the keeper build. No app code, test, gate, prompt, workflow, `AGENTS.md`, palette token or `aria-sort` change was made in R2.

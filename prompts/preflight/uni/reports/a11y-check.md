# Accessibility Check | 2026-12-25T08:48:00Z | freebuff | scorecard-job4-sweep-2026-12-25 @ 8565af041

SCORE: 100/100
REGRESSED: 0
KNOWN-OPEN: 0
UNVERIFIED: 1
BASELINE: prompts/preflight/uni/reports/a11y-baseline.md (2026-12-03; present, not re-baselined)

## Verdict

FLAG (flagged=1 unresolved=1) — the static accessibility gates pass on `8565af041` (`verify:a11y-targets`, `verify:reflow`, `verify:contrast`, `verify:a11y-keyboard`, `verify:browser-floor`), but the rendered browser reflow and route walk did NOT RUN here because Chromium's system libraries are missing (`libnspr4`; `scripts/setup-browser-libs.sh` fails on apt signing keys) and the browser check was left out of this turn by instruction. The browser rows from the earlier `6344e6f8` pass are carried only as prior evidence, not as a pass for this build. The 46 Phase-A scope files changed since `10e732051` include component, stylesheet and storage edits; static checks saw no regression. No source, test, gate, manifest or prompt-rule change.

## Inventory

| Check run on `8565af041` | Exit | Observed result |
| --- | ---: | --- |
| `npm run -s verify:a11y-targets` | 0 | PASS — 1,292 control(s) scanned, 142 icon-only, all >= 24px, 23 computed className(s) resolved |
| `npm run -s verify:reflow` | 0 | PASS — 35 flex-1 form controls have a shrink policy; 17 link-openable routes swept at 320x512@2x / 640x512@2x; 10 routes unmeasured by browser (genetics, feed, crm, judge, development, prompts, suggestions, admin, hider-helper, workflows) |
| `npx tsx scripts/verify-contrast.ts` | 0 | PASS — 130 pair measurements across light and dark, lowest 3.16:1 (control-border on sage-tint, dark high-contrast) |
| `npm run -s verify:a11y-keyboard` | 0 | PASS — 731 source files; windowed scrollers named and keyboard reachable |
| `npm run -s verify:browser-floor` | 0 | PASS — 5 engine syntax floor, CSS baseline recorded, existing sqliteOpfsVfsAdapter allowance |
| `npm run -s verify:reflow-browser` | NOT RUN | Left open for a machine with Chromium's system libraries; no rendered measurement claimed on this build |
| Prior browser walk (2026-12-24T20:37Z, `6344e6f8`) | carried | Titles/h1/names/skip link/modal/contrast/targets/reflow/200% zoom/print and 16 hidden routes were measured then; not re-measured on `8565af041` |

## Unresolved

| Finding | Why | Owner action |
| --- | --- | --- |
| Rendered accessibility walk NOT RUN on `8565af041` | Chromium system library `libnspr4` is missing and `scripts/setup-browser-libs.sh` failed on apt signing keys; this run also left the browser reflow check open by instruction | Run `verify:reflow-browser` and the rendered route walk on a machine with Chromium's libraries, then replace this row with measured values |

## Files Changed

`prompts/preflight/uni/reports/a11y-check.md` only. No source, test, gate, manifest, master prompt, deploy file or live-repo change.

SEVERITY: crit=0 high=0 med=1 low=0 info=1

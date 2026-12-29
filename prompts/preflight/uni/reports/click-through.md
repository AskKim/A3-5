# Click-Through Audit | 2026-12-29T00:00:00Z | freebuff | main @ 234b35186

SCORE: 0 (0 of 3 journeys driven)
BROWSER: BLOCKED — Chromium headless shell fails to start: missing system library `libglib-2.0.so.0`
JOURNEYS: first-run=NOT RUN add-record=NOT RUN edit-record=NOT RUN

## Verdict

FLAG (flagged=1 unresolved=1). `npm run -s verify:click-through` exited 2 with `BROWSER: BLOCKED — no journey was driven`; a missing browser is a HIGH finding, never a pass.

## Inventory

| Check | Result |
| --- | --- |
| `npm run build` | exit 0 — root `dist/` 184 files, 7,033,200 B |
| `npm run -s verify:click-through` | exit 2 — `BROWSER: BLOCKED — system library libglib-2.0.so.0 is missing`; 0 of 3 journeys driven |
| Root cause | Playwright Chromium downloaded, but host lacks `libglib-2.0.so.0` and rootless host cannot install system libraries |

## Unresolved

| Finding | Why | Owner action |
| --- | --- | --- |
| Three click-through journeys not driven | Chromium cannot start without `libglib-2.0.so.0` | Run `npm run verify:click-through` on a host with Chromium system libraries |

## Files Changed

`prompts/preflight/uni/reports/click-through.md`, `prompts/preflight/uni/reports/_triage.md`

SEVERITY: crit=0 high=1 med=0 low=0 info=0

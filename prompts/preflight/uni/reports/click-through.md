# Click-Through Audit | 2026-12-30T02:13:07Z | freebuff | main @ be91a4c9d

SCORE: 0 (0 of 3 journeys driven)
BROWSER: BLOCKED — Chromium headless shell fails to start: missing system library `libglib-2.0.so.0` (Playwright chromium installed once; non-root cannot install OS libraries) | build 7,132,594 B
JOURNEYS: first-run=NOT RUN add-record=NOT RUN edit-record=NOT RUN
SEVERITY: crit=0,high=1,med=0,low=0,info=0

## Verdict

FLAG (flagged=1 unresolved=1). `npm run -s verify:click-through` exited 2 with `BROWSER: BLOCKED — no journey was driven`; a missing browser is a HIGH finding, never a pass.

## Inventory

| Check | Result |
| --- | --- |
| `npm run build` | exit 0 — root `dist/` 186 files, 7,132,594 B |
| `npx playwright install chromium` | exit 0 — browser downloaded once; rerun still blocked by `libglib-2.0.so.0` |
| `npm run -s verify:click-through` | exit 2 — `BROWSER: BLOCKED — system library libglib-2.0.so.0 is missing`; 0 of 3 journeys driven |

## Unresolved

| Finding | Why | Owner action |
| --- | --- | --- |
| Three click-through journeys not driven | Chromium cannot start without `libglib-2.0.so.0`; host is non-root | Run `npm run verify:click-through` on a host with Chromium system libraries |

## Files Changed

`prompts/preflight/uni/reports/click-through.md`, `prompts/preflight/uni/reports/_triage.md`

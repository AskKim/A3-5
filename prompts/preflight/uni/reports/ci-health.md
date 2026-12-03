# CI Health & Build Smoke

## Verdict
FLAG (flagged=4 unresolved=4)

## Inventory

Remote conclusions for `bae76063` (GitHub API, attempt 1): `.github/workflows/ci.yml` **failure**
(run 47020029743 — job list 0 and logs 404 to this token, so the failing step is unread); Preflight
CI success; Repo Guardrails success; CodeQL (actions, javascript-typescript) success; Build Android
APK cancelled (concurrency, benign).

Local, same tree: `build` exit 0; `verify:chunks` **FAIL** — precache 5477 KiB > 5476 budget;
`hidden-omission` PASS (151/151 precache, 120/120 chunks); `indexability` PASS (12 pages);
`reflow-browser` PASS (12 routes x 2 viewports = 24); `memory` PASS. Smoke: HTTP 200, title correct,
`#root` present, `version.json` `0.1.0-alpha.3` = package.

DIST: 9,828 KiB, 3,043 KiB gzip, 151 precache entries / 5,477 KiB, 120 chunks, largest code chunk
368 KiB; no prior release figure recorded, so no delta claimed. Built origins: github,
askkim.github.io, google/graph, fda, merckvetmanual, schema.org — link-kind or JSON-LD, no font,
analytics or third-party script. `x-access-token` only in shipped prompt prose.

PERF: UNVERIFIED (no LCP/TBT/CLS measurement this run). SCOPE: failing CI step unread; no perf
baseline; Phase A `deferred_gates` belong to a ledger stamped for `freebuff/8c00f88…`, so none
were applied to this branch.

## Unresolved

| Finding | Owner action |
| --- | --- |
| CI red on `bae76063`, local gate chain green | read run 47020029743 with a jobs-capable token, name the step, fix or re-run |
| `verify:chunks` precache 5,477 > 5,476 KiB | `--write-budget` in the commit that grew it, or trim prose |
| `prompts/preflight/` text in `prompts-prose` + prompt manifest | declare it shipped in `docs/THREAT_MODEL.md`, or narrow the "must not leak" rule |
| no perf baseline | measure LCP/TBT/CLS x3 with Chromium; first run is the baseline |

## Files Changed

`prompts/preflight/uni/reports/ci-health.md`, `prompts/preflight/uni/reports/_triage.md`

## Durable measurement record

- Gate rows this run: REFLOW-BROWSER: PASS (24 measurements green), CHUNKS: FAIL — precache
  5,477 KiB against the 5,476 KiB budget.

- Prior CI pass (2026-12-02): REFLOW-BROWSER: PASS, 24/24 measurements, PERF: baseline recorded.
- This run (2026-12-03): reflow-browser reported 24 measurements green in the ci-guide step, so
  REFLOW-BROWSER: PASS and 24/24 measurements hold for today; no fresh LCP/TBT/CLS baseline was
  written, so the perf row stays UNVERIFIED and \"PERF: baseline recorded\" above refers to
  2026-12-02 only.

SEVERITY: crit=0 high=2 med=0 low=2 info=3

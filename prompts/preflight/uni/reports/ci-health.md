# CI Health & Build Smoke

## Verdict
FLAG (flagged=2 unresolved=2)

## Inventory

Remote conclusions for `114da462` (GitHub API, `GH_TOKEN` present this run): `.github/workflows/ci.yml`
**failure** (run 47035596893 — the run is readable but its job list returns 0 objects to this token, so
the failing step is still unread); Preflight CI **success**; Repo Guardrails **success**; Build Android
APK **success**; Push on main **success**. Main has since moved to `47c98b44`, whose `ci.yml` is also
**failure** with Guardrails/Preflight/APK green — the red is not a one-commit fluke.

Local, same tree (`114da462`): `build` exit 0; `verify:chunks` **PASS** — 120 chunks, 680 static edges,
largest code chunk 368 KiB, precache 151 entries / 5,478 KiB, every budget held (this run the precache
is inside its ceiling, unlike the 5,477 > 5,476 KiB failure recorded against `bae76063`);
`hidden-omission` PASS (151/151 precache, 120/120 chunks); `indexability` PASS (12 pages);
`memory` PASS; `reflow-browser` **BLOCKED (no Chromium binary)**; `verify:gates` PASS.

DIST: 9,824 KiB, 192 files, 151 precache entries / 5,478 KiB, 120 chunks; `version.json`
`0.1.0-alpha.3` = `package.json`; manifest `id`/`scope`/`start_url` all `./`; no source maps; no
`localhost` URL outside a bundled dependency script string; `prompts/preflight/` prose ships in
`prompts-prose` (see `security-check`).

PERF: UNVERIFIED (no browser for LCP/TBT/CLS this run). SCOPE: failing CI step unread (job list empty
for this token); reflow-browser and perf unmeasured; Phase A `deferred_gates` recorded by other
branches' ledgers were not applied here.

## Unresolved

| Finding | Owner action |
| --- | --- |
| `ci.yml` red on `114da462` and on main's newer `47c98b44`; local gates green | Open run 47035596893 in the Actions tab with a logged-in session, name the failing job/step, fix or re-run |
| Rendered reflow + performance unmeasured this run | Run `verify:reflow-browser` and the three-run LCP/TBT/CLS baseline on a host with Chromium |

## Files Changed

`prompts/preflight/uni/reports/ci-health.md`, `prompts/preflight/uni/reports/_triage.md`

## Durable measurement record

- Gate rows this run: REFLOW-BROWSER: BLOCKED (no Chromium), CHUNKS: PASS — 5,478 KiB precache inside
  the recorded budget.

- Prior CI pass (2026-12-02): REFLOW-BROWSER: PASS, 24/24 measurements, PERF: baseline recorded.
- This run (2026-12-03): the rendered half could not run at all, so the row above is quoted as prior
  evidence only; no fresh 24/24 measurements and no new perf baseline were produced.

SEVERITY: crit=0 high=1 med=0 low=1 info=2

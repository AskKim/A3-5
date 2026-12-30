# PreFlight Final Report

**Written:** 2026-12-30T02:13:21Z
**Scope:** branch `main` @ `0.1.0-alpha.4` · 31 manifest steps, latest entry per step.

## Wart Report

Unresolved findings each step left behind, by the severity that step assigned them. `—` is not a
zero: it means the step reported no counts, so its number is unknown.

| # | Step | Phase | Status | CRIT | HIGH | MED | LOW | INFO | Report |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | `seed-handshake` | A | completed | 0 | 0 | 0 | 0 | 0 | `reports/seed-handshake.md` |
| 2 | `a11y-setup` | A | completed | 0 | 0 | 1 | 0 | 1 | `reports/a11y-baseline.md` |
| 3 | `crawl-setup` | A | completed | 0 | 1 | 0 | 0 | 0 | `reports/crawl-audit.md` |
| 4 | `ci-setup` | A | completed | 0 | 0 | 0 | 0 | 0 | `reports/ci-setup.md` |
| 5 | `hardening-setup` | A | completed | 0 | 0 | 0 | 0 | 0 | `reports/hardening-setup.md` |
| 6 | `a11y-check` | A | completed | 0 | 0 | 1 | 0 | 1 | `reports/a11y-check.md` |
| 7 | `modularity-check` | A | completed | 0 | 0 | 0 | 0 | 0 | `reports/modularity-audit.md` |
| 8 | `spaghetti-audit` | A | completed | 0 | 1 | 1 | 0 | 0 | `reports/spaghetti-audit.md` |
| 9 | `memory-audit` | A | completed | 0 | 0 | 0 | 0 | 0 | `reports/memory-audit.md` |
| 10 | `agent-optimization-audit` | A | completed | 0 | 0 | 0 | 0 | 0 | `reports/agent-optimization-audit.md` |
| 11 | `reusability-check` | A | completed | 0 | 0 | 1 | 0 | 0 | `reports/reusability-audit.md` |
| 12 | `engine-hygiene` | A | completed | 0 | 0 | 1 | 0 | 0 | `reports/engine-hygiene.md` |
| 13 | `hardening-check` | A | completed | 0 | 0 | 0 | 0 | 0 | `reports/hardening-audit.md` |
| 14 | `regression-check` | A | completed | 0 | 0 | 0 | 0 | 0 | `reports/regression-audit.md` |
| 15 | `platform-check` | B | completed | 0 | 2 | 0 | 0 | 0 | `reports/platform-audit.md` |
| 16 | `data-lifecycle` | B | completed | 0 | 0 | 0 | 0 | 0 | `reports/data-lifecycle.md` |
| 17 | `release-check-p1` | A | not-run | — | — | — | — | — | `reports/release-check-p1.md` |
| 18 | `attribution-audit` | A | completed | 0 | 1 | 0 | 0 | 0 | `reports/attribution-audit.md` |
| 19 | `ver-update` | A | not-run | — | — | — | — | — | `reports/ver-update.md` |
| 20 | `ai-baseline` | B | completed | 0 | 0 | 0 | 0 | 1 | `reports/ai-baseline.md` |
| 21 | `scripts-lint-setup` | B | completed | 0 | 0 | 0 | 0 | 0 | `reports/scripts-lint.md` |
| 22 | `backup-setup` | B | completed | 0 | 0 | 0 | 0 | 1 | `reports/backup-setup.md` |
| 23 | `security-setup` | B | completed | 0 | 0 | 0 | 0 | 0 | `reports/security-baseline.md` |
| 24 | `crawl-guide` | B | completed | 0 | 1 | 0 | 0 | 0 | `reports/crawl-audit.md` |
| 25 | `backup-check` | B | completed | 0 | 0 | 0 | 0 | 0 | `reports/backup-check.md` |
| 26 | `security-check` | B | completed | 0 | 0 | 0 | 0 | 0 | `reports/security-check.md` |
| 27 | `ci-guide` | B | completed | 0 | 0 | 1 | 0 | 1 | `reports/ci-health.md` |
| 28 | `release-check-p2` | B | not-run | — | — | — | — | — | `reports/release-check-p2.md` |
| 29 | `click-through` | B | completed | 0 | 1 | 0 | 0 | 0 | `reports/click-through.md` |
| 30 | `release-recovery` | B | not-run | — | — | — | — | — | `reports/release-recovery.md` |
| 31 | `release-plan` | B | not-run | — | — | — | — | — | `reports/release-plan.md` |
| | **Total** | | | **0** | **7** | **6** | **0** | **5** | |

**Totals:** CRIT 0 · HIGH 7 · MED 6 · LOW 0 · INFO 5

- **BLOCKERS: 0 critical, 7 high** — do not tag until each is resolved or consciously accepted.
- **Unreported: 0** step(s) carried no counts — unknown, not zero.
- **Report missing: 0** step(s) logged counts but left no report on disk — unknown, not zero.
- **Not run: 5** step(s) have no entry for this branch and version (0 sweep, 5 release track).
- **Failed: 0** step(s).

### Steps With Critical Or High Findings

- `crawl-setup` — CRIT 0, HIGH 1, MED 0, LOW 0, INFO 0 — dig in: `reports/crawl-audit.md`
- `spaghetti-audit` — CRIT 0, HIGH 1, MED 1, LOW 0, INFO 0 — dig in: `reports/spaghetti-audit.md`
- `platform-check` — CRIT 0, HIGH 2, MED 0, LOW 0, INFO 0 — dig in: `reports/platform-audit.md`
- `attribution-audit` — CRIT 0, HIGH 1, MED 0, LOW 0, INFO 0 — dig in: `reports/attribution-audit.md`
- `crawl-guide` — CRIT 0, HIGH 1, MED 0, LOW 0, INFO 0 — dig in: `reports/crawl-audit.md`
- `click-through` — CRIT 0, HIGH 1, MED 0, LOW 0, INFO 0 — dig in: `reports/click-through.md`

### Steps That Reported No Counts

None.

### Steps Whose Declared Report Is Missing

None.

### Not Run, Failed Or Blocked

- `release-check-p1` — release track, not run (expected outside a release)
- `ver-update` — release track, not run (expected outside a release)
- `release-check-p2` — release track, not run (expected outside a release)
- `release-recovery` — release track, not run (expected outside a release)
- `release-plan` — release track, not run (expected outside a release)

## How To Dig In

- Each count is the step's own classification of what it left unresolved, written by
  `preflight-log.mjs --severity` into that step's latest `history[]` entry.
- `node prompts/preflight/uni/scripts/preflight-final-report.mjs --step <id>` prints one step's
  record and the report its counts came from.
- Regenerate this file with `npm run preflight:report -- --write`; gate it with `--gate`.

## Machine Summary

```
WART_TOTAL crit=0 high=7 med=6 low=0 info=5
WARTS_BLOCKERS=6
WARTS_UNREPORTED=0
WARTS_REPORT_MISSING=0
WARTS_NOT_RUN=5
WARTS_RELEASE_NOT_RUN=5
WARTS_FAILED=0
```

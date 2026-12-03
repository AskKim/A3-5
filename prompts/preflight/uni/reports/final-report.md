# PreFlight Final Report

**Written:** 2026-12-03T02:59:30Z
**Scope:** branch `freebuff/02e04065791bceafa64f341c` @ `0.1.0-alpha.3` · 30 manifest steps, latest entry per step.

## Wart Report

Unresolved findings each step left behind, by the severity that step assigned them. `—` is not a
zero: it means the step reported no counts, so its number is unknown.

| # | Step | Phase | Status | CRIT | HIGH | MED | LOW | INFO | Report |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | `seed-handshake` | A | not-run | — | — | — | — | — | `reports/seed-handshake.md` |
| 2 | `a11y-setup` | A | not-run | — | — | — | — | — | `reports/a11y-baseline.md` |
| 3 | `crawl-setup` | A | not-run | — | — | — | — | — | `reports/crawl-audit.md` |
| 4 | `ci-setup` | A | not-run | — | — | — | — | — | `reports/ci-setup.md` |
| 5 | `hardening-setup` | A | not-run | — | — | — | — | — | `reports/hardening-setup.md` |
| 6 | `a11y-check` | A | completed | 0 | 0 | 0 | 1 | 0 | `reports/a11y-check.md` |
| 7 | `modularity-check` | A | completed | 0 | 0 | 0 | 0 | 0 | `reports/modularity-audit.md` |
| 8 | `spaghetti-audit` | A | completed | 0 | 4 | 2 | 1 | 0 | `reports/spaghetti-audit.md` |
| 9 | `memory-audit` | A | completed | 0 | 0 | 0 | 0 | 0 | `reports/memory-audit.md` |
| 10 | `agent-optimization-audit` | A | completed | 0 | 1 | 5 | 0 | 0 | `reports/agent-optimization-audit.md` |
| 11 | `reusability-check` | A | completed | 0 | 0 | 2 | 1 | 0 | `reports/reusability-audit.md` |
| 12 | `core-hygiene` | A | completed | 0 | 0 | 0 | 1 | 2 | `reports/core-hygiene.md` |
| 13 | `hardening-check` | A | completed | 0 | 0 | 0 | 1 | 2 | `reports/hardening-audit.md` |
| 14 | `regression-check` | A | completed | 0 | 0 | 0 | 1 | 0 | `reports/regression-audit.md` |
| 15 | `platform-check` | B | completed | 0 | 1 | 1 | 0 | 0 | `reports/platform-audit.md` |
| 16 | `data-lifecycle` | B | completed | 0 | 0 | 3 | 0 | 0 | `reports/data-lifecycle.md` |
| 17 | `release-check-p1` | A | not-run | — | — | — | — | — | `reports/release-check-p1.md` |
| 18 | `attribution-audit` | A | completed | 0 | 0 | 0 | 0 | 0 | `reports/attribution-audit.md` |
| 19 | `ver-update` | A | not-run | — | — | — | — | — | `reports/ver-update.md` |
| 20 | `ai-baseline` | B | not-run | — | — | — | — | — | `reports/ai-baseline.md` |
| 21 | `scripts-lint-setup` | B | not-run | — | — | — | — | — | `reports/scripts-lint.md` |
| 22 | `backup-setup` | B | not-run | — | — | — | — | — | `reports/backup-setup.md` |
| 23 | `security-setup` | B | not-run | — | — | — | — | — | `reports/security-baseline.md` |
| 24 | `crawl-guide` | B | completed | 0 | 1 | 1 | 0 | 0 | `reports/crawl-audit.md` |
| 25 | `backup-check` | B | completed | 0 | 0 | 3 | 0 | 0 | `reports/backup-check.md` |
| 26 | `security-check` | B | completed | 0 | 0 | 0 | 0 | 0 | `reports/security-check.md` |
| 27 | `ci-guide` | B | completed | 0 | 2 | 0 | 2 | 3 | `reports/ci-health.md` |
| 28 | `release-check-p2` | B | not-run | — | — | — | — | — | `reports/release-check-p2.md` |
| 29 | `release-recovery` | B | not-run | — | — | — | — | — | `reports/release-recovery.md` |
| 30 | `release-plan` | B | not-run | — | — | — | — | — | `reports/release-plan.md` |
| | **Total** | | | **0** | **9** | **17** | **8** | **7** | |

**Totals:** CRIT 0 · HIGH 9 · MED 17 · LOW 8 · INFO 7

- **BLOCKERS: 0 critical, 9 high** — do not tag until each is resolved or consciously accepted.
- **Unreported: 0** step(s) carried no counts — unknown, not zero.
- **Report missing: 0** step(s) logged counts but left no report on disk — unknown, not zero.
- **Not run: 14** step(s) have no entry for this branch and version.
- **Failed: 0** step(s).

### Steps With Critical Or High Findings

- `spaghetti-audit` — CRIT 0, HIGH 4, MED 2, LOW 1, INFO 0 — dig in: `reports/spaghetti-audit.md`
- `agent-optimization-audit` — CRIT 0, HIGH 1, MED 5, LOW 0, INFO 0 — dig in: `reports/agent-optimization-audit.md`
- `platform-check` — CRIT 0, HIGH 1, MED 1, LOW 0, INFO 0 — dig in: `reports/platform-audit.md`
- `crawl-guide` — CRIT 0, HIGH 1, MED 1, LOW 0, INFO 0 — dig in: `reports/crawl-audit.md`
- `ci-guide` — CRIT 0, HIGH 2, MED 0, LOW 2, INFO 3 — dig in: `reports/ci-health.md`

### Steps That Reported No Counts

None.

### Steps Whose Declared Report Is Missing

None.

### Not Run, Failed Or Blocked

- `seed-handshake` — not run for this branch and version
- `a11y-setup` — not run for this branch and version
- `crawl-setup` — not run for this branch and version
- `ci-setup` — not run for this branch and version
- `hardening-setup` — not run for this branch and version
- `release-check-p1` — not run for this branch and version
- `ver-update` — not run for this branch and version
- `ai-baseline` — not run for this branch and version
- `scripts-lint-setup` — not run for this branch and version
- `backup-setup` — not run for this branch and version
- `security-setup` — not run for this branch and version
- `release-check-p2` — not run for this branch and version
- `release-recovery` — not run for this branch and version
- `release-plan` — not run for this branch and version

## How To Dig In

- Each count is the step's own classification of what it left unresolved, written by
  `preflight-log.mjs --severity` into that step's latest `history[]` entry.
- `node prompts/preflight/uni/scripts/preflight-final-report.mjs --step <id>` prints one step's
  record and the report its counts came from.
- Regenerate this file with `npm run preflight:report -- --write`; gate it with `--gate`.

## Machine Summary

```
WART_TOTAL crit=0 high=9 med=17 low=8 info=7
WARTS_BLOCKERS=5
WARTS_UNREPORTED=0
WARTS_REPORT_MISSING=0
WARTS_NOT_RUN=14
WARTS_FAILED=0
```

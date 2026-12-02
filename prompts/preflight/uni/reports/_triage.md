# Triage log — one line per audit run, oldest first. Each line names the date of the run it reports
# and the report it wrote; a report that states a score carries it on the line. A line is a record of
# its run, not a claim about today's tree: read the report for the current numbers.
SPAGHETTI: FLAG (5 HIGH) — 2026-11-30 -> prompts/preflight/uni/reports/spaghetti-audit.md
MEMORY: FLAG (1 CRIT) — 2026-11-30 -> prompts/preflight/uni/reports/memory-audit.md
SPAGHETTI: FLAG (7 HIGH) — 2026-11-30 -> prompts/preflight/uni/reports/spaghetti-audit.md
MEMORY: FLAG (1 CRIT) — 2026-11-30 -> prompts/preflight/uni/reports/memory-audit.md
MEMORY: PASS — 2026-11-30 -> prompts/preflight/uni/reports/memory-audit.md
CRAWL: FLAG (1 HIGH open, score 74) — 2026-11-30 -> prompts/preflight/uni/reports/crawl-audit.md
SECURITY-BASELINE: FLAG (0 CRIT, 7 HIGH) — 2026-12-01 -> prompts/preflight/uni/reports/security-baseline.md
SECURITY: FLAG (0 CRIT, 7 HIGH) — 2026-12-01 -> prompts/preflight/uni/reports/security-check.md
SECURITY-BASELINE: FLAG (0 CRIT, 4 HIGH) — 2026-12-01 -> prompts/preflight/uni/reports/security-baseline.md
SECURITY: FLAG (0 CRIT, 4 HIGH) — 2026-12-01 -> prompts/preflight/uni/reports/security-check.md
SECURITY-BASELINE: FLAG (0 CRIT, 3 HIGH) — 2026-12-01 -> prompts/preflight/uni/reports/security-baseline.md
SECURITY: FLAG (0 CRIT, 3 HIGH) — 2026-12-01 -> prompts/preflight/uni/reports/security-check.md
CRAWL: PASS (12 URLs, score 92, owner item HUM-11) — 2026-12-01 -> prompts/preflight/uni/reports/crawl-audit.md
REGRESSION: FLAG (0 CRIT, 0 HIGH, score 90) — 2026-12-01 -> prompts/preflight/uni/reports/regression-audit.md
AGENT-OPT: SCORE 72/100 | FLAG (3 HIGH) — 2026-12-02 -> prompts/preflight/uni/reports/agent-optimization-audit.md
AGENT-OPT: SCORE 89/100 | PASS — 2026-12-02 -> prompts/preflight/uni/reports/agent-optimization-audit.md
A11Y: FLAG (regressed=0, known-open=6, score 62) — 2026-12-02 -> prompts/preflight/uni/reports/a11y-check.md
CI: SCORE 90/100 | FLAG (reflow-browser failed in this environment, remote BLOCKED) — 2026-12-02 -> prompts/preflight/uni/reports/ci-health.md
MEMORY: PASS — 2026-12-02 -> prompts/preflight/uni/reports/memory-audit.md
A11Y: SCORE 78/100 | FLAG (regressed=0, known-open=1, unverified=2) — 2026-12-02 -> prompts/preflight/uni/reports/a11y-check.md
CI: SCORE 90/100 | PASS (reflow-browser 24/24 measured, perf baseline recorded, remote BLOCKED) — 2026-12-02 -> prompts/preflight/uni/reports/ci-health.md
AGENT-OPT: SCORE 100/100 | PASS — 2026-12-02 -> prompts/preflight/uni/reports/agent-optimization-audit.md
SPAGHETTI: FLAG (19 HIGH) — 2026-12-02 -> prompts/preflight/uni/reports/spaghetti-audit.md
MEMORY: PASS — 2026-12-02 -> prompts/preflight/uni/reports/memory-audit.md
SPAGHETTI: FLAG (14 HIGH) — 2026-12-02 -> prompts/preflight/uni/reports/spaghetti-audit.md
ATTRIBUTION: FLAG (unresolved=1) — 2026-11-28 -> prompts/preflight/uni/reports/attribution-audit.md
SPAGHETTI: FLAG (12 HIGH) — 2026-12-02 -> prompts/preflight/uni/reports/spaghetti-audit.md
DATA: FLAG (crit=0, high=0, score 62) — 2026-12-02 -> prompts/preflight/uni/reports/data-lifecycle.md
CI: FLAG (score 84) — 2026-12-02 -> prompts/preflight/uni/reports/ci-health.md
PLATFORM: SCORE 50/100 | FLAG (4 static rows clean, 4 runtime rows unverified) — 2026-12-02 -> prompts/preflight/uni/reports/platform-audit.md
REGRESSION: SCORE 92 | PASS (0 CRIT, 0 HIGH, upgrade rehearsal unverified) — 2026-12-02 -> prompts/preflight/uni/reports/regression-audit.md
SECURITY: PASS (0 CRIT, 0 HIGH, 1 MED, 2 LOW) — 2026-12-02 -> prompts/preflight/uni/reports/security-check.md
SECURITY-BASELINE: FLAG (0 CRIT, 3 HIGH) — 2026-12-02 -> prompts/preflight/uni/reports/security-baseline.md

# Triage log — one line per audit run, oldest first. Each line names the date of the run it reports
# and the report it wrote; a report that states a score carries it on the line. A line is a record of
# its run, not a claim about today's tree: read the report for the current numbers.
SECURITY-BASELINE: FLAG (0 CRIT, 3 HIGH) — 2026-12-01 -> prompts/preflight/uni/reports/security-baseline.md
SPAGHETTI: FLAG (5 HIGH) — 2026-11-30 -> prompts/preflight/uni/reports/spaghetti-audit.md
MEMORY: FLAG (1 CRIT) — 2026-11-30 -> prompts/preflight/uni/reports/memory-audit.md
SPAGHETTI: FLAG (7 HIGH) — 2026-11-30 -> prompts/preflight/uni/reports/spaghetti-audit.md
MEMORY: FLAG (1 CRIT) — 2026-11-30 -> prompts/preflight/uni/reports/memory-audit.md
MEMORY: PASS — 2026-11-30 -> prompts/preflight/uni/reports/memory-audit.md
CRAWL: FLAG (1 HIGH open, score 74) — 2026-11-30 -> prompts/preflight/uni/reports/crawl-audit.md
SECURITY: FLAG (0 CRIT, 7 HIGH) — 2026-12-01 -> prompts/preflight/uni/reports/security-check.md
SECURITY: FLAG (0 CRIT, 4 HIGH) — 2026-12-01 -> prompts/preflight/uni/reports/security-check.md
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
ATTRIBUTION: FLAG (unresolved=1, score 100) — 2026-11-28 -> prompts/preflight/uni/reports/attribution-audit.md
SPAGHETTI: FLAG (12 HIGH) — 2026-12-02 -> prompts/preflight/uni/reports/spaghetti-audit.md
MEMORY: FLAG (crit=0 warn=1) — 2026-12-02 -> prompts/preflight/uni/reports/memory-audit.md
MEMORY: FLAG (crit=0 warn=1) — 2026-12-02 -> prompts/preflight/uni/reports/memory-audit.md
A11Y: FLAG (regressed=0, known-open=1, score 78) — 2026-12-03 -> prompts/preflight/uni/reports/a11y-check.md
CRAWL: FLAG (1 HIGH, 1 MED, score 92) — 2026-12-03 -> prompts/preflight/uni/reports/crawl-audit.md
CI: FLAG (2 HIGH) — 2026-12-03 -> prompts/preflight/uni/reports/ci-health.md
SPAGHETTI: FLAG (4 HIGH) — 2026-12-03 -> prompts/preflight/uni/reports/spaghetti-audit.md
MEMORY: PASS — 2026-12-03 -> prompts/preflight/uni/reports/memory-audit.md
AGENT-OPT: SCORE 91/100 | FLAG (1 HIGH) — 2026-12-03 -> prompts/preflight/uni/reports/agent-optimization-audit.md
REGRESSION: PASS (score 92) — 2026-12-03 -> prompts/preflight/uni/reports/regression-audit.md
ATTRIBUTION: PASS (score 100) — 2026-12-03 -> prompts/preflight/uni/reports/attribution-audit.md
PLATFORM: FLAG (1 HIGH, 1 MED, score 78) — 2026-12-03 -> prompts/preflight/uni/reports/platform-audit.md
DATA: FLAG (0 CRIT, 3 MED, score 74) — 2026-12-03 -> prompts/preflight/uni/reports/data-lifecycle.md
SECURITY: PASS — 2026-12-03 -> prompts/preflight/uni/reports/security-check.md
A11Y: FLAG (regressed=0, known-open=3, score 78) — 2026-12-03 -> prompts/preflight/uni/reports/a11y-baseline.md
CRAWL: FLAG (1 HIGH, 1 MED, score 92) — 2026-12-03 -> prompts/preflight/uni/reports/crawl-audit.md
SECURITY-BASELINE: FLAG (0 CRIT, 1 HIGH) — 2026-12-03 -> prompts/preflight/uni/reports/security-baseline.md
SPAGHETTI: FLAG (3 HIGH) — 2026-12-03 -> prompts/preflight/uni/reports/spaghetti-audit.md
MEMORY: PASS — 2026-12-03 -> prompts/preflight/uni/reports/memory-audit.md
AGENT-OPT: SCORE 88/100 | FLAG (1 HIGH) — 2026-12-03 -> prompts/preflight/uni/reports/agent-optimization-audit.md
A11Y: FLAG (regressed=0, known-open=1, score 78) — 2026-12-03 -> prompts/preflight/uni/reports/a11y-check.md
PLATFORM: FLAG (1 HIGH, 1 MED, score 70) — 2026-12-03 -> prompts/preflight/uni/reports/platform-audit.md
DATA: FLAG (0 CRIT, 3 MED, score 76) — 2026-12-03 -> prompts/preflight/uni/reports/data-lifecycle.md
SECURITY: FLAG (0 CRIT, 0 HIGH) — 2026-12-03 -> prompts/preflight/uni/reports/security-check.md
CRAWL: FLAG (1 HIGH, 0 MED, score 92) — 2026-12-03 -> prompts/preflight/uni/reports/crawl-audit.md
CI: FLAG (1 HIGH) — 2026-12-03 -> prompts/preflight/uni/reports/ci-health.md
ATTRIBUTION: FLAG (unresolved=1, score 100) — 2026-12-03 -> prompts/preflight/uni/reports/attribution-audit.md
REGRESSION: FLAG (0 CRIT, 0 HIGH, score 92) — 2026-12-03 -> prompts/preflight/uni/reports/regression-audit.md
SECURITY-BASELINE: FLAG (0 CRIT, 2 HIGH) — 2026-12-03 -> prompts/preflight/uni/reports/security-baseline.md
AGENT-OPT: SCORE 86/100 | FLAG (3 HIGH) — 2026-12-08 -> prompts/preflight/uni/reports/agent-optimization-audit.md
AGENT-OPT: SCORE 97/100 | FLAG (0 HIGH) — 2026-12-08 -> prompts/preflight/uni/reports/agent-optimization-audit.md
CLICK-THROUGH: FLAG (high=1, med=0, score 67) — 2026-12-12 -> prompts/preflight/uni/reports/click-through.md
SPAGHETTI: FLAG (3 HIGH) — 2026-12-13 -> prompts/preflight/uni/reports/spaghetti-audit.md
A11Y: FLAG (regressed=1, known-open=2, score 72) — 2026-12-23 -> prompts/preflight/uni/reports/a11y-check.md
DATA: PASS (crit=0, high=0, score 84) — 2026-12-24 -> prompts/preflight/uni/reports/data-lifecycle.md
AGENT-OPT: SCORE 93/100 | FLAG (0 HIGH) — 2026-12-24 -> prompts/preflight/uni/reports/agent-optimization-audit.md
engine-hygiene: FLAG (flagged=7 unresolved=8; crit=0 high=0 med=2 low=5 info=1) — 2026-12-23 -> prompts/preflight/uni/reports/engine-hygiene.md
SPAGHETTI: FLAG (3 HIGH) — 2026-12-24 -> prompts/preflight/uni/reports/spaghetti-audit.md
MEMORY: FLAG (crit=0 warn=1) — 2026-12-24 -> prompts/preflight/uni/reports/memory-audit.md

hardening: PASS (fixed=12 unresolved=0; score 100) — 2026-12-24 -> prompts/preflight/uni/reports/hardening-audit.md
REGRESSION: FLAG (crit=0, high=1, score 88) — 2026-12-24 -> prompts/preflight/uni/reports/regression-audit.md
ATTRIBUTION: PASS (score 100/100, flagged=0 unresolved=0) — 2026-12-24 -> prompts/preflight/uni/reports/attribution-audit.md

CI: SCORE 100/100 | PASS (fixed=8 unresolved=0) — 2026-12-24 -> prompts/preflight/uni/reports/ci-health.md
A11Y: PASS (regressed=0, known-open=0, score 100) — 2026-12-24 -> prompts/preflight/uni/reports/a11y-check.md

CRAWL: FLAG (1 HIGH open, 0 MED, score 92) — 2026-12-24 -> prompts/preflight/uni/reports/crawl-audit.md
CLICK-THROUGH: PASS (high=0, med=0, score 100) — 2026-12-24 -> prompts/preflight/uni/reports/click-through.md

SPAGHETTI: FLAG (3 HIGH) — 2026-12-24 -> prompts/preflight/uni/reports/spaghetti-audit.md
PLATFORM: FLAG (high=2, med=0, score 80) — 2026-12-24 -> prompts/preflight/uni/reports/platform-audit.md
SECURITY: PASS (0 CRIT, 0 HIGH) — 2026-12-24 -> prompts/preflight/uni/reports/security-check.md
engine-hygiene: FLAG (flagged=3 unresolved=3; crit=0 high=0 med=0 low=3 info=0) — 2026-12-24 -> prompts/preflight/uni/reports/engine-hygiene.md
SPAGHETTI: FLAG (3 HIGH) — 2026-12-24 -> prompts/preflight/uni/reports/spaghetti-audit.md
MEMORY: FLAG (crit=0 warn=1) — 2026-12-24 -> prompts/preflight/uni/reports/memory-audit.md
AGENT-OPT: SCORE 95/100 | FLAG (0 HIGH) — 2026-12-24 -> prompts/preflight/uni/reports/agent-optimization-audit.md
REGRESSION: PASS (crit=0, high=0, score 100) — 2026-12-24 -> prompts/preflight/uni/reports/regression-audit.md
ATTRIBUTION: PASS (score 100/100, flagged=0 unresolved=0) — 2026-12-24 -> prompts/preflight/uni/reports/attribution-audit.md
CI: SCORE 100/100 | PASS (fixed=8 unresolved=0) — 2026-12-24 -> prompts/preflight/uni/reports/ci-health.md
CRAWL: FLAG (1 HIGH open, 0 MED, score 92) — 2026-12-24 -> prompts/preflight/uni/reports/crawl-audit.md
CLICK-THROUGH: PASS (high=0, med=0, score 100) — 2026-12-24 -> prompts/preflight/uni/reports/click-through.md
PLATFORM: FLAG (high=2, med=0, score 80) — 2026-12-24 -> prompts/preflight/uni/reports/platform-audit.md
SECURITY: PASS (0 CRIT, 0 HIGH) — 2026-12-24 -> prompts/preflight/uni/reports/security-check.md
DATA: PASS (crit=0, high=0, score 100) — 2026-12-24 -> prompts/preflight/uni/reports/data-lifecycle.md
engine-hygiene: PASS (flagged=0 unresolved=0; crit=0 high=0 med=0 low=0 info=0) — 2026-12-24 -> prompts/preflight/uni/reports/engine-hygiene.md
SECURITY: PASS (0 CRIT, 0 HIGH) — 2026-12-25 -> prompts/preflight/uni/reports/security-check.md
A11Y: FLAG (regressed=0, known-open=0, unverified=1, score 100) — 2026-12-25 -> prompts/preflight/uni/reports/a11y-check.md
SPAGHETTI: FLAG (3 HIGH) — 2026-12-25 -> prompts/preflight/uni/reports/spaghetti-audit.md
MEMORY: PASS — 2026-12-25 -> prompts/preflight/uni/reports/memory-audit.md
AGENT-OPT: SCORE 97/100 | FLAG (0 HIGH) — 2026-12-25 -> prompts/preflight/uni/reports/agent-optimization-audit.md
engine-hygiene: PASS (flagged=0 unresolved=0; crit=0 high=0 med=0 low=0 info=0) — 2026-12-25 -> prompts/preflight/uni/reports/engine-hygiene.md
hardening: PASS (fixed=12 unresolved=0; score 100) — 2026-12-25 -> prompts/preflight/uni/reports/hardening-audit.md
REGRESSION: PASS (crit=0, high=0, score 100) — 2026-12-25 -> prompts/preflight/uni/reports/regression-audit.md
ATTRIBUTION: PASS (score 100/100, flagged=0 unresolved=0) — 2026-12-25 -> prompts/preflight/uni/reports/attribution-audit.md
PLATFORM: FLAG (high=2, med=0, score 80) — 2026-12-25 -> prompts/preflight/uni/reports/platform-audit.md
DATA: PASS (crit=0, high=0, score 100) — 2026-12-25 -> prompts/preflight/uni/reports/data-lifecycle.md
CRAWL: FLAG (1 HIGH open, 0 MED, score 92) — 2026-12-25 -> prompts/preflight/uni/reports/crawl-audit.md
SECURITY: PASS (0 CRIT, 0 HIGH) — 2026-12-25 -> prompts/preflight/uni/reports/security-check.md
CI: SCORE 100/100 | PASS (fixed=8 unresolved=0) — 2026-12-25 -> prompts/preflight/uni/reports/ci-health.md
CLICK-THROUGH: PASS (high=0, med=0, score 100) — 2026-12-25 -> prompts/preflight/uni/reports/click-through.md

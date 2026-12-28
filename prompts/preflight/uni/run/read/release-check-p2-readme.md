# Release Check — Half 2 (On This Machine)

This readme is **dual-audience**: **Part 1** explains the step in plain English for whoever is running the preflight; **Part 2** is the technical record for an AI agent or developer.

---

## Part 1: Plain-English Guide

**In plain terms:** The machine half of the release sanity pass: proves the sweep is fresh, the full gate and build pass, and the tag mechanics are right before anything is published.

- **You need this step when:** once per release, on the exact commit you intend to release.
- **How often:** every release.
- **Which assistant runs it:** Anti-Gravity or Freebuff (Phase B; it needs the machine).
- **How you know it worked:** `OK [release-check-p2] files=0` with a one-line verdict per bullet.

---

## Part 2: Technical Reference

- **Prompt:** `prompts/preflight/uni/run/release-check-p2.md`
- **Step ID:** release-check-p2 - **Type:** REUSABLE - **Phase:** B (antigravity / freebuff)
- **Run it when:** once per release, after the sweep is complete, on the exact commit you intend to release.
- **Reads:** `docs/preflight-state.json`, gate and build output, `reports/ver-update.md`, `reports/release-recovery.md`, `reports/ci-health.md`, `reports/crawl-audit.md`, `dist/`.
- **Writes:** `prompts/preflight/uni/reports/release-check-p2.md` only; no source file is edited, and `release-check-p1.md` belongs to the first half.
- **Pass signal:** `OK [release-check-p2] files=0 severity=crit<n>/high<n>/med<n>/low<n>/info<n> report=prompts/preflight/uni/reports/release-check-p2.md` with a one-line verdict per bullet.
- **Fail signal:** `STEP_BLOCKED [release-check-p2]: ...`.
- **Notes:** Never report a gate you did not run, and never record a skipped gate as passing. Quote gates owned by other steps from their reports instead of running them again.

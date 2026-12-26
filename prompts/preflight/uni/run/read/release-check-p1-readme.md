# Release Check — Half 1 (No Local Setup)

This readme is **dual-audience**: **Part 1** explains the step in plain English for whoever is running the preflight; **Part 2** is the technical record for an AI agent or developer.

---

## Part 1: Plain-English Guide

**In plain terms:** The shell-free half of the release sanity pass: proves the version numbers, notices, docs and state all agree with each other before anything is published.

- **You need this step when:** once per release, on the exact commit you intend to release.
- **How often:** every release.
- **Which assistant runs it:** AI Studio or Freebuff (Phase A; it needs no shell).
- **How you know it worked:** `OK [release-check-p1] files=0` with a one-line verdict per bullet.

---

## Part 2: Technical Reference

- **Prompt:** `prompts/preflight/uni/run/release-check-p1.md`
- **Step ID:** release-check-p1 - **Type:** REUSABLE - **Phase:** A (ai-studio / freebuff)
- **Run it when:** once per release, after the sweep is complete, on the exact commit you intend to release.
- **Reads:** the release version files, `public/version.json` release notes, `docs/preflight-state.json`, `git diff --stat` (when git exists), `reports/ver-update.md`, `reports/scripts-lint.md`.
- **Writes:** `prompts/preflight/uni/reports/release-check-p1.md` only; no source file is edited, and `release-check-p2.md` belongs to the second half.
- **Pass signal:** `OK [release-check-p1] files=0 severity=crit<n>/high<n>/med<n>/low<n>/info<n> report=prompts/preflight/uni/reports/release-check-p1.md` with a one-line verdict per bullet.
- **Fail signal:** `STEP_BLOCKED [release-check-p1]: ...`.
- **Notes:** Anything that needs a build belongs to `release-check-p2`. Never report a gate you did not run, and never record a skipped gate as passing.

# Scripts And Lint Setup

This readme is **dual-audience**: **Part 1** explains the step in plain English for whoever is running the preflight; **Part 2** is the technical record for an AI agent or developer.

---

## Part 1: Plain-English Guide

**In plain terms:** Confirms the preflight helper scripts themselves run correctly on this machine, before you rely on them.

- **You need this step when:** the first local-CLI run on a repository or branch.
- **How often:** once, then it ticks itself off and never runs again.
- **Which assistant runs it:** Anti-Gravity or Freebuff (Phase B).
- **How you know it worked:** `OK [scripts-lint-setup] files=<count>`.

---

## Part 2: Technical Reference

- **Prompt:** `prompts/preflight/uni/run/scripts-lint-setup.md`
- **Step ID:** scripts-lint-setup - **Type:** FIRST_TIME - **Phase:** B (antigravity)
- **Run it when:** the first local-CLI run on a repository or branch.
- **Reads:** `prompts/preflight/uni/scripts/`, `prompts/preflight/uni/preflight.manifest.json`, `prompts/preflight/uni/run/`, `prompts/preflight/uni/preflight.config.json`.
- **Writes:** no repository file; `reports/scripts-lint.md` on every run.
- **Pass signal:** `OK [scripts-lint-setup] files=<count> report=reports/scripts-lint.md`.
- **Fail signal:** `STEP_BLOCKED [scripts-lint-setup]: ...`.
- **Notes:** The linter skips its mate-link check when `run/read/` is absent and its prefix check when `templates/pf-launcher-uni-clean.md` is absent - both still print `PREFLIGHT_LINT_OK`. Treat a silent skip as a failure and say which input was missing.

# Accessibility Check

This readme is **dual-audience**: **Part 1** explains the step in plain English for whoever is running the preflight; **Part 2** is the technical record for an AI agent or developer.

---

## Part 1: Plain-English Guide

**In plain terms:** Re-runs the accessibility audit before a release and fixes only what genuinely regressed, so the app stays usable by keyboard and screen reader.

- **You need this step when:** every release, scoped to the changed UI files.
- **How often:** every release.
- **Which assistant runs it:** AI Studio (Phase A).
- **How you know it worked:** `OK [a11y-check] files=<count>`.

---

## Part 2: Technical Reference

- **Prompt:** `prompts/preflight/uni/run/a11y-check.md`
- **Step ID:** a11y-check - **Type:** REUSABLE - **Phase:** A (ai-studio)
- **Run it when:** every release, scoped to the changed UI files.
- **Reads:** a route sweep of every route in `ROUTES` (title, `<h1>`, names, target sizes, live regions, table scopes), then `git diff` hunks for components, CSS, and HTML.
- **Writes:** `prompts/preflight/uni/reports/a11y-check.md` (overwrite on every run, including a blocked one, with `## Verdict`, `## Inventory`, `## Unresolved`, `## Files Changed` and a `SEVERITY:` line) and one line in `prompts/preflight/uni/reports/_triage.md`; source is untouched unless the step is given an explicit fix scope, because a regression is reported, not silently patched. Compares against `prompts/preflight/uni/reports/a11y-baseline.md`.
- **Pass signal:** `OK [a11y-check] files=<count>`.
- **Fail signal:** `STEP_BLOCKED [a11y-check]: ...`.
- **Notes:** Contrast must be measured from computed styles in both themes, not read off the CSS. In a sandbox without a live URL, inspect source, mark contrast/viewport/zoom rows `UNVERIFIED`, and defer them to Phase B (`release-check-p2`, `release-plan`).

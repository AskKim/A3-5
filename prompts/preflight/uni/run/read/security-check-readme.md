# Security Check

This readme is **dual-audience**: **Part 1** explains the step in plain English for whoever is running the preflight; **Part 2** is the technical record for an AI agent or developer.

---

## Part 1: Plain-English Guide

**In plain terms:** The recurring security check. After each piece of work it looks at what changed for the usual holes — a password in a file, a workflow that just gained write access, a download from a new website, an import that no longer checks its input, a package with a known vulnerability. Before a release it checks the same surface everywhere, not just in the diff, on the exact commit that will be tagged.

- **You need this step when:** every sweep (scoped to the change), and again before tagging a release (full depth).
- **How often:** every sweep, and always before a tag.
- **Which assistant runs it:** Anti-Gravity or Freebuff (Phase B) — it needs Git and a shell.
- **How you know it worked:** `OK [security-check] files=<count>` with the depth used and severity counts, or `STEP_BLOCKED [security-check]: <reason>`.

---

## Part 2: Technical Reference

- **Prompt:** `prompts/preflight/uni/run/security-check.md`
- **Step ID:** security-check - **Type:** REUSABLE - **Phase:** B (antigravity | freebuff)
- **Run it when:** on any sweep, diff-scoped; and on the release commit at `--depth release`, before the tag exists.
- **Reads:** the diff against the merge base, `package.json`/`package-lock.json`, `.github/workflows/`, `index.html`, `public/` and `src/sw.ts`, importers/exporters and storage adapters, the native wrapper manifests, `dist/` at release depth.
- **Writes:** `prompts/preflight/uni/reports/security-check.md` and one line in `prompts/preflight/uni/reports/_triage.md`. It never refactors; the only source write it may make is deleting a confirmed live secret.
- **Pass signal:** `OK [security-check] files=<count>`.
- **Fail signal:** `STEP_BLOCKED [security-check]: ...`.
- **Notes:** Two depths, one prompt — `diff` for the intermittent run, `release` for the pre-tag run. A check that could not run is `BLOCKED`, never a pass, and this step never adds a scanner or a dependency. PII rules live in `engine-hygiene.md` Track B, licence attribution in `audit.md`, the Android dependency blocklist in `security-audit.yml`/`verify:android`, and precached hidden modules in `ci-guide`'s `verify:hidden-omission`; this prompt cites them rather than restating them or re-running their gates. `index.html` is boot-entry locked, so a CSP change is an owner decision.

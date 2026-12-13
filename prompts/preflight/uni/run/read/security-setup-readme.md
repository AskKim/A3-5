# Security Configuration Baseline

This readme is **dual-audience**: **Part 1** explains the step in plain English for whoever is running the preflight; **Part 2** is the technical record for an AI agent or developer.

---

## Part 1: Plain-English Guide

**In plain terms:** The one-time security setup pass. It proves no password, key or signing certificate is sitting in the repository (including its history), audits every workflow and native shell once, and lists the protections only a repository owner can switch on — branch protection, secret scanning, who may publish. It also makes sure there is a written threat model and an address where a researcher can report a vulnerability.

- **You need this step when:** once, on a repository (or after a fork or transfer changes who owns it).
- **How often:** once. It retires itself afterwards; the recurring checks live in `security-check.md`.
- **Which assistant runs it:** Anti-Gravity or Freebuff (Phase B) — it needs Git history and a shell.
- **How you know it worked:** `OK [security-setup] files=<count>` with severity counts and the settings only a human can change, or `STEP_BLOCKED [security-setup]: <reason>`.

---

## Part 2: Technical Reference

- **Prompt:** `prompts/preflight/uni/run/security-setup.md`
- **Step ID:** security-setup - **Type:** FIRST_TIME - **Phase:** B (antigravity | freebuff)
- **Run it when:** once per repository, and again only after a fork/transfer or an ownership change.
- **Reads:** tracked-file inventory, `.gitignore`, full `git` history, `.github/workflows/*.yml`, `index.html`, `src/`, the native wrapper manifests and Gradle files, `package.json` and the lockfile.
- **Writes:** `prompts/preflight/uni/reports/security-baseline.md`, one line in `prompts/preflight/uni/reports/_triage.md`, and `SECURITY.md` only when none exists. Everything else is reported, not rewritten.
- **Pass signal:** `OK [security-setup] files=<count>`.
- **Fail signal:** `STEP_BLOCKED [security-setup]: ...`.
- **Notes:** Never print a secret; report its path, line and kind, and treat a committed credential as live until the owner confirms rotation. Repository settings that a commit cannot create (branch protection, secret scanning, push protection, Actions policy, environment reviewers) are reported with their exact settings path. `index.html` is boot-entry locked, so a missing or weakened CSP is a finding for the owner, not a patch. PII and local-path rules belong to `engine-hygiene.md` Track B and are not restated here.

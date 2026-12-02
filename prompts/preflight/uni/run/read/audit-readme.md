# Attribution Audit

This readme is **dual-audience**: **Part 1** explains the step in plain English for whoever is running the preflight; **Part 2** is the technical record for an AI agent or developer.

---

## Part 1: Plain-English Guide

**In plain terms:** Audits third-party licences and attribution, then writes the notices file, so the project stays legally clean as dependencies change.

- **You need this step when:** every release, after dependencies are installed and before signing off.
- **How often:** every release.
- **Which assistant runs it:** AI Studio or Freebuff (a sweep step, so it runs every preflight, not only before a release).
- **How you know it worked:** `OK [attribution-audit] files=<count> flagged=0 unresolved=0` when nothing needed a decision, or `FLAG [attribution-audit] … report=…` when something did — the report's `## Unresolved` names it and the owner action.

---

## Part 2: Technical Reference

- **Prompt:** `prompts/preflight/uni/run/audit.md`
- **Step ID:** attribution-audit - **Type:** REUSABLE (once per release via the duplicate guard) - **Phase:** A (ai-studio)
- **Run it when:** every release, after dependencies are installed and before signing off.
- **Reads:** `package-lock.json`, `THIRD_PARTY_NOTICES.md`, `LICENSE`, `README.md`, `package.json`.
- **Writes:** `THIRD_PARTY_NOTICES.md`, `public/THIRD_PARTY_NOTICES.txt` (when present), the source-disclosure link, `reports/attribution-audit.md` (every run, including a blocked one) and one line in `reports/_triage.md`.
- **Pass signal:** `OK [attribution-audit] files=<count> flagged=0 unresolved=0 report=reports/attribution-audit.md` — notices match the lockfile and nothing is outstanding.
- **Flag signal:** `FLAG [attribution-audit] files=<count> flagged=<n> unresolved=<n> report=reports/attribution-audit.md` — the tree is repaired, but a person must decide; the report and the triage line name each item. A `FLAG` is not a pass.
- **Fail signal:** `STEP_BLOCKED [attribution-audit]: ...` — unreadable lockfile, notices that cannot be made to match, missing licence text, a CDN or unknown-origin vendor, or a report that cannot be written. The report survives the revert and records the blocker.
- **Human-only:** legal sign-off on any non-standard license.
- **Notes:** AGPL-3.0 requires offering source to network users, so a missing public-source link blocks the release. Never guess that a license is compatible, and never emit `OK` while `## Unresolved` holds an entry.

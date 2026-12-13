# Hardening Check

This readme is **dual-audience**: **Part 1** explains the step in plain English for whoever is running the preflight; **Part 2** is the technical record for an AI agent or developer.

---

## Part 1: Plain-English Guide

**In plain terms:** checks the app against the list it wrote for itself — it still talks only to the websites it is allowed to, the brand fonts still come from inside the app, nobody added a place that turns typed text into a web page, and nobody switched off a safety check to make something pass. It changes nothing; it writes a short report.

- **You need this step when:** every sweep, right after `engine-hygiene`.
- **How often:** every sweep. It is `REUSABLE`, so it is never retired.
- **Which assistant runs it:** AI Studio or Freebuff (Phase A — static only).
- **What it will not do:** fix anything, run `npm audit`, or re-derive the advisory list that the security step owns.
- **How you know it worked:** `OK [hardening-check] crit=<n> high=<n> warn=<n> info=<n> severity=crit<n>/high<n>/med<n>/low<n>/info<n> report=prompts/preflight/uni/reports/hardening-audit.md`.

---

## Part 2: Technical Reference

- **Prompt:** `prompts/preflight/uni/run/hardening-check.md`
- **Step ID:** hardening-check - **Type:** REUSABLE - **Phase:** A (ai-studio | freebuff)
- **Run it when:** every sweep. Depends on `hardening-setup` having produced `docs/THREAT_MODEL.md`.
- **Reads:** `docs/THREAT_MODEL.md` (as data), `src/`, `public/`, `index.html`, `src/domain/importers/`, the ZIP readers, `scripts/layer-allowlist.json`, `scripts/chunk-cycle-allowlist.json`.
- **Writes:** `prompts/preflight/uni/reports/hardening-audit.md` and one line in `prompts/preflight/uni/reports/_triage.md`. Nothing else. The report is written every run, a blocked one included, with the required headings `## Verdict`, `## Inventory`, `## Unresolved` (an explicit `None.` when clear), `## Files Changed` and a closing `SEVERITY:` line matching the counts passed to `--severity`.
- **Pass signal:** `OK [hardening-check] crit=0 high=0 ... report=prompts/preflight/uni/reports/hardening-audit.md`.
- **Fail signal:** `STEP_BLOCKED [hardening-check]: ...` when the scan could not run — never when it merely found something.
- **Non-blocking, not silent:** a finding never halts the launcher, but a `[CRIT]` is named in the exit line so the triage ratchet can fail on an unowned one.
- **Deferred to Phase B:** external URLs in `dist/`, manifest/icon/service-worker integrity and the gzip budget are recorded as `deferred_gates` and run by `ci-guide`; never reported as a pass here.
- **Single-copy boundaries:** secrets, dependency advisories and licence classification belong to the security step; this step records the pointer. The preflight reports under `prompts/` ship into the app bundle, so a sink or parser inventory is deliberately kept in `docs/` and only referenced here.

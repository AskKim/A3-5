# Hardening Baseline (Setup)

This readme is **dual-audience**: **Part 1** explains the step in plain English for whoever is running the preflight; **Part 2** is the technical record for an AI agent or developer.

---

## Part 1: Plain-English Guide

**In plain terms:** writes down, once, what the app has to protect and every door into it — the websites it is allowed to contact, the places it turns text into web pages, and the file importers that read other people's files. Every later run is checked against this list instead of starting from scratch.

- **You need this step when:** once per repository, before `hardening-check` can mean anything.
- **How often:** once, then it ticks itself off and never runs again.
- **Which assistant runs it:** AI Studio or Freebuff (Phase A — file reads and one file write, no shell needed).
- **What it will not do:** change a single line of app code, add a CSP, or touch a gate.
- **How you know it worked:** `OK [hardening-setup] files=1 origins=<n> sinks=<n> parsers=<n>`.

---

## Part 2: Technical Reference

- **Prompt:** `prompts/preflight/uni/run/hardening-setup.md`
- **Step ID:** hardening-setup - **Type:** FIRST_TIME - **Phase:** A (ai-studio | freebuff)
- **Run it when:** once, and again only to refresh the baseline after an owner-approved change to the egress allowlist or the sink budget.
- **Reads:** `src/`, `public/`, `index.html`, `src/domain/importers/`, the ZIP readers, `src/sw.ts` (share-target body), `AGENTS.md`, `prompts/preflight/uni/run/guardrails.md`.
- **Writes:** `docs/THREAT_MODEL.md` only, plus the completion record `reports/hardening-setup.md` on every run.
- **Pass signal:** `OK [hardening-setup] files=1 origins=<n> sinks=<n> parsers=<n> report=reports/hardening-setup.md`.
- **Fail signal:** `STEP_BLOCKED [hardening-setup]: ...`.
- **Human-only:** adding a `Content-Security-Policy` (boot-locked file), and accepting a real third-party origin.
- **Hard limits:** every number comes from a command run or a file read in this run; a synthetic placeholder host is a fixture, never an allowlist entry; the advisory register is a pointer to the security step, never a second copy.
- **Durability:** `docs/THREAT_MODEL.md` is **not** a plan file, is not under `docs/plans/`, and the finished-plan deletion rule does not apply to it.

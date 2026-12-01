# Agent Optimization Audit

This readme is **dual-audience**: **Part 1** explains the step in plain English for whoever is running the preflight; **Part 2** is the technical record for an AI agent or developer.

---

## Part 1: Plain-English Guide

**In plain terms:** several different AI assistants work in this project, and each one reads a different instruction file. This step checks that those files still agree, that reading them is not ruinously expensive, and that no assistant is left without the rules it needs to avoid breaking the app.

- **You need this step when:** every sweep — the rule files change as often as the code, and they drift silently because no build step reads them.
- **How often:** every sweep. It never retires.
- **Which assistant runs it:** AI Studio or freebuff (Phase A). It needs no shell, no browser and no dev server.
- **What it writes:** `prompts/preflight/uni/reports/agent-optimization-audit.md` plus one line in `prompts/preflight/uni/reports/_triage.md`. It never edits a rule file.
- **How you know it worked:** `OK [agent-optimization-audit] high=<n> warn=<n> info=<n>` plus the report path.

---

## Part 2: Technical Reference

- **Prompt:** `prompts/preflight/uni/run/agent-optimization-audit.md`
- **Step ID:** agent-optimization-audit — **Type:** REUSABLE — **Phase:** A
- **Run it when:** every sweep, before work is signed off.
- **Reads:** `AGENTS.md`, `CLAUDE.md`, `GEMINI.md`, `.clinerules`, `.roorules`, `.windsurfrules`, `.aider.conf.yml`, `.cursor/rules/*.mdc`, `.github/copilot-instructions.md`, `.github/instructions/*.instructions.md`, `.github/structure.txt`, `README.md`, `docs/FULL_SWEEP_SKILL.md`, `prompts/master_system_prompt.md`, `prompts/preflight/uni/run/guardrails.md`, `package.json`, `tsconfig.json`, `.nvmrc`, `.npmrc`, `metadata.json`, `.env.example`, `public/robots.txt`, `public/sitemap.xml`, and the metadata block in `index.html`.
- **Writes:** `prompts/preflight/uni/reports/agent-optimization-audit.md` and one appended line in `prompts/preflight/uni/reports/_triage.md`.
- **Pass signal:** `OK [agent-optimization-audit] high=0 warn=<n> info=<n>`.
- **Fail signal:** `STEP_BLOCKED [agent-optimization-audit]: ...`.
- **Notes:** The rule is *reported, not fixed*. A contradiction between two loaded rule files is worse than a missing rule, because the agent obeys whichever file its platform happened to load. Size alone is never the finding: the finding is a file or rule that costs more context than the rule is worth, or a rule that sends an agent into a 700 KB generated ledger.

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
- **Reads:** `AGENTS.md`, `CLAUDE.md`, `GEMINI.md`, `.clinerules`, `.roorules`, `.windsurfrules`, `.aider.conf.yml`, `.cursor/rules/*.mdc`, `.github/copilot-instructions.md`, `.github/instructions/*.instructions.md`, `.github/structure.txt`, `README.md`, `docs/FULL_SWEEP_SKILL.md`, `prompts/master_system_prompt.md`, `prompts/README.md`, `docs/agent/AGENT_READING_MAP.md`, `docs/agent/PLAN_LIFECYCLE.md`, `docs/agent/LIVE_HOSTING_AND_TOPOLOGY.md`, `prompts/preflight/uni/run/guardrails.md`, `package.json`, `tsconfig.json`, `.nvmrc`, `.npmrc`, `metadata.json`, `.env.example`, `public/llms.txt`, `public/robots.txt`, `public/sitemap.xml`, `index.html`, and — as the instrument, not as a rule — `scripts/verify-agent-config.ts` and `scripts/agent-rules.ts`.
- **matrix rows (v4):** every rule carrier, not only the eight root files — each scoped `.mdc` / `.instructions.md`, the Aider `read:` set, and the gate's own coverage row. Columns add `C` (claim protocol) and `S` (block-boundary sync + landing) to the nine rule columns, because **concurrency** is the failure a multi-agent tree actually has: two platforms that each read only their own file can take the same plan.
- **v5 additions:** cost is transitive (rule 29 — at run 6 the three files the reading map orders before the first edit totalled 63,982 B against `AGENTS.md`'s 36,988 B alone; the map now states the re-measured 64,566 B), the route pages under `docs/agent/` are audited as claims (rule 30 — every byte figure re-measured, every carrier listed), and a `Last-Edited` header must match the last commit that touched the file (rule 31). The nine score dimensions keep their weights, so a v5 total is comparable with v4's 89/100.
- **May run (read-only):** `npm run rules:load` (writes its receipt under `/tmp` only) and `npm run verify:agent-config`. An enforcement finding that quotes the gate's exit status is evidence; the same finding read from source is an impression.
- **Writes:** `prompts/preflight/uni/reports/agent-optimization-audit.md` and one appended line in `prompts/preflight/uni/reports/_triage.md`.
- **Pass signal:** `OK [agent-optimization-audit] high=0 warn=<n> info=<n>`.
- **Fail signal:** `STEP_BLOCKED [agent-optimization-audit]: ...`.
- **Notes:** The rule is *reported, not fixed*. A contradiction between two loaded rule files is worse than a missing rule, because the agent obeys whichever file its platform happened to load. Size alone is never the finding: the finding is a file or rule that costs more context than the rule is worth, or a rule that sends an agent into a 700 KB generated ledger. Budgets are read from `scripts/verify-agent-config.ts`, never restated — v3 remembered 32 KB while the gate enforced 40,960 B and would have flagged `AGENTS.md` as a defect. Each finding carries `gate: <id|none>`: `none` means the instrument has a hole, and the fix belongs in the gate's invariant list as much as in the file.

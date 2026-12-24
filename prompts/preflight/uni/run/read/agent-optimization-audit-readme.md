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
- **Reads:** `AGENTS.md`, `CLAUDE.md`, `GEMINI.md`, `FREEBUFF.md`, `.clinerules`, `.roorules`, `.roo/rules/project.md`, `.windsurfrules`, `.aider.conf.yml`, `.cursor/rules/*.mdc`, `.github/copilot-instructions.md`, `.github/instructions/*.instructions.md`, `docs/agent/rules/ENGINE_DIGEST.md`, `docs/agent/platforms/*.md`, `docs/agent/rules/PLATFORM_RULES_FINDINGS.md`, `docs/agent/rules/AGENT_READING_MAP.md`, `docs/agent/rules/PLAN_LIFECYCLE.md`, `docs/agent/rules/LIVE_HOSTING_AND_TOPOLOGY.md`, `docs/agent/README.md`, `docs/user-terms/USER_TERMS.md`, `docs/user-terms/HOUSEKEEPING.md`, `docs/user-terms/WORK_ORDER_PROTOCOL.md`, `docs/user-terms/LANDING.md`, `docs/user-terms/FULL_SWEEP_RUNBOOK.md`, `docs/FULL_SWEEP_SKILL.md`, `prompts/master_system_prompt.md`, `prompts/README.md`, `prompts/preflight/uni/run/guardrails.md`, `.github/structure.txt`, `README.md`, `docs/decisions/INDEX.md`, `docs/decisions/decisions.json` (measured, not opened whole), `package.json`, `tsconfig.json`, `.nvmrc`, `.npmrc`, `metadata.json`, `.env.example`, `public/llms.txt`, `public/robots.txt`, `public/sitemap.xml`, `index.html`, and — as the instrument, not as a rule — `scripts/verify-agent-config.ts`, `scripts/regen-agent-config.ts` and `scripts/agent-rules.ts`.
- **matrix rows (v6):** every rule primer, not only the ten root primers — each scoped `.mdc` / `.instructions.md`, the Aider `read:` set, the digest and the gate's own coverage row (17 rows). The gate counts **11 generated files**: nine primers plus the re-measured reading map and survey page. Columns add `C` (claim protocol) and `S` (block-boundary sync + landing) to the nine rule columns, because **concurrency** is the failure a multi-agent tree actually has: two platforms that each read only their own file can take the same plan.
- **v5 additions:** cost is transitive (rule 29 — at run 6 the three files the reading map orders before the first edit totalled 63,982 B against `AGENTS.md`'s 36,988 B alone; the map now states the re-measured 64,566 B), the route pages under `docs/agent/` are audited as claims (rule 30 — every byte figure re-measured, every primer listed), and a `Last-Edited` header must match the last commit that touched the file (rule 31). The nine score dimensions keep their weights, so a v5 total is comparable with v4's 89/100.
- **v6 additions:** the tree stopped hand-maintaining its primers on 2026-12-04 — nine are rendered from `ENGINE_DIGEST.md` plus a page per platform, and the gate counts 11 generated files with the reading map and survey page — so the audit gains generated-primer parity (rule 33: a hand-edit is reverted by the next render, and a rule that lives only in `AGENTS.md` never reaches the platforms the digest feeds) and measured loading parity (rule 32: the 24,000-byte decimal cap per file, the whole-line cut that erases an over-long single line, the aggregate demotion between 54,925 B and 69,599 B, no `@` expansion, a per-turn rebuild on Antigravity and a once-per-session read on AI Studio). The gate budgets `24_000`, not 40,960 B, and the retired improvement registry is no longer a citation target.
- **v7 additions:** none to the rule set — v7 is the terminology pass that renamed the generated platform rule files from carriers to **primers** (symbol `AGENT_PRIMERS`) in the prompt, this readme, the manifest and the tree's docs. Rule numbering, thresholds and score weights are unchanged, so a v6 score carries straight over and only the noun in a finding changes.
- **Tree refresh (2026-12-24):** paths, lists and counts match the current tree — `USER_TERMS`, `WORK_ORDER_PROTOCOL`, `LANDING`, `FULL_SWEEP_RUNBOOK` and `HOUSEKEEPING` live under `docs/user-terms/`; the `rules:load` set is `prompts/master_system_prompt.md`, `docs/user-terms/USER_TERMS.md` and `docs/user-terms/HOUSEKEEPING.md`; the gate counts 11 generated files (nine primers + reading map + survey page); and `docs/decisions/decisions.json` (139,276 B) is measured, never opened whole.
- **May run (read-only):** `npm run rules:load` (writes its receipt under `/tmp` only), `npm run verify:agent-config`, `npm run regen:agent-config -- --check` (renders every generated file in memory, names each drifted file), and `npm run preflight:lint` after the report and triage line are written (rule 26). An enforcement finding that quotes the gate's exit status is evidence; the same finding read from source is an impression.
- **Writes:** `prompts/preflight/uni/reports/agent-optimization-audit.md` and one appended line in `prompts/preflight/uni/reports/_triage.md`.
- **Pass signal:** `OK [agent-optimization-audit] high=0 warn=<n> info=<n>`.
- **Fail signal:** `STEP_BLOCKED [agent-optimization-audit]: ...`.
- **Notes:** The rule is *reported, not fixed*. A contradiction between two loaded rule files is worse than a missing rule, because the agent obeys whichever file its platform happened to load. Size alone is never the finding: the finding is a file or rule that costs more context than the rule is worth, or a rule that sends an agent into a 700 KB generated ledger. Budgets are read from `scripts/verify-agent-config.ts`, never restated — v3 remembered 32 KB while the gate enforced 40,960 B and would have flagged `AGENTS.md` as a defect. Each finding carries `gate: <id|none>`: `none` means the instrument has a hole, and the fix belongs in the gate's invariant list as much as in the file.

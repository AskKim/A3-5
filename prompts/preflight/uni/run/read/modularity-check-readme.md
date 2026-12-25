# Modularity Check

This readme is **dual-audience**: **Part 1** explains the step in plain English for whoever is running the preflight; **Part 2** is the technical record for an AI agent or developer.

---

## Part 1: Plain-English Guide

**In plain terms:** Checks the code is still in clean layers with no tangled cross-imports, and fixes only what it can prove is broken.

- **You need this step when:** every release candidate, and after any refactor that moves modules across layers.
- **How often:** every release.
- **Which assistant runs it:** AI Studio (Phase A).
- **How you know it worked:** `OK [modularity-check] files=<count>` with the scorecard and `Estimated Modularity: <n>%`.

---

## Part 2: Technical Reference

- **Prompt:** `prompts/preflight/uni/run/modularity-check.md`
- **Step ID:** modularity-check - **Type:** REUSABLE - **Phase:** A (ai-studio)
- **Run it when:** every release candidate, and after any refactor that moves modules across layers.
- **Reads:** `package.json` scripts, `tsconfig*.json`, `vite.config.ts`, `scripts/layer-allowlist.json`, `EXTRACTION_INVENTORY.md`, `MODULES.md`.
- **Writes:** only source files needed to fix a confirmed violation; no speculative restructuring. Every run also writes `reports/modularity-audit.md` (`## Verdict`, `## Inventory`, `## Unresolved`, `## Files Changed`, `SEVERITY:` line), including a blocked one.
- **Pass signal:** `OK [modularity-check] files=<count>` with the scorecard and `Estimated Modularity: <n>%`.
- **Fail signal:** `STEP_BLOCKED [modularity-check]: ...`.
- **Notes:** This step is the single owner of `verify:layers`, `verify:engine`, `verify:extraction` and `npm run lint`; it quotes all other gates from their owner step (`agent-optimization-audit`, `engine-hygiene`, `release-check-p2`, `ci-guide`) instead of re-running them. It is project-agnostic: it discovers the target repository's layers and audit scripts instead of assuming this one's names. Report any audit that silently skipped its checks (a gate guarded by an `existsSync` on a missing input) as a finding, not as a pass - that is the failure mode this step exists to catch.

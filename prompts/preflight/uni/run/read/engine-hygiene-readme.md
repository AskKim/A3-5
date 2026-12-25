# Engine Hygiene & PII Check

This readme is **dual-audience**: **Part 1** explains the step in plain English for whoever is running the preflight; **Part 2** is the technical record for an AI agent or developer.

---

## Part 1: Plain-English Guide

**In plain terms:** checks that the code and sample data we ship contain no real person's details — not yours, not a contributor's — and that the reusable parts of the codebase are not named after this app's subject matter. It is the one place those rules are written down.

- **You need this step when:** every sweep. It sits on the sweep track on purpose: the project has no release yet, so a release-only audit would never run at all.
- **How often:** every sweep, before sign-off. It is `REUSABLE`, so it is never retired.
- **Which assistant runs it:** AI Studio or Freebuff (Phase A — only file reads and edits, no shell needed).
- **What it will not do:** touch anything a user types in or imports. A breeder's own name, address, phone and herd records are supposed to be real; the rule is **committed versus entered**.
- **How you know it worked:** `OK [engine-hygiene] clean`, or `STEP_BLOCKED [engine-hygiene]: <reason>` if a finding needs a human decision.

---

## Part 2: Technical Reference

- **Prompt:** `prompts/preflight/uni/run/engine-hygiene.md`
- **Step ID:** engine-hygiene - **Type:** REUSABLE - **Phase:** A (ai-studio | freebuff)
- **Run it when:** every sweep, before sign-off. Not release-gated: the audit protects committed content, and content is committed daily while releases are rare.
- **Reads:** `package.json` (the declared `author` identity), `AGENTS.md`, `GEMINI.md`, `CLAUDE.md`, `ARCHITECTURE.md`, `EXTRACTION_INVENTORY.md`, the tracked source tree, tests, fixtures, `src/domain/sampleData.ts`, docs and the ledgers.
- **Writes:** only what a finding requires — a renamed engine module with every caller updated, or a synthetic placeholder replacing a real detail. Nothing when the audit is clean, beyond `reports/engine-hygiene.md`, which every run writes (`## Verdict`, `## Inventory`, `## Unresolved`, `## Files Changed`, `SEVERITY:` line).
- **Pass signal:** `OK [engine-hygiene] clean` with the scanned surface.
- **Fail signal:** `STEP_BLOCKED [engine-hygiene]: ...`.
- **Human-only:** a real address with no safe synthetic replacement, any licence question, and any edit to a locked file.
- **Hard limits:** never anonymize the declared maintainer identity (resolve it from `package.json` `author`, never from a literal in this prompt); never make a field optional to satisfy the check; never rewrite commit authorship; never touch runtime user data or an exported backup.
- **Single source:** the other preflight steps and the other prompts point here rather than restating the rules. If a rule needs to change, change the prompt, not the pointer.
- **Gate ownership:** this step is the single owner of `verify:naming`, `verify:inventory`, `verify:modules` and `list:modules`; it quotes `modularity-check` (layers/engine/extraction/typecheck), `agent-optimization-audit` (`verify:decisions`, `verify:agent-config`) and `release-check-p2` (`npm test`, `npm run verify`) instead of re-running their gates.

# Spaghetti Audit

This readme is **dual-audience**: **Part 1** explains the step in plain English for whoever is running the preflight; **Part 2** is the technical record for an AI agent or developer.

---

## Part 1: Plain-English Guide

**In plain terms:** Reads the code and writes down where it is tangled — repeated blocks, files that know too much, screens too big to hold in your head, code nothing uses. It changes nothing.

- **You need this step when:** every sweep, and after any run of large feature work that added screens, stores or helpers.
- **How often:** every sweep (Phase A, `[REUSABLE]`).
- **Which assistant runs it:** AI Studio or freebuff — it needs no shell, browser or dev server.
- **How you know it worked:** `OK [spaghetti-audit] high=<n> med=<n> low=<n>`, plus a short report you can open and read in under a minute.
- **What it is not:** it does not fix anything. A fix is a separate request with its own diff and its own gate run.

---

## Part 2: Technical Reference

- **Prompt:** `prompts/preflight/uni/run/spaghetti-audit.md`
- **Step ID:** `spaghetti-audit` | **Type:** `REUSABLE` | **Phase:** A | **Runners:** `ai-studio`, `freebuff`
- **Writes:** `prompts/preflight/uni/reports/spaghetti-audit.md` (overwrite, ≤ 60 lines) and exactly one line appended to `prompts/preflight/uni/reports/_triage.md`
- **Reads:** `src/`, `public/`, `src/sw.ts`, `android-wrapper/**/*.kt` — never `node_modules/`, `dist/`, `build/`, `.git/`, `prompts/`, `import/`, `old/`, `docs/archive/`
- **Rules:** duplication (repeat the block, list every site), coupling (4+ unrelated stores/services, import cycles, raw storage calls from UI), bloat (>300-line components, 6+ `useState`, cascading effects), dead code (unreferenced exports, unreachable branches, orphaned rename leftovers)
- **Method:** tier 1 = sizes, hook counts, import fan-out, 8-line duplicate hashes, symbol census; tier 2 = read a window around a suspect only. A dead-export hit counts only after `src/`, `scripts/` and the test tree are all searched; otherwise it is labelled `candidate`
- **Skip list:** `domain/improvements/registry-part-*.ts` and `promptRegistry.ts` boilerplate, `domain/models.ts` prose, and layer-respecting imports per `scripts/layer-allowlist.json` — all known-intentional
- **Triage line:** `SPAGHETTI: FLAG (<count> HIGH) -> prompts/preflight/uni/reports/spaghetti-audit.md`, or `SPAGHETTI: PASS`
- **Non-blocking:** findings never halt the launcher; the step returns control immediately and reports what it could not inspect (`tier1-only`, Kotlin skipped without a shell)

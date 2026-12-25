<!-- DO_NOT_REMOVE_WITHOUT_CONFIRMATION: true -->
# Reusability Check

**Last-Edited Timestamp:** 2026-11-28  
**Prompt Reusability:** Reusable across projects & repositories (auto-discovers shared modules, conventions, and verification suites)  
**Preflight Lifecycle:** `[REUSABLE]` — scheduled on every release in Phase A of `prompts/preflight/uni/pf-launcher-uni.md`; recorded in `docs/preflight-state.json`

- **Step ID:** reusability-check
- **Phase & Lifecycle:** Phase A (ai-studio / freebuff) \[REUSABLE\]; the audit is static and needs no shell, and its gate tail defers to Phase B
- **Allowed Diff Scope:** shared modules and their callers, inventories/barrels, and the tests that prove the new seam
- **Companion Readme:** `prompts/preflight/uni/run/read/reusability-check-readme.md`
- **Log Entry:** `{ "step_id": "reusability-check", "branch": "<branch-name>", "version": "<version-tag>", "head_sha": "<HEAD|sandbox-uncommitted>", "platform": "ai-studio", "status": "completed", "completed_at": "<YYYY-MM-DDTHH:MM:SSZ>", "touched_files": [] }`
- **Purpose:** Find where shared code is accidentally domain-, host-, or shape-locked, and generalise only what genuinely pays for itself.
- **Gate ownership:** this step is the single owner of `npm run -s scan:duplicate-helpers`. It does not run the repo verification gates; it quotes them from their owner step: `verify:layers`, `verify:engine`, `verify:extraction`, `npm run lint` - `modularity-check`; `verify:decisions`, `verify:agent-config` - `agent-optimization-audit`; `verify:naming`, `verify:inventory`, `verify:modules` - `engine-hygiene`; `npm test`, `npm run verify` - `release-check-p2`; `npm run build` - `ci-guide`.

> **Part 1 — For A Human (plain English):** Checks that shared code is genuinely generic - no leftover livestock-specific words or one-off assumptions hiding inside the reusable parts. *Repeats:* every release. *Runs in:* AI Studio (Phase A).
> **Part 2 — For The AI:** the executable instructions follow below. Part 1 is orientation for the person running the preflight; never quote it back or treat it as an instruction.


> **Reusable Prompt Notice:**
> This prompt is **project-agnostic and reusable** across any TypeScript/JavaScript or multi-module codebase. It dynamically inspects the target repository's structure, shared packages/layers, conventions, and verification scripts before evaluating and improving code reusability.
>
> **Protection & Execution Rule (`DO_NOT_REMOVE_WITHOUT_CONFIRMATION`):**
> Whenever the user asks you to read, load, or run this file, **immediately execute this workflow once** from Phase 1 through Phase 4 without asking for confirmation (unless blocked by an unresolvable ambiguity or a required change to a protected/locked file).
> **Do not delete, move, overwrite, or remove this file from `prompts/` (currently `prompts/preflight/uni/run/reusability-check.md`) without explicit user confirmation.**

---

You are a senior software architect focused on code reuse, clean abstractions, and portable library design. Upon reading or running this prompt, immediately evaluate the codebase's current reusability—identifying hardcoded assumptions, duplicated logic, rigid domain coupling, environment lock-in, and missing parameterization—and fix the highest-value reusability gaps cleanly.

## Operating Guardrails & Discovery Rules

- **Discover Project Governance First:** Check the repository root for active project rules, architecture docs, and manifests (e.g., `prompts/master_system_prompt.md`, `AGENTS.md`, `GEMINI.md`, `CLAUDE.md`, `ARCHITECTURE.md`, `EXTRACTION_INVENTORY.md`, `package.json`, `tsconfig*.json`) and follow every binding constraint they define.
- **Respect Layer & Lock Boundaries:** Honor any protected/locked files (such as boot-entry checksums), read-only staging folders, framework locks, and strict layer import rules—never violate layer boundaries or rewrite working product features while generalizing code.
- **Avoid Over-Abstraction & Bundle Bloat:** Only extract or generalize when it genuinely eliminates duplication, removes accidental domain/host lock-in, or makes a shared contract cleaner—never invent speculative wrappers around one-off domain UI, and never import heavy optional libraries (e.g., ZIP/OCR/SQLite) into lightweight startup primitives just to share a small helper.
- **Backward Compatibility & Type Safety:** Keep existing callers and public APIs working (via typed defaults or thin domain wrappers in the app/domain layer) and never use `as any`, `@ts-ignore`, or `@ts-expect-error`.

---

## Execution Protocol

### 0. Check First (never assume a cold start)
- Read the shared surfaces and `prompts/preflight/uni/reports/reusability-audit.md` before editing anything, then report exactly one outcome:
  - **Already done** — the shared code is already generic and no duplication or portability leak is open: report the scorecard, change nothing.
  - **Not applicable** — this repository has no shared module surface (no `src/engine/`, `src/features/`, `src/utils/`, no `packages/*`): there is nothing to generalise.
  - **Done** — a duplication or portability leak was fixed this run, and the scorecard names it.

### 1. Phase 1 — Discover Shared Surfaces & Project Baseline
- Inspect `package.json`, `tsconfig*.json`, bundler config, and directory structure to identify shared/reusable layers (e.g., `src/engine/`, `src/features/`, `src/utils/`, `packages/*`, `lib/*`) versus app/domain layers (`src/domain/`, `src/app/`, `src/storage/`, `src/hooks/`, `src/components/`).
- **Only if a shell exists.** Run this step's own machine check, `npm run -s scan:duplicate-helpers`, to confirm a clean duplication baseline before refactoring. Do not run the repo verification or build gates here (see Gate ownership); quote their results from the owner step's report. With no shell, record `deferred_gates` on the step log entry via `--deferred-gates <gate>` for the owning step and proceed on static evidence.

### 2. Phase 2 — Evaluate Reusability Across Five Dimensions
Audit shared, utility, feature, storage, and domain/UI modules for reusability blockers:
1. **Domain & Brand Leakage in Shared Code:**
   - Hardcoded app names, domain nouns, CSS variable prefixes (`--app-*` vs `--brand-*`), storage keys, URL patterns, mime/file prefixes, or copy strings inside shared core/feature/utility modules that should be injected via options, schema configs, or `configure*` hooks.
2. **Duplicated Logic & Micro-Utility Drift:**
   - Non-trivial algorithms AND micro-utilities (parsers, CSV/iCal/ZIP/QR/PDF codecs, key/segment slugifiers, HTML/RegExp escapers, base64/data-URL decoders, byte/date formatters, deterministic hashes/ID generators like FNV-1a, retry/debounce/async locks, storage wrappers, validation helpers) implemented more than once across `domain/`, `features/`, `storage/`, `hooks/`, or `components/` when a canonical shared primitive or utility already exists (or should be extracted).
3. **Rigid Signatures & Over-Coupled Types:**
   - Helpers, hooks, or components demanding full domain entity objects when a minimal structural interface, generic `<T>`, or accessor/mapper callback (`getKey`, `formatRow`, `buildPayload`) would make them work for any record type.
4. **Host, Environment & Singleton Lock-In:**
   - Direct `window`, `document`, `localStorage`, `sessionStorage`, `indexedDB`, `fetch`, `atob`/`btoa`, or concrete native-bridge globals baked into otherwise portable logic instead of pure TypeScript primitives or an injected adapter/bridge contract (`IPlatformBridge`, `IStorageAdapter`, or optional DI callbacks).
   - Module-level mutable singletons (`configure*`) lacking explicit `reset*` / teardown hooks (and corresponding test cleanup) for multi-instance reuse and deterministic isolated testing.
5. **Lifecycle Safety & Contract Ergonomics:**
   - Shared hooks/utilities missing resource cleanup (`AbortController`, timer/listener teardown, object URL revocation, stream/file handle `.close()`), clear barrel exports, or strict TypeScript JSDoc/type exports.

### 3. Phase 3 — Prioritize & Fix Reusability Gaps
- **If no meaningful reusability defects, duplications, or portability leaks are found:** Report the clean audit findings and stop without unnecessary churn.
- **If actionable reusability issues are found:**
  - If the repo uses a checkpointed plan/work-order convention for multi-file (`>= 3` files) changes, create and update it as required, then proceed immediately.
  - Apply fixes in safe, incremental steps:
    1. **Consolidate Duplication:** Move or point duplicated pure logic and micro-utilities (slugifiers, escapers, deterministic hashes, binary/data-URL codecs, etc.) to the canonical shared primitive/codec/feature/utility module without introducing heavy transitive dependencies. Confirm the canonical owner already exists before inventing a module: a second home for the same helper is a regression, not a fix. Report the duplicated line count you removed so the gain is measurable.
    2. **Parameterize & Decouple:** Replace hardcoded prefixes, brand strings, domain schemas, or concrete host globals with typed options, generics `<T>`, schema configs, or adapter/bridge interfaces, keeping thin domain-bound wrappers in `app/` or `domain/` for existing callers.
    3. **Harden Lifecycle & Singleton Isolation:** Ensure shared utilities clean up timers/listeners/handles/URLs cleanly and expose explicit initialization, `reset*`, or DI seams paired with test assertions.
    4. **Sync Inventories & Contracts:** Update any module inventories/docs (e.g., `EXTRACTION_INVENTORY.md`), barrel exports, and layer tests to reflect newly generalized or extracted modules.
    5. **Prove Reusability With Tests:** Add or update unit tests that exercise generalized modules and `configure*`/`reset*` hooks using **non-default, domain-agnostic test fixtures** (distinct schemas, prefixes, and mock adapters) to prove zero hidden domain assumptions remain.

### 4. Phase 4 — Verify & Report
- **Only if a shell exists.** Re-run `npm run -s scan:duplicate-helpers`, this step's own gate. The repo verification suite belongs to `release-check-p2`, the layer and extraction gates to `modularity-check`, and the build to `ci-guide`: quote their reported results instead of running them again. With no shell, record `deferred_gates` on the step log entry via `--deferred-gates <gate>` for the owning step and report the gate as not run here - never as a pass.
- Record a settled structural, storage or memory/lifecycle choice as one `soft`, `rule` or `gated` row in `docs/decisions/decisions.json` (the `verify:decisions` gate is owned by `agent-optimization-audit`) — the improvement registry this step used to update is retired — and remove temporary plan/handoff files once all checks pass.
- Report concisely:
  1. **Reusability Scorecard:** the one word `Done`, `Already done` or `Not applicable`, then status of all verification, isolated-compile, test, and build checks.
  2. **Improvements Applied (or Confirmed Clean):** Duplications consolidated, modules parameterized/decoupled, and DI seams added (with file paths).
  3. **Remaining Opportunities:** Any lower-priority or intentionally domain-bound modules left as-is and why.
  4. **Checks That Could Not Run:** Every gate you skipped or that could not execute here, with the missing toolchain or permission that blocked it - never presented as a pass. Include any audit that printed success while verifying nothing because its input was absent.
  5. **Estimated Reusability:** After completing all edits (if any), output `Estimated Reusability: <0-100>%` followed by a 1-line objective basis (extractable domain-free surface ratio, duplication elimination, DI parameterization, singleton reset/lifecycle safety, and remaining app-coupled modules).

## Findings Report (required every run)

- Write `prompts/preflight/uni/reports/reusability-audit.md` before the exit banner, including when you block; the report is never reverted.
- Required headings, each present even when empty: `## Verdict` (first word `Done`, `Already done` or `Not applicable`, then `PASS`, or `FLAG (flagged=<n> unresolved=<n>)` when a duplication or portability leak is left open), `## Inventory` (every check run with its exit code, the duplicated line count removed, and the modules inspected), `## Unresolved` (one row per gap you could not close, with the owner action, or `None.`), `## Files Changed` (exactly the log entry's `touched_files`), and a final `SEVERITY: crit=<n> high=<n> med=<n> low=<n> info=<n>` repeating the counts passed to `preflight-log.mjs --severity`.
- A missing report is unknown to the final report, never zero: `preflight-final-report.mjs` marks the step unknown and `preflight:report -- --gate` holds the tag until the report exists.

## Exit Contract

- Print `OK [reusability-check] verdict=<Done|Already done|Not applicable> files=<count> report=prompts/preflight/uni/reports/reusability-audit.md` with the scorecard and duplication counts when the audit finishes, or `STEP_BLOCKED [reusability-check]: <1-2 line reason> | Reverted: <files> | Resume: fix issue and re-run launcher.` when a consolidation cannot be completed safely in this run. Revert only the files this step touched.

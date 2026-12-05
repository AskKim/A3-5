# append-only, oldest first. Never rewrite past entries.
# Agents: read this before starting work; append an entry when you finish.
# One entry per KEPT version; experiments go in SCRATCH.
# Format updated 2026-11-28. Entries below predate Status/Rejected; do not backfill them.
# Long prose is clipped here (`LEDGER_PROSE_LIMITS`); the registry and the recovery JSON keep it whole.
# New entries are generated from the registry — add the entry, then run `npm run regen:ledgers` —
# and land at the bottom, after the last existing entry, in this shape:
#
#   ## <prompt-name> <version> — one-line summary
#   Prompt:     path/to/prompt.md @ <commit-sha or tag>
#   Why:        what was wrong with the previous version
#   Changed:    what this edit did
#   Rejected:   what else was tried and why it lost
#   Supersedes: <previous version> — why it was replaced (omit for a first version)
#   Status:     active | reverted | superseded
#
# Escalation: if Rejected needs more than two lines, promote that entry to
#   docs/decisions/NNNN-slug.md (Context / Decision / Alternatives / Consequences)

# Prompt Changes & Recovery Log

This document is synchronized with `src/domain/promptRegistry.ts` and verified automatically
by `npm run verify:prompts`. Whenever a prompt in `/prompts/` is added, refined, archived, or
accidentally overwritten, run the verifier to pinpoint any lost directives or protection flags
and follow the restoration playbook below.

- **Active Prompt Trackers:** 39
- **Archived Snapshot Trackers:** 1

## Quick Verification Commands

```bash
# Check all /prompts/* invariants and protection flags on disk
npm run verify:prompts

# Run full project verification suite (includes prompt registry tests)
npm run verify
```

---

## Logged Prompt Revisions (40)

### PRM-001: Active Master System Prompt Governance, Alignment & Registry Mandates

- **Prompt File:** `prompts/master_system_prompt.md`
- **Lifecycle:** `active`
- **Category:** Master Governance & Rules (`system-governance`)
- **Last Edited:** 2026-11-28
- **Intent:** Maintain one canonical, compact rulebook governing alignment checks, React PWA lock, three-layer boundaries, strict TypeScript, and mandatory improvement logging.
- **Change Summary:** Evolved from v1/v2/v4 into the unified `prompts/master_system_prompt.md` aligned with `GEMINI.md` and `AGENTS.md`: adds `DO_NOT_REMOVE_WITHOUT_CONFIRMATION`, `ALIGNED` + single-line pending status output rules, three-layer isolation (`@engine/*`, `@features/*`, `@domain/*`, `@app/*`), plan cleanup, and mandatory…
- **Tracked Files:** `prompts/master_system_prompt.md`, `GEMINI.md`, `AGENTS.md`

**Protected Invariants:**
- `prompts/master_system_prompt.md` must contain `<!-- DO_NOT_REMOVE_WITHOUT_CONFIRMATION: true -->`, `<SYSTEM_RULES_DIRECTIVE>`, `Never Convert PWA Away From React`, `Decision Ledger (`docs/decisions/decisions.json`)` — *Active master prompt must stay protected and preserve the React-core, alignment and decision-ledger mandates; the improvement-logging bullet it used to pin retired into the decision ledger at PRM-035.*

**Recovery Playbook if Broken or Overwritten:**
1. Restore `prompts/master_system_prompt.md` from git or archived v4 + alignment/modularity rules in `GEMINI.md`/`AGENTS.md`.
2. Ensure `<!-- DO_NOT_REMOVE_WITHOUT_CONFIRMATION: true -->` stays on line 1.

### PRM-002: Archived Historical Master System Prompt Snapshots (v1, v2, v4)

- **Prompt File:** `prompts/master_system_prompt_old_v1.md`
- **Lifecycle:** `archived`
- **Category:** Archived Prompt Snapshots (`historical-archive`)
- **Last Edited:** 2026-11-18
- **Intent:** Preserve earlier editions of the master system prompt strictly for diff audit and historical provenance.
- **Change Summary:** Moved superseded editions to `_old_v1`, `_old_v2`, and `_old_v4` with explicit `ARCHIVED — STRICTLY FOR REFERENCE ONLY` banners and protection flags.
- **Tracked Files:** `prompts/master_system_prompt_old_v1.md`, `prompts/master_system_prompt_old_v2.md`, `prompts/master_system_prompt_old_v4.md`

**Protected Invariants:**
- `prompts/master_system_prompt_old_v1.md` must contain `DO_NOT_REMOVE_WITHOUT_CONFIRMATION`, `ARCHIVED — STRICTLY FOR REFERENCE ONLY` — *Archived v1 snapshot must retain its archive banner and protection flag.*
- `prompts/master_system_prompt_old_v2.md` must contain `DO_NOT_REMOVE_WITHOUT_CONFIRMATION`, `ARCHIVED — STRICTLY FOR REFERENCE ONLY` — *Archived v2 snapshot must retain its archive banner and protection flag.*
- `prompts/master_system_prompt_old_v4.md` must contain `DO_NOT_REMOVE_WITHOUT_CONFIRMATION`, `ARCHIVED — STRICTLY FOR REFERENCE ONLY` — *Archived v4 snapshot must retain its archive banner and protection flag.*

**Recovery Playbook if Broken or Overwritten:**
1. Restore missing archived snapshots from git history and keep `ARCHIVED — STRICTLY FOR REFERENCE ONLY` banners intact.

### PRM-003: Start New Backlog Item & Plan-Precheck Workflow

- **Prompt File:** `prompts/start_new_backlog_prompt.md`
- **Lifecycle:** `active`
- **Category:** Backlog & Handoff Workflows (`backlog-workflow`)
- **Last Edited:** 2026-11-28
- **Intent:** Pick the top item from `docs/plans/suggestions-backlog.md` and drive end-to-end implementation without clobbering active plans or open handoffs.
- **Change Summary:** Precheck now covers open handoffs as well as active plans: an unfinished `handoff-*.yaml` is continued before any new backlog item is started, and only when neither exists does the workflow pick an entry. Still redirects to `resume_backlog_plan_prompt.md` for active plans and enforces full audit/build verification.
- **Tracked Files:** `prompts/start_new_backlog_prompt.md`

**Protected Invariants:**
- `prompts/start_new_backlog_prompt.md` must contain `<!-- DO_NOT_REMOVE_WITHOUT_CONFIRMATION: true -->`, `suggestions-backlog.md`, `resume_backlog_plan_prompt.md`, `handoff-*.yaml` — *Backlog starter prompt must stay protected and check for both active plans and open handoffs before starting a new item.*

**Recovery Playbook if Broken or Overwritten:**
1. Restore `prompts/start_new_backlog_prompt.md` with the open-handoff precheck and the redirect to `prompts/resume_backlog_plan_prompt.md`.

### PRM-004: Resume Active Backlog Plan Continuation Workflow

- **Prompt File:** `prompts/resume_backlog_plan_prompt.md`
- **Lifecycle:** `active`
- **Category:** Backlog & Handoff Workflows (`backlog-workflow`)
- **Last Edited:** 2026-11-28
- **Intent:** Resume in-progress multi-step implementation plans or open handoffs safely after loading master governance.
- **Change Summary:** Loads `prompts/master_system_prompt.md`, continues pending milestones in `docs/plans/`, resumes an open `handoff-*.yaml` when no active plan exists, and treats a milestone as a progress note rather than a stopping point, so one run continues milestone-to-milestone until the list is empty or the budget runs out;…
- **Tracked Files:** `prompts/resume_backlog_plan_prompt.md`

**Protected Invariants:**
- `prompts/resume_backlog_plan_prompt.md` must contain `<!-- DO_NOT_REMOVE_WITHOUT_CONFIRMATION: true -->`, `prompts/master_system_prompt.md`, `handoff-*.yaml`, `not a stopping point` — *Resume prompt must stay protected, load `prompts/master_system_prompt.md` first, treat an open handoff as work to continue rather than work to replace, and keep the continuity rule that stops a green milestone from ending the run.*

**Recovery Playbook if Broken or Overwritten:**
1. Restore `prompts/resume_backlog_plan_prompt.md` with phase-by-phase plan continuation, open-handoff continuation and delete-on-wrapup cleanup.

### PRM-005: Automated Crash Diagnostic & Code Remediation Prompt

- **Prompt File:** `prompts/fix_error_log_prompt.md`
- **Lifecycle:** `active`
- **Category:** Crash Diagnostics & Repair (`diagnostics-debug`)
- **Last Edited:** 2026-11-24
- **Intent:** Diagnose and fix application crashes or error logs using root-cause patches and regression tests.
- **Change Summary:** Updated architectural constraints to reference `src/engine/`, `src/domain/`, `src/app/`, `src/storage/`, and `prompts/master_system_prompt.md` offline/memory invariants.
- **Tracked Files:** `prompts/fix_error_log_prompt.md`

**Protected Invariants:**
- `prompts/fix_error_log_prompt.md` must contain `<!-- DO_NOT_REMOVE_WITHOUT_CONFIRMATION: true -->`, `prompts/master_system_prompt.md`, `src/engine/` — *Crash diagnostic prompt must stay protected and reference `src/engine/` & `src/domain/` rather than retired `src/core/`.*
  - Forbidden regression: `src/core/`

**Recovery Playbook if Broken or Overwritten:**
1. Restore `prompts/fix_error_log_prompt.md` referencing `src/engine/` and `src/domain/` invariants.

### PRM-006: Reusable 4-Phase Modularity Check Prompt

- **Prompt File:** `prompts/preflight/uni/run/modularity-check.md`
- **Lifecycle:** `active`
- **Category:** Modularity & Reusability Audits (`architecture-audit`)
- **Last Edited:** 2026-11-28
- **Intent:** Provide a concise, project-agnostic modularity evaluation and remediation prompt covering layer direction, shared types, sibling isolation, cycles, and inventory sync.
- **Change Summary:** Added protected reusable `modularity-check.md` and refined Phase 2–4 to enforce comment/string-safe scanning, `hooks/` & `components/` coverage, shared type placement out of UI components, all-layer cycle detection, gate-honesty reporting (no silent skips), and final `Estimated Modularity` percentage reporting;…
- **Tracked Files:** `prompts/preflight/uni/run/modularity-check.md`, `prompts/preflight/uni/manifest/preflight.manifest.json`, `prompts/preflight/uni/pf-launcher-uni.md`

**Protected Invariants:**
- `prompts/preflight/uni/run/modularity-check.md` must contain `<!-- DO_NOT_REMOVE_WITHOUT_CONFIRMATION: true -->`, `# Modularity Check`, `Prompt Reusability:`, `Sibling Isolation:`, `Estimated Modularity:` — *Modularity prompt must stay protected, project-agnostic, include all-layer cycle/sibling isolation checks, and report Estimated Modularity percentage.*

**Recovery Playbook if Broken or Overwritten:**
1. Restore `prompts/preflight/uni/run/modularity-check.md` (protected `DO_NOT_REMOVE_WITHOUT_CONFIRMATION` line 1, `Prompt Reusability:`, `Sibling Isolation:`, `Estimated Modularity:`) and keep it wired as the `modularity-check` `[REUSABLE]` step in `prompts/preflight/uni/manifest/preflight.manifest.json` and `prompts/preflight/uni/pf-launcher-uni.md`.

### PRM-007: Reusable 4-Phase Reusability Check Prompt

- **Prompt File:** `prompts/preflight/uni/run/reusability-check.md`
- **Lifecycle:** `active`
- **Category:** Modularity & Reusability Audits (`architecture-audit`)
- **Last Edited:** 2026-11-28
- **Intent:** Provide a concise, project-agnostic reusability evaluation and refactoring prompt covering domain leakage, duplicated micro-utilities, rigid signatures, singleton teardown, and lifecycle hygiene.
- **Change Summary:** Added protected reusable `reusability-check.md` and hardened Phase 2–4 to require micro-utility consolidation onto an existing canonical owner without transitive heavy dependency leaks, singleton `reset*` hooks, non-default test fixtures proving reusability, measurable duplication counts, and final `Estimated…
- **Tracked Files:** `prompts/preflight/uni/run/reusability-check.md`, `prompts/preflight/uni/manifest/preflight.manifest.json`, `prompts/preflight/uni/pf-launcher-uni.md`

**Protected Invariants:**
- `prompts/preflight/uni/run/reusability-check.md` must contain `<!-- DO_NOT_REMOVE_WITHOUT_CONFIRMATION: true -->`, `# Reusability Check`, `Prompt Reusability:`, `Domain & Brand Leakage in Shared Code:`, `Estimated Reusability:` — *Reusability prompt must stay protected, project-agnostic, guard against bundle bloat/singleton lock-in, and report Estimated Reusability percentage.*

**Recovery Playbook if Broken or Overwritten:**
1. Restore `prompts/preflight/uni/run/reusability-check.md` (protected `DO_NOT_REMOVE_WITHOUT_CONFIRMATION` line 1, `Prompt Reusability:`, `Domain & Brand Leakage in Shared Code:`, `Estimated Reusability:`) and keep it wired as the `reusability-check` `[REUSABLE]` step in `prompts/preflight/uni/manifest/preflight.manifest.json` and `prompts/preflight/uni/pf-launcher-uni.md`.

### PRM-008: Core Hygiene & PII Check Prompt (Core Content-Free Naming + Human/Contact PII Scrub)

- **Prompt File:** `prompts/preflight/uni/run/core-hygiene.md`
- **Lifecycle:** `active`
- **Category:** Core Naming Hygiene & PII Scrubbing (`hygiene-privacy`)
- **Last Edited:** 2026-11-27
- **Intent:** Audit and fix content-specific filenames and symbols strictly in core/feature/utility layers (exempting content-specific domain modules) and scan/scrub human names, emails, physical addresses, phone numbers, and other PII.
- **Change Summary:** Created short-named, reusable `prompts/preflight/uni/run/core-hygiene.md` with context-aware identifier tokenization, explicit domain-module exemption checks, single-pass linkage updates, and extended RFC-2606-safe PII/contact scanning and redaction rules; registered in `src/domain/promptsCatalog.ts`.
- **Tracked Files:** `prompts/preflight/uni/run/core-hygiene.md`, `src/domain/promptsCatalog.ts`

**Protected Invariants:**
- `prompts/preflight/uni/run/core-hygiene.md` must contain `<!-- DO_NOT_REMOVE_WITHOUT_CONFIRMATION: true -->`, `# Core Hygiene & PII Check`, `Track A: Content-Specific Names & Symbols in Core/Reusable Modules`, `Track B: Personal Identifiable Information (PII) & Human Contact Scan`, `Prompt Reusability:`, `Declared Maintainer Identity (Exempt)`, ``author` field in `package.json``, `real city/state`, `Local Paths & Machine Names`, `This list is the only copy`, `Scope: committed content only`, `committed versus entered` — *Core hygiene prompt must remain protected and cover both core naming purity (with domain exemptions) and PII scrubbing, without losing the exemption that keeps the repository's own declared git identity out of the scan.*

**Recovery Playbook if Broken or Overwritten:**
1. Restore `prompts/preflight/uni/run/core-hygiene.md` and keep it registered in `CURATED_PROMPT_DESCRIPTIONS` in `src/domain/promptsCatalog.ts`.
2. Track B item 0 (`Declared Maintainer Identity (Exempt)`) is part of the prompt: restoring the file without it re-arms the PII scan against the owner's own identity in git config, commit trailers and docs.
3. The exemption resolves the maintainer from `package.json` `author` at run time. Do not restore it with a name written inline — the prompt is reused in repositories with different owners, and a hardcoded maintainer would exempt the wrong person.

## start_new_backlog_prompt 2026-11-28 — Start New Backlog Prompt — Open-Handoff Precheck Revision
Prompt:     prompts/start_new_backlog_prompt.md @ 7a57c35
Why:        A new backlog item could start while an unfinished handoff was still open, so the workflow picked fresh work over work already in flight.
Changed:    The precheck now covers open handoffs as well as active plans: an unfinished `handoff-*.yaml` is continued before any new backlog item is started, and only when neither exists does the workflow pick an entry.
Status:     active

**Protected Invariants:**
- `prompts/start_new_backlog_prompt.md` must contain `<!-- DO_NOT_REMOVE_WITHOUT_CONFIRMATION: true -->`, `suggestions-backlog.md`, `resume_backlog_plan_prompt.md`, `handoff-*.yaml` — *Backlog starter prompt must stay protected and check for both active plans and open handoffs before starting a new item.*

**Recovery Playbook if Broken or Overwritten:**
1. Restore `prompts/start_new_backlog_prompt.md` with the open-handoff precheck and the redirect to `prompts/resume_backlog_plan_prompt.md`.

## resume_backlog_plan_prompt 2026-11-28 — Resume Backlog Plan Prompt — All-Handoff Scan Revision
Prompt:     prompts/resume_backlog_plan_prompt.md @ 170a49d
Why:        A run ended with `NO PENDING WORK` after closing one handoff, while `docs/plans/handoff-modularity-reusability.yaml` still had seven open steps: the run-end rule only looked at the handoff it was reading.
Changed:    The run now ends only when **every** open handoff and plan in `docs/plans/` is empty. Closing a `handoff-*.yaml` is explicitly not completion: the step-2 check lists every open `handoff-*.yaml` before picking one, names the single-file read as the failure mode, and re-scans the directory after each closure to continue…
Status:     active

**Protected Invariants:**
- `prompts/resume_backlog_plan_prompt.md` must contain `<!-- DO_NOT_REMOVE_WITHOUT_CONFIRMATION: true -->`, `prompts/master_system_prompt.md`, `handoff-*.yaml`, `not a stopping point`, `re-scan `docs/plans/handoff-*.yaml` after every closure`, `List **every** open `handoff-*.yaml`` — *The resume path decides when a run is finished, so both the all-files scan and the post-closure re-scan have to live there and cannot be edited away silently.*

**Recovery Playbook if Broken or Overwritten:**
1. Restore the all-handoff run-end rule and the per-closure re-scan sentence; a single-file check is the regression this entry prevents.
2. Keep the redirect to `prompts/start_new_backlog_prompt.md` for the case where no handoff and no plan is open.

## start_new_backlog_prompt 2026-11-28 — Start New Backlog Prompt — Every-Handoff Precheck Revision
Prompt:     prompts/start_new_backlog_prompt.md @ 170a49d
Why:        The precheck stopped at the first handoff it found, so a second open handoff could sit untouched while the workflow moved on to a new backlog entry.
Changed:    The precheck now says to scan every `handoff-*.yaml`, not just the first, continues the first open handoff and then re-scans for the next, states plainly that a finished file is not a finished directory, and allows a new backlog entry only when no active plan and no open step in any handoff exists.
Status:     active

**Protected Invariants:**
- `prompts/start_new_backlog_prompt.md` must contain `<!-- DO_NOT_REMOVE_WITHOUT_CONFIRMATION: true -->`, `suggestions-backlog.md`, `resume_backlog_plan_prompt.md`, `handoff-*.yaml`, `scan every `handoff-*.yaml`, not just the first`, `a finished file is not a finished directory` — *The backlog gate is the other place that can start unrelated work while a handoff is still open; the all-files scan and its reason must both survive.*

**Recovery Playbook if Broken or Overwritten:**
1. Restore the all-handoff precheck and the "finished file is not a finished directory" rule, then keep the redirect to the resume prompt for active plans.

## pf-launcher-uni 2026-11-28 — Preflight Launcher — Single Manifest, Generated Step Lists, Two Step Types
Prompt:     prompts/preflight/uni/pf-launcher-uni.md @ cd72d34
Why:        The preflight launcher had grown four hand-maintained copies of one step list (its own lines, a byte-identical second manifest, the wiring table and a module roster) plus a third step type that nothing enforced, so the copies disagreed and…
Changed:    `prompts/preflight/uni/manifest/preflight.manifest.json` is now the only place a step is declared. `scripts/gen-preflight.mjs` renders the launcher step blocks (preserving retired `AGENT_SKIP_LINE` lines by `step_id`), the module summary, `pf-launcher-uni-wiring.md` and the pristine template, and `--check` plus…
Status:     active

**Protected Invariants:**
- `prompts/preflight/uni/pf-launcher-uni.md` must contain `AGENT_SKIP_LINE`, `=== CONSTRAINTS ===`, `<!-- PHASE_A_STEPS_START -->`, `<!-- PHASE_B_STEPS_START -->`, `prompts/preflight/uni/manifest/preflight.manifest.json` — *The launcher is generated around its two step blocks, so those markers and the pointer to the single manifest have to survive every regeneration;…*

**Recovery Playbook if Broken or Overwritten:**
1. Restore the launcher from the pristine template (`node prompts/preflight/uni/scripts/preflight-reset.mjs --full`), then re-render it with `npm run preflight:gen -- --write`.
2. Restore `prompts/preflight/uni/manifest/preflight.manifest.json` as the only step list; never reintroduce a second manifest copy or a third step type.

## pf-release-uni 2026-11-28 — Preflight Release Runner — Release Tail Split From The Sweep
Prompt:     prompts/preflight/uni/pf-release-uni.md @ 64db14b
Why:        The sweep is run for any piece of work, but it ended in a version bump, an AGPL audit, the release checklist and a sign-off only a person can give, so every ordinary run stopped at work that did not apply to it - and one of those steps was…
Changed:    Steps now carry a `track`: `preflight` (13 steps, 7 Phase A and 6 Phase B) renders into `pf-launcher-uni.md` and always reaches the end, while `release` (5 steps: `release-check-p1`, `attribution-audit`, `ver-update`, `release-check-p2`, `release-plan`) renders into the new `pf-release-uni.md` from the same manifest.…
Status:     active

**Protected Invariants:**
- `prompts/preflight/uni/pf-release-uni.md` must contain `# PreFlight Release Runner`, `## Precondition: A Finished Sweep`, `RELEASE_BLOCKED`, `HUMAN GATE`, `--human-signoff` — *The release runner is generated, so the precondition and the human-gate contract live on its face; losing either would let a release run without a finished sweep or let a gate be…*

**Recovery Playbook if Broken or Overwritten:**
1. Re-render both runners with `npm run preflight:gen -- --write`; never hand-edit `pf-launcher-uni.md` or `pf-release-uni.md`.
2. Keep `human_signoff` legal only on `release` steps and keep the `RELEASE_BLOCKED` precondition in `preflight-log.mjs`; both are what stop a false completion.
3. Keep `sweep-status.mjs` as the only definition of a finished sweep, shared by the writer and the `--require-sweep` self-check, and keep `preflightReleaseGuard.test.ts` passing: a manual probe does not survive a refactor.

## memory-audit 2026-11-30b — Memory Audit — Every Caller, Both Engines, And The Bytes That Get Hashed
Prompt:     prompts/preflight/uni/run/memory-audit.md @ f659da2
Why:        The first run found the real CRIT and still missed the same pattern one file away: the rescue dump was fixed for its IndexedDB caller while the SQLite migration caller kept passing whole `SELECT *` result sets, and nothing in the prompt…
Changed:    The grep list now covers the allocation vocabulary the first run lacked — `JSON.stringify(`, `toString('base64')`, `atob(`, `structuredClone(`, `queryObjects(`, `SELECT *`, `new .*Database(`, `zipSync`/`unzipSync`, `arrayBuffer()`, `readAsArrayBuffer`, `new Map(` — and the step must now answer two questions the…
Status:     active

**Protected Invariants:**
- `prompts/preflight/uni/run/memory-audit.md` must contain `who calls this helper`, `Serialize-then-hash whole payloads`, `SCOPE:`, `Both storage engines, and every recovery path` — *These four lines are the difference between the first run and the second: caller enumeration, the stringify/hash shape, the recovery-path rule and the coverage receipt.*

**Recovery Playbook if Broken or Overwritten:**
1. Keep the caller-enumeration rule: a helper cleared on one call site is not cleared, and the SQLite dump caller is the concrete case that proved it.
2. Keep sql.js whole-file loading on the known-intentional list; re-reporting an inherent library constraint buries the findings that can be fixed.
3. Keep the `SCOPE:` receipt in the output contract — without it a thin run looks identical to a thorough one.

## spaghetti-audit 2026-11-30b — Spaghetti Audit — Function Spans, Not Just File Sizes
Prompt:     prompts/preflight/uni/run/spaghetti-audit.md @ f659da2
Why:        The first run listed page-sized components and still walked past a 2,475-line `buildReportBody` switch and a 3,696-line `models.ts`, because the Tier-1 pass measured file sizes and `.tsx` hook counts and the known-intentional list called…
Changed:    Tier 1 now measures the longest function spans (brace-matched, top 20 with file, name and line count) across every extension under `src/`, not only `.tsx` screens — a size-only pass cannot see one enormous function inside one large file.…
Status:     active

**Protected Invariants:**
- `prompts/preflight/uni/run/spaghetti-audit.md` must contain `longest function spans`, `any single function over 300 lines`, `is code, not data`, `SCOPE:` — *The function-span metric and the models.ts correction are what the first run lacked; the receipt is what keeps the next run honest about its own scope.*

**Recovery Playbook if Broken or Overwritten:**
1. Measure function spans before drawing conclusions from file sizes; the 2,475-line switch lived in a file a size-only pass had already filed as one big module.
2. Keep `models.ts` in scope: exempting it as `data` is what hid the five copied stamp blocks from the first run.
3. Keep the `SCOPE:` receipt, including the dead-export count, so a future run cannot silently scan less and report the same confidence.

## master_system_prompt 2026-11-30c — One Close-Out Rule — The Landing, Not `Complete:`
Prompt:     prompts/master_system_prompt.md @ cc7767b
Why:        The master prompt ended every run with `Complete: [Task Name]` while `AGENTS.md` §8 required the landing close-out, so a platform reading only the master prompt could report a task finished with its commits still unpushed.…
Changed:    The Zero Postmortems rule is now Zero Postmortems, One Close-Out Rule: every platform closes with the `STATUS:` line from `AGENTS.md` §7 and the last line `Need from you:` from §8, which names the landing step (push or merge to `main`) when the run produced commits.…
Status:     active

**Protected Invariants:**
- `prompts/master_system_prompt.md` must contain `One Close-Out Rule`, `Never end a run with `Complete: [Task Name]``, `the landing step` — *The forbidden line is the conflict itself; the required ones are the single rule every platform now reads instead.*
  - Forbidden regression: `End tasks with *only* `Complete: [Task Name]``
- `prompts/resume_backlog_plan_prompt.md` must contain `never `Complete: [Task Name]`` — *The resume workflow ended runs with the legacy line, so it has to name the landing close-out or it reintroduces the split.*
- `prompts/start_new_backlog_prompt.md` must contain `never `Complete: [Task Name]`` — *Same close-out, same failure mode: a new backlog item that ends with the legacy line looks finished before it is landed.*

**Recovery Playbook if Broken or Overwritten:**
1. Restore the Zero Postmortems, One Close-Out Rule paragraph in `prompts/master_system_prompt.md`; it must point at `AGENTS.md` §7 for `STATUS:` and §8 for `Need from you:`, and forbid `Complete: [Task Name]`.
2. Restore the landing close-out sentence in both backlog prompts instead of the `Complete: [Task Name]` redirect; `AGENTS.md` §8 owns the rule.
3. Do not "restore" the legacy line into the archived `master_system_prompt_old_v4.md`; its wording is a historical snapshot.

## crawl-setup 2026-11-30 — Crawl Setup — Crawler-View, Crawl-Trap And Issue-Report Revision
Prompt:     prompts/preflight/uni/run/crawl-setup.md @ 2cbefdd
Why:        The step closed as OK while the deployed shell carried one character of crawlable body text, a 228 KB prompt corpus sat unblocked in `dist/`, the 404 fallback was an indexable redirect stub, and nothing recorded whether the property was…
Changed:    Adds §3 CRAWLER VIEW (body text and `h1` with `script`/`style`/`noscript` stripped, quoted as `text=`/`h1=`, failing under 400 characters or zero headings), §4 a crawl-trap scan for non-page artifacts over 50 KB, §5 JSON-LD parsing with required and rich-result keys, a metadata-agreement rule across the…
Status:     active

**Protected Invariants:**
- `prompts/preflight/uni/run/crawl-setup.md` must contain `Crawler View`, `Crawl Traps And Shipped Artifacts`, `noindex`, `ISSUES:`, `crawl-audit.md` — *The crawler-view measurement and the crawl-trap scan are the two checks whose absence let a zero-issue score sit next to an unindexable site;…*

**Recovery Playbook if Broken or Overwritten:**
1. Measure before concluding: strip `script`/`style`/`noscript` from `dist/index.html` and quote `text=`/`h1=`. A file-existence pass cannot see a JavaScript-only shell.
2. Keep the crawl-trap scan: `prompts-manifest.json` is a shipped product artifact, so it must be listed and blocked rather than assumed harmless.
3. Keep human gates falsifiable — `UNRESOLVED` plus a count, never a neutral follow-up that lets a completed step sit beside an unverified property.

## crawl-guide 2026-11-30 — Crawl Guide — Crawler-View Regression Gate And Score Delta Revision
Prompt:     prompts/preflight/uni/run/crawl-guide.md @ 2cbefdd
Why:        The per-release check could only notice a broken pointer: it never measured what a crawler receives, never counted the indexable URL space, never scanned for crawl traps, and had no stored baseline, so a release could not see the site get…
Changed:    Adds §3 CRAWLER VIEW as a regression gate against the previous `CRAWLER VIEW:` line in `reports/crawl-audit.md`, §4 a **live crawl** (cold `curl` status, deployment parity against `dist/`, rendered anchor count, two `?route=` samples judged by the rendered screen because the app strips the query with…
Status:     active

**Protected Invariants:**
- `prompts/preflight/uni/run/crawl-guide.md` must contain `Crawler View Measurement`, `Crawl Trap Scan`, `SCORE: <before> -> <after>`, `ISSUES:`, `crawl-audit.md` — *The baseline comparison is what turns a per-release checklist into a regression gate; without the stored `SCORE` and `CRAWLER VIEW` lines a release can silently ship the same…*

**Recovery Playbook if Broken or Overwritten:**
1. Read the previous report before measuring; a re-check with no baseline cannot report a delta.
2. Keep the crawl-trap scan and the JSON-LD parse: both are cheap, and both were silently absent from every earlier release.
3. Keep the exit contract tied to the report count so a run cannot report fewer issues than it lists.

## master_system_prompt 2026-11-30 — Pushback Is Expected, Not Tolerated
Prompt:     prompts/master_system_prompt.md @ 3414a07
Why:        Agents were consistent and agreeable even when a request rested on a wrong premise or would have weakened a guardrail, and the owner only found the gap afterwards. Refraining from pushback is how things get missed.
Changed:    Adds one directive to `prompts/master_system_prompt.md` §1: a natural level of pushback is expected and desired — when a request rests on a wrong premise, loosens a gate instead of fixing what it caught, hides a failure or leaves an obvious hole, say so in one or two sentences with the evidence and the cheaper…
Status:     active

**Protected Invariants:**
- `prompts/master_system_prompt.md` must contain `Push Back When the Work Warrants It (Required)`, `Silence is not neutrality` — *The canonical directive is what makes disagreement a requirement instead of a personality trait; without it agents default to agreeable execution.*
- `AGENTS.md` must contain `Pushback Is Expected (Required)`, `Refraining from pushback` — *Agents read the project instructions before the canonical prompt, so the one-line rule there is what stops the directive being skipped on the way in.*

**Recovery Playbook if Broken or Overwritten:**
1. Restore both files from git; the change is prose and affects no runtime behaviour.
2. Keep the two limits in the wording: pushback is short and specific, and it never replaces doing the work the owner decided on.
3. Keep the `AGENTS.md` line pointing at `prompts/master_system_prompt.md` §1 so there is one canonical wording.

## master_system_prompt 2026-12-01 — Releases And Tags Are Owner-Only
Prompt:     prompts/master_system_prompt.md @ 2003879
Why:        The owner tags and releases through personal procedures of their own. The master prompt said nothing about it, so an agent that had just run the pin-readiness gate row offered to create the `v0.1.0-alpha.3` tag itself.
Changed:    Adds one directive to `prompts/master_system_prompt.md` §1: never create or push a release tag (`git tag`, `git push --tags`) and never dispatch the release workflow (`release.yml`, `build-android-apk.yml`);…
Status:     active

**Protected Invariants:**
- `prompts/master_system_prompt.md` must contain `Releases and Tags Are Owner-Only`, `never dispatch the release workflow` — *The canonical close-out limit is what stops an agent offering the tag; without it the rule lives only in files some platforms never load.*
- `AGENTS.md` must contain `Releases and tags are the owner's own procedures` — *Every platform copy defers to this wording, so it is the one line that must survive a rewrite of the section.*

**Recovery Playbook if Broken or Overwritten:**
1. Restore the directive from git; it is prose and changes no runtime behaviour.
2. Keep the two halves together: the prohibition (`git tag`, `git push --tags`, the release workflow) and the handoff that replaces it (gate row, `Need from you:`).
3. If `release.yml` ever stops listening for tag pushes, revisit only the warning about a pushed tag — the owner-only rule itself does not expire.

## a11y 2026-11-30c — Accessibility Setup — Measured, Per Route, Both Themes
Prompt:     prompts/preflight/uni/run/a11y.md @ 31a0d7c
Why:        The shipped app scored 66/100 while the setup prompt read as complete: it asked for AA contrast without a measurement, one heading order without requiring an `h1` per route, route titles without checking they change, and 44x44 targets…
Changed:    Each section now names its own proof. Route titles must change after a client-side navigation and the skip link must move focus, not merely exist. Headings become a per-route contract (exactly one `h1`, first in document order) enumerated from `ROUTES`, because a skip-level check passes an `h2, h2, h1` page.…
Status:     active

**Protected Invariants:**
- `prompts/preflight/uni/run/a11y.md` must contain `One `<h1>` Per Route`, `Measure, Never Eyeball`, `a11y-baseline.md`, `UNVERIFIED:` — *The per-route heading contract, the measured contrast rule, the baseline artifact and the unverified escape hatch are what turn the setup step from a checklist into evidence.*
  - Forbidden regression: `responsive reflow at 320px width or 200% zoom`

**Recovery Playbook if Broken or Overwritten:**
1. Keep the per-route `h1` rule and the `ROUTES` enumeration; the live app ships four screens with no `h1` and a dashboard whose first two headings are `h2`.
2. Keep contrast as a measured, both-theme, token-level check with the ratio and node count reported; the two failing tokens are invisible to a stylesheet read.
3. Keep the 24x24 AA target floor alongside 44x44, and keep `UNVERIFIED:` — a source-only run must never claim a pass.

## a11y-check 2026-11-30c — Accessibility Check — Route Sweep Plus Diff Depth
Prompt:     prompts/preflight/uni/run/a11y-check.md @ 31a0d7c
Why:        The check was diff-scoped, so a one-line CSS-token change that regressed every untouched screen would read as clean: the live build fails 4.5:1 on 91 text nodes in both themes, has no `<h1>` on four core routes, keeps one static `<title>`…
Changed:    The step now sweeps every route in `ROUTES` for the eight cheap invariants (title, `h1` count and order, landmarks, control names, disclosure state, 320px targets, live regions, table scopes) before it reads a single diff hunk, then keeps the diff only for the deep pass.…
Status:     active

**Protected Invariants:**
- `prompts/preflight/uni/run/a11y-check.md` must contain `Route Sweep First, Diff Depth Second`, `a11y-baseline.md`, `REGRESSED:`, `UNVERIFIED:`, `Measurement Hygiene`, `Route Enumeration` — *The route sweep is what catches a token-level regression on screens outside the diff; the baseline comparison and the unverified escape hatch keep the receipt honest.*
  - Forbidden regression: `Changed UI/ARIA/CSS/HTML diff files only`

**Recovery Playbook if Broken or Overwritten:**
1. Keep the route sweep before the diff read; every contrast defect in the live app comes from a token shared by screens the diff never touches.
2. Keep the modal, sticky-header focus and invalid-submit checks — the old list verified markup, not behaviour.
3. Keep the baseline comparison and `UNVERIFIED:` rows; a diff-scoped source-only run must not print `OK` with no measurement.

## master_system_prompt 2026-12-01a — Landing Authority — Any Agent May Commit, Push and Merge to `main`
Prompt:     prompts/master_system_prompt.md @ 75f719c
Why:        Every rule file treated a landing as the owner's move: the close-out line had to name `Need from you: push <sha> to main`, so an agent that had already run the gates still stopped and asked.…
Changed:    Adds a Landing Authority rule to `AGENTS.md` §8, `prompts/master_system_prompt.md` §1, `GEMINI.md` and all six platform copies: any agent may commit, push and merge to `main` on its own judgement, without asking first, provided the gates pass (`npm run verify`, plus `npm run build` and `npm run verify:chunks` when…
Status:     active

**Protected Invariants:**
- `AGENTS.md` must contain `Landing Authority`, `may commit, push and merge to `main``, `never by force-push` — *The grant and its two strongest guardrails: a paraphrase that drops the force-push ban or the merge-in rule is a weaker policy than the owner set.*
- `scripts/verify-agent-config.ts` must contain `id: 'landing'`, `Landing Authority` — *The gate is what makes the rule real on eight platforms — remove the invariant and six copies can quietly go back to asking for permission.*

**Recovery Playbook if Broken or Overwritten:**
1. Keep the landing authority in `AGENTS.md` §8 before the close-out bullets; every platform file repeats the same sentence and §8 is canonical.
2. Keep `release`, `deploy-pages.yml` and `release.yml` out of the grant — the authority covers `main` only, never live hosting.
3. Run `npm run verify:agent-config` after editing any rule file; it names the platform file that lost the rule.

## master_system_prompt 2026-12-01b — An Open Plan Is the Next Request, Not "Nothing"
Prompt:     prompts/master_system_prompt.md @ 8a50c82d
Why:        A run landed one slice of a plan this chat still held and closed with `Need from you: nothing.` — honest about decisions, wrong about the next turn, because the owner then had to ask what to do next while the plan's next row was already…
Changed:    Adds one bullet to `AGENTS.md` §8: while this chat's own claim has a row left open, the closing line names the request to type (`continue` starts that row), and `nothing` is reserved for a run that finished, released or deleted its plan.…
Status:     active

**Protected Invariants:**
- `prompts/master_system_prompt.md` must contain `is the next request to type (`continue`), not an offer` — *The master prompt is what a model reads first; without the exception there it treats the next row of an open plan as an offer it must not make, which is the defect PRM-023 exists…*
- `AGENTS.md` must contain `An open plan this chat still holds is the next request.` — *§8 is canonical for every platform copy; the exception is worthless if only the master prompt carries it.*

**Recovery Playbook if Broken or Overwritten:**
1. Restore both halves: the prohibition on offering a *new* handoff, and the exception for this chat's own open plan.
2. Keep the `GEMINI.md` example beside the finished-run one; a file that demonstrates only `nothing` teaches the wrong line.
3. Run `npm run verify:prompts` (re-renders `PROMPT_CHANGES.md`) and `npm run verify:agent-config` after any edit.

## AGENTS 2026-12-01c — Each Half of verify Names the Half It Did Not Run
Prompt:     AGENTS.md @ 49d25400
Why:        `npm run verify` became two halves so a five-minute shell could run it, and each half then looked like a pass on its own: a green `verify:gates` says nothing about tests or the coverage floor, and a green `verify:coverage` says nothing…
Changed:    `AGENTS.md` §5.3 now says each half closes by naming the half it did not run, so a green half is never the full pass — and the same sentence rides in `GEMINI.md`, `CLAUDE.md`, `.github/copilot-instructions.md`, `.cursor/rules/project.mdc`, `.windsurfrules`, `.clinerules` and `.roorules`.…
Status:     active

**Protected Invariants:**
- `AGENTS.md` must contain `each half names the half it did not run` — *§5.3 is canonical for every platform copy; without the sentence a green half is quoted as the full pass.*
- `docs/agent/HANDOFF_PROTOCOL.md` must contain `each half names the half it did not run` — *A Gemini agent reads only this file, so a rule missing here does not exist for it.*
- `CLAUDE.md` must contain `names the half it did not run` — *Claude Code auto-loads its own rule file; the split is only honest if that copy carries it too.*

**Recovery Playbook if Broken or Overwritten:**
1. Restore the clause in all eight platform files, not just `AGENTS.md`: each assistant loads exactly one of them.
2. Keep the wording “names the half it did not run”: `verify-agent-config` matches that phrase, and a synonym does not satisfy it.
3. Run `npm run verify:agent-config` and `npm run verify:prompts` after any edit here, then `npm run regen:ledgers` for the rendered ledger.

## AGENTS 2026-12-01d — AGENTS.md Fits Its Budget With Room to Spare
Prompt:     AGENTS.md @ 9de30982
Why:        Adding the honest-split sentence took `AGENTS.md` to 64 bytes under its 40 KB per-request budget, so the next chat to add one rule would have been blocked by the ceiling rather than by the rule itself — and a budget that forces an…
Changed:    Compresses wordy prose across §0, §1, §2, §3.1, §4.2, §5.3, §6 and §8 — long synonym lists, repeated qualifiers and scaffolding like “creates a hybrid packaging situation” — with no rule dropped, the same prohibitions kept in place, and every pinned token (`Refraining from pushback`, `never by force-push`, “Releases…
Status:     active

**Protected Invariants:**
- `AGENTS.md` must contain `Refraining from pushback`, `never by force-push` — *Compression must not quietly drop a guardrail: these two are the tokens `verify:prompts` and `verify:improvements` match, and they went missing once during this edit.*

**Recovery Playbook if Broken or Overwritten:**
1. Restore the prose from git rather than re-deriving it: the compressed wording was chosen against the pinned tokens, not from a style rule.
2. Keep every prohibition and limit that was there before the trim; only synonym lists, repeated qualifiers and framing sentences were removed.
3. Check the budget after any edit with `npm run verify:agent-config`, which prints the byte count against the 40 KB ceiling.

## agent-optimization-audit 2026-12-02a — Agent Optimization Audit — Concurrency, Scoped Carriers And A Gate Cell Per Finding
Prompt:     prompts/preflight/uni/run/agent-optimization-audit.md @ fdc337e9
Why:        Run 4 scored this multi-agent configuration 84/100 while every one of the six summary rule files omitted the claim protocol — two agents on two platforms could take the same plan, and the audit had no column in which that could appear.…
Changed:    Rule 6 now reads `AGENTS_BUDGET_BYTES` from `scripts/verify-agent-config.ts` instead of remembering a number, and warns at 85% of budget before failing above it. The scope gains the scoped rule files, Aider as a carrier, and the instruments themselves as inputs.…
Status:     active

**Protected Invariants:**
- `prompts/preflight/uni/run/agent-optimization-audit.md` must contain `Concurrency safety (the point of a multi-agent tree)`, `Collision simulation`, `AGENTS_BUDGET_BYTES`, `Instrument parity with the gate's constants`, `gate: <invariant id|none>` — *Each pinned line is a defect run 4 missed and nothing else in the repository measures: claim coverage across platforms, a collision a reader can replay, a budget taken from the…*
- `prompts/preflight/uni/run/read/agent-optimization-audit-readme.md` must contain `matrix rows`, `concurrency` — *The companion readme is what the next human reads before the prompt; if it still describes eight root files the matrix has been quietly narrowed again.*

**Recovery Playbook if Broken or Overwritten:**
1. Restore the prompt from git rather than re-deriving it: rules 21–28, the `C`/`S` columns and the nine-dimension score table were chosen against the findings run 4 produced.
2. Keep rule 24 reading `AGENTS_BUDGET_BYTES` from `scripts/verify-agent-config.ts`; restating a byte number is what made the audit contradict its own gate.
3. Keep the two permitted commands in §1. A read-only audit that may not run the read-only gate can only report opinions about enforcement.

## release-recovery 2026-12-02b — Preflight Coverage — Reports, Triage Families And Gates An Agent Can Run
Prompt:     prompts/preflight/uni/run/release-recovery.md @ 2532c230
Why:        The collection asked an agent to run it whole while three of the steps it named did not exist, and three completed steps had promised artifacts that were never written: `a11y-setup` finished with no `reports/a11y-baseline.md`, `ci-guide`…
Changed:    Adds the three missing steps: `release-recovery` (`run/release-recovery.md`, no `human_signoff` by design — the recovery is the one-way clock), `platform-check` (web, PWA update, export/deep-link and native a11y on a served build) and `data-lifecycle` (erase, storage quota and engine parity);…
Status:     active

**Protected Invariants:**
- `prompts/preflight/uni/manifest/preflight.manifest.json` must contain `"coverage": {`, `"release-recovery"`, `"platform-check"` — *The coverage block is the register the lint rules read, so deleting it makes the report and triage checks skip instead of fail;…*
- `prompts/preflight/uni/scripts/preflight-lint.mjs` must contain `coverage.reports`, `coverage.triage`, `coverage.excludedGates` — *These three fields are the difference between a structural pass and a coverage check: without them the lint validates names while a report, a family or a gate can lose its owner.*
- `prompts/preflight/uni/reports/ci-health.md` must contain `REFLOW-BROWSER:`, `CHUNKS:` — *The report contract asks for a measured verdict per gate, not a summary; these two rows are what a later run compares and what the `CI` triage line describes.*

**Recovery Playbook if Broken or Overwritten:**
1. Restore the manifest, schema, lint and reports as one set: the `coverage` register names steps and reports that the lint and the steps resolve, so a partial restore leaves a rule pointing at a step that no longer exists.
2. Keep `release-recovery` free of `human_signoff`: recovery is the one-way clock an agent runs, and its owner rows belong to `release-plan`'s `HUMAN_ITEMS` block instead of making the step a human gate.
3. Keep the browser rows `UNVERIFIED` until a real sweep writes them: the baseline and re-check were rebuilt from the two machine gates, and inventing a browser pass is the report contract's own failure.
4. Run `npm run preflight:gen -- --write` after a manifest edit and then `npm run preflight:lint`; the launcher, template and `pf-release-uni.md` are derived, and a hand edit there fails `verify:readmes`.

## master_system_prompt 2026-12-01e — Self-Solve Is the Default, Failures Included
Prompt:     prompts/master_system_prompt.md @ 43c9db22
Why:        The canonical prompt resolved ambiguities for an agent but said nothing about a failure it could fix itself, so an owner running long or judge-driven work re-entered every red gate by hand.…
Changed:    §1's self-solve bullet now covers failures as well as ambiguities: a red gate, a failing test, a type error, a broken build, a flaky spec and a resolvable merge conflict are the next thing to fix, and not asking is the default.…
Status:     active

**Protected Invariants:**
- `prompts/master_system_prompt.md` must contain `Self-Solve First — Failures Included`, `docs/MISSION_GOALS.md` — *The whole point is that a failure is fixed rather than reported; a rewrite that drops the phrase or the pointer puts the ask-first habit back in every chat.*
- `docs/MISSION_GOALS.md` must contain `STEP 0 — before claiming anything`, `SELF-SOLVE — default` — *The template is the paste-ready copy of the rule: the step that clears the tree before the claim, and the clause the judge reads as the agent's standing instruction.*

**Recovery Playbook if Broken or Overwritten:**
1. Restore the §1 bullet from git, keeping both halves: the default (fix what you can) and the closed stop list. A version with the default alone lets a run guess past a missing credential.
2. Keep the pointer to `docs/MISSION_GOALS.md`; the template and the rule drift apart if only one of them names the other.
3. Run `npm run regen:ledgers`, `npm run verify:prompts` and `npm run verify:agent-config` after any edit here.

## agent-optimization-audit 2026-12-02d — Agent Optimization Audit — Transitive Cost, Route Truth And Honest Stamps
Prompt:     prompts/preflight/uni/run/agent-optimization-audit.md @ 64558cba
Why:        Run 6 scored 89/100 and its own report proved the ruler was short in three places. It measured `AGENTS.md` at 36,679 B while the file it tells every agent to read first orders two more (63,000+ B before the first edit);…
Changed:    Adds rules 29–31: transitive first-read cost (a carrier that orders another read owns its bytes in the per-request total, with a HIGH when the obligate set alone is over `AGENTS_BUDGET_BYTES`), navigation truth (every route page resolves its paths and re-measures its byte claims, and a carrier missing from a route…
Status:     active

**Protected Invariants:**
- `prompts/preflight/uni/run/agent-optimization-audit.md` must contain `Transitive first-read cost`, `Navigation truth`, `Header-stamp truth`, `prompt v6`, `route docs re-measured` — *Each pinned line is a defect run 6 missed while scoring the tree 89/100: the route cost, the stale cursor, the false stamp, and the report header that tells a reader which ruler…*
- `prompts/preflight/uni/run/read/agent-optimization-audit-readme.md` must contain `63,982`, `transitive` — *The readme is what the next human reads before running the step; if it still describes single-file cost, the prompt has been narrowed back without anyone noticing.*

**Recovery Playbook if Broken or Overwritten:**
1. Keep rule 29 reading the obligate set from the carrier itself and the budget from `scripts/verify-agent-config.ts`; restating either number is how v3 and v4 drifted from the gate.
2. Keep rule 30 re-measuring with `wc -c` at write time. A route page is the one file a new agent trusts before it trusts anything else; a remembered number there is worse than no number.
3. Keep rule 31 comparing the stamp with `git log -1 --format=%cs`. Bumping a stamp by hand without that comparison is how `AGENTS.md` advertised a date its text no longer had.

## audit 2026-12-02e — Attribution Audit — Self-Repair Contract, Findings Report And Severity Counts
Prompt:     prompts/preflight/uni/run/audit.md @ 77178856
Why:        The step could repair the notices in place and still finish with a pass-shaped banner while a licence decision, or a stale inventory, went unrecorded;…
Changed:    The exit contract is now three-state: `OK` only when the notices match the lockfile and `## Unresolved` says `None.`, `FLAG` for a legal call the step cannot make, and `STEP_BLOCKED` for input it cannot read.…
Status:     active

**Protected Invariants:**
- `prompts/preflight/uni/run/audit.md` must contain `# Per-Release Attribution And Licensing Audit`, `Self-Repair Boundary`, `Findings Report (required every run)`, `Missing or stale rows are repaired, not reported.`, `Never emit `OK` while `## Unresolved` holds anything`, `SEVERITY: crit=<n> high=<n> med=<n> low=<n> info=<n>`, `ATTRIBUTION: PASS|FLAG (unresolved=<n>)` — *The whole point of this revision is that a run which cannot self-solve says so: the report requirement, the severity line, the triage line and the no-OK-with-unresolved rule are…*
- `prompts/preflight/uni/run/read/audit-readme.md` must contain `Flag signal:`, `A `FLAG` is not a pass.` — *The readme is what the next human reads before running the step; if it still promises only a pass or a block, the FLAG outcome has been quietly dropped.*
- `prompts/preflight/uni/reports/attribution-audit.md` must contain `## Verdict`, `## Unresolved`, `SEVERITY: crit=0` — *The run record is the file a person opens before tagging; an entry without `## Unresolved` reads as clean, which is the failure this report exists to stop.…*
- `prompts/preflight/uni/scripts/preflight-final-report.mjs` must contain `WART_TOTAL crit=`, `WART_GATE: UNKNOWN`, `unknown is not zero` — *The aggregation has to keep distinguishing unknown from zero, or an unmeasured step reads as a clean one in the table the owner trusts at tag time.*

**Recovery Playbook if Broken or Overwritten:**
1. Restore `prompts/preflight/uni/run/audit.md` with the three-state exit contract, the Self-Repair Boundary, §5 Findings Report and the `SEVERITY:` line; a two-state OK/STEP_BLOCKED version is the regression this entry prevents.
2. Keep `reports/attribution-audit.md` declared in `preflight.manifest.json` (`report`), listed in `coverage.reports`, and mapped to the `ATTRIBUTION` family in `coverage.triage` — `preflight-lint` fails when a declared report or triage family loses its owner.
3. Keep the `## Unresolved` precondition in `prompts/preflight/uni/run/release-plan.md`: a `FLAG` from this step is not a pass, and the tag waits until a person clears it.

## pf-launcher-uni 2026-12-02f — PreFlight — Every Step Writes The Report The Final Report Links
Prompt:     prompts/preflight/uni/pf-launcher-uni.md @ 60520c49
Why:        Twenty-four of thirty steps left no report behind, and the aggregator recovered paths by matching backticked prose in each step instruction, so a step that never wrote a report looked like a step with nothing to read rather than an…
Changed:    Every manifest step now declares `report: reports/<step>.md`, and its prompt writes that file on every run — blocked runs included — with `## Verdict`, `## Inventory`, `## Unresolved` (an explicit `None.` when clear), `## Files Changed` and a `SEVERITY:` line reconciling with `preflight-log.mjs --severity`.…
Status:     active

**Protected Invariants:**
- `prompts/preflight/uni/scripts/preflight-final-report.mjs` must contain `WARTS_REPORT_MISSING=`, `WART_GATE: UNKNOWN`, `const reportPathOf = (step) => (typeof step.report === 'string' ? step.report : null);` — *The gate is the only place the release learns a step left no report; a prose fallback or a warn-only line reintroduces exactly the silent pass this entry exists to prevent.*
- `prompts/preflight/uni/scripts/preflight-lint.mjs` must contain `declares no report` — *A new step can be added with no report at all unless the linter refuses it, and then the final report has nothing to link for it forever.*
- `.github/workflows/release.yml` must contain `Refuse the release while a PreFlight wart is open` — *The gate only matters where the tag is cut; leaving it to a human to run by hand is how a release ships with an unmeasured step.*
- `prompts/preflight/uni/pf-launcher-uni.md` must contain `Every step writes the report its manifest `report` names` — *The launcher is the contract every runner reads; if it does not say each step owes a report, prompts drift back to writing files only when convenient.*

**Recovery Playbook if Broken or Overwritten:**
1. Keep `report` on every manifest step and keep `coverage.reports` owning the ones lint can enforce presence for; a step without a report path cannot be linked or found missing.
2. Keep `preflight-final-report.mjs` failing closed on `WARTS_REPORT_MISSING` and on missing counts — unknown is not zero is the whole contract.
3. Keep the `preflight:report -- --gate` step in `.github/workflows/release.yml` before packaging, and keep `allow_warts` the only override, defaulting to false.

## master_system_prompt 2026-12-03a — Clock Line — Real Central Time Directly Under ALIGNED
Prompt:     prompts/master_system_prompt.md @ 6d0b12b1
Why:        The opener named the protocol but never said when the reply was written, so a reply carried no clock of its own and the owner inferred recency from the chat.…
Changed:    Section 0 adds a required clock line: the line under `ALIGNED` is `NOW: <YYYY-MM-DD HH:MM CST|CDT>`, the real current date and time in Central USA time (`America/Chicago`), read from the environment clock when the reply is written and never estimated, recalled from context or copied from an earlier reply.…
Status:     active

**Protected Invariants:**
- `prompts/master_system_prompt.md` must contain `Clock Line (Required Directly After `ALIGNED`)`, `America/Chicago`, `never estimated` — *Without the line in the canonical prompt no platform emits it, and wording that allows estimating a clock is how an invented time gets printed as if it were now.*
- `AGENTS.md` must contain `NOW: <YYYY-MM-DD HH:MM CST|CDT>`, `The opener is an ordered block` — *AGENTS.md is the copy Freebuff and Codex load; if it does not place the clock line under ALIGNED, PLANS: lands where the clock belongs.*
- `docs/agent/HANDOFF_PROTOCOL.md` must contain `real current Central USA date and time` — *The PLANS: status line is emitted right after the clock line, so GEMINI.md has to name which line that is or the status lands under ALIGNED again.*

**Recovery Playbook if Broken or Overwritten:**
1. Restore section 0 of `prompts/master_system_prompt.md`: the clock line, the read-only reply that keeps it, and the numbering that puts `PLANS:` third.
2. Keep `NOW: <YYYY-MM-DD HH:MM CST|CDT>` in every platform copy and in `AGENTS.md` section 7, then re-copy `.roorules` to `.roo/rules/project.md` and re-measure the byte figures in `docs/agent/AGENT_READING_MAP.md` with `wc -c`.
3. Run `npm run rules:load`, `npm run regen:ledgers`, `npm run verify:prompts` and `npm run verify:agent-config` after any edit here.

## FREEBUFF 2026-12-03b — Freebuff Platform Page — The Runner Rules Move Out Of The Shared Files
Prompt:     FREEBUFF.md @ f926c6ed
Why:        Every other platform had a rule file of its own and Freebuff had none, so its runner facts were scattered through `AGENTS.md` and the preflight launcher.…
Changed:    `FREEBUFF.md` is added beside `GEMINI.md`, led by the condensed verification report (`Verified: PASS` or `Verified: FAIL — <the check that failed>`, never a gate list, command line, count or timing) and followed by what is true of this runner only: a five-minute SYNC shell with no background mode, a worktree that…
Status:     active

**Protected Invariants:**
- `FREEBUFF.md` must contain `Verified: PASS`, `prompts/master_system_prompt.md`, `AGENTS.md` — *The page exists for the one-verdict report and for the pointer that binds it to the three documents; without either it reads as an optional extra rather than a rule.*
- `AGENTS.md` must contain `Freebuff-Specific Rules`, `FREEBUFF.md` — *Freebuff loads `AGENTS.md` and never this filename, so the pointer there is the only thing that makes the page reachable.*
- `scripts/verify-agent-config.ts` must contain `path: 'FREEBUFF.md'` — *A carrier outside the gate drifts silently; the entry is what keeps every shared invariant applying to the new file.*

**Recovery Playbook if Broken or Overwritten:**
1. Recreate `FREEBUFF.md` beside `GEMINI.md`: the one-verdict verification rule first, then the runner sections, then the shared non-negotiables copied from `AGENTS.md`.
2. Restore the pointer in `AGENTS.md` section 1 and the `FREEBUFF.md` row in `docs/agent/AGENT_READING_MAP.md` section 2, re-measured with `wc -c`.
3. Run `npm run rules:load`, `npm run regen:ledgers`, `npm run verify:agent-config` and `npm run verify:prompts` after any edit here.

## FREEBUFF 2026-12-03c — The Freebuff Page Pins Its Runner Rules And Points At The Live Path
Prompt:     FREEBUFF.md @ 3e1f8f6d
Why:        The first Freebuff page carried its runner rules in prose the gate never read: the five-minute cap, the sandbox reset, the single Cloud browser and the secrets route could all be deleted in a tidy-up with every check green.…
Changed:    `FREEBUFF.md` now names GitHub Pages from `release` as the live site and `npm run sites:stage` as an optional publish path only; it names `cloud_git` for push, since a bare `git push` has no credentials, the refused-push recovery (`git commit --no-edit` concludes a hook-left merge, plan files under `docs/plans/` are…
Status:     active

**Protected Invariants:**
- `FREEBUFF.md` must contain `Verified: PASS`, `background process type is unavailable`, `never by a name pattern`, `Cloud browser panel is the only browser`, `Settings → Project settings → Secrets`, `cloud_git`, `never the shipping route` — *These are the runner-only rules: the one-verdict report, the five-minute shell, the sandbox reset, the single browser, the secrets route, the real git tool, the live path and the…*
- `FREEBUFF.md` must contain `prompts/master_system_prompt.md`, `AGENTS.md`, `npm run rules:load` — *The page is reached only through `AGENTS.md` §1, so it has to send the session back to the three binding documents and the command that loads them.*

**Recovery Playbook if Broken or Overwritten:**
1. Restore the eight pinned runner lines in `FREEBUFF.md` first, then the shared non-negotiables, copied from `AGENTS.md` rather than paraphrased.
2. Keep the row in `docs/agent/AGENT_READING_MAP.md` §2 stating the page's measured bytes and that it is reached through a pointer, not auto-loaded.
3. Run `npm run rules:load`, `npm run regen:ledgers`, `npm run verify:agent-config` and `npm run verify:prompts` after any edit here.

## master_system_prompt 2026-12-04a — The Master Prompt Points Its Logging Rules At The Decision Ledger
Prompt:     prompts/master_system_prompt.md @ working-tree
Why:        §1 still told every model to log work in `src/domain/improvements/` and gave the boot lock a registry path that no longer owns it. The improvement ledger retired into `docs/decisions/decisions.json`, so the binding prompt was naming a…
Changed:    The Boot-Entry Lock bullet now names `src/domain/bootEntryLocks.ts`, and the two logging bullets became one Decision Ledger rule plus one Triage rule: record a settled cross-cutting choice as a `soft`, `rule` or `gated` row in `docs/decisions/decisions.json` gated by `npm run verify:decisions`, ask the owner when it…
Status:     active

**Protected Invariants:**
- `prompts/master_system_prompt.md` must contain `src/domain/bootEntryLocks.ts`, `docs/decisions/decisions.json`, `npm run verify:decisions`, `src/domain/promptRegistry.ts`, `PROMPT_CHANGES.md` — *These five strings are the whole point of the revision: the boot lock path, the ledger that replaced the improvement log, the gate that reads it, and the prompt ledger that still…*

**Recovery Playbook if Broken or Overwritten:**
1. Restore the two §1 logging bullets from this entry: the Decision Ledger rule and the Triage rule, plus the `src/domain/bootEntryLocks.ts` path in the Boot-Entry Lock bullet — and change nothing else in that protected file.
2. Run `npm run regen:ledgers`, `npm run verify:prompts` and `npm run verify:decisions` after any edit here.

## start_new_backlog_prompt 2026-12-04a — The Start-Backlog Prompt Logs Decisions Instead Of Improvement Entries
Prompt:     prompts/start_new_backlog_prompt.md @ working-tree
Why:        The prompt told the owner to log a significant change as an entry under `src/domain/improvements/` and then run `regen:ledgers` and `verify:improvements`, all of which the decisions-ledger retirement removed.
Changed:    That instruction now records a settled cross-cutting choice as a `soft`, `rule` or `gated` row in `docs/decisions/decisions.json` and runs `npm run verify:decisions`, and says the prompt ledger `PROMPT_CHANGES.md` is generated from `src/domain/promptRegistry.ts`. Nothing else in the prompt changed.
Status:     active

**Protected Invariants:**
- `prompts/start_new_backlog_prompt.md` must contain `docs/decisions/decisions.json`, `npm run verify:decisions`, `src/domain/promptRegistry.ts` — *The logging line is the only part of this prompt the retirement touched, so those three strings are what keeps it from reverting to the deleted registry.*

**Recovery Playbook if Broken or Overwritten:**
1. Restore the one logging line from this entry; leave the rest of the prompt alone.
2. Run `npm run regen:ledgers` and `npm run verify:prompts` after any edit.

## resume_backlog_plan_prompt 2026-12-04a — The Resume-Backlog Prompt Logs Decisions Instead Of Improvement Entries
Prompt:     prompts/resume_backlog_plan_prompt.md @ working-tree
Why:        The resume prompt carried the same dead instruction to write an improvement entry and run `regen:ledgers` plus `verify:improvements`, which the decisions-ledger retirement replaced.
Changed:    That instruction now records a settled cross-cutting choice as a `soft`, `rule` or `gated` row in `docs/decisions/decisions.json` and runs `npm run verify:decisions`, and names `src/domain/promptRegistry.ts` as the source of the generated `PROMPT_CHANGES.md`. Nothing else in the prompt changed.
Status:     active

**Protected Invariants:**
- `prompts/resume_backlog_plan_prompt.md` must contain `docs/decisions/decisions.json`, `npm run verify:decisions`, `src/domain/promptRegistry.ts` — *Same single logging line as PRM-036: those three strings are the whole revision, and a revert would send the next run back to the deleted registry.*

**Recovery Playbook if Broken or Overwritten:**
1. Restore the one logging line from this entry; leave the rest of the prompt alone.
2. Run `npm run regen:ledgers` and `npm run verify:prompts` after any edit.

## fix_error_log_prompt 2026-12-04a — The Fix-Error-Log Prompt Records A Decision Instead Of An Improvement Entry
Prompt:     prompts/fix_error_log_prompt.md @ working-tree
Why:        The prompt told the run to log any significant fix in `src/domain/improvementRegistry.ts` and `IMPROVEMENTS.md` and then run `npm run verify:improvements`, all of which the decisions-ledger retirement removed.
Changed:    That instruction now records a settled cross-cutting choice as a `soft`, `rule` or `gated` row in `docs/decisions/decisions.json` and runs `npm run verify:decisions`, and says routine fixes are not logged. Nothing else in the prompt changed.
Status:     active

**Protected Invariants:**
- `prompts/fix_error_log_prompt.md` must contain `docs/decisions/decisions.json`, `npm run verify:decisions` — *One logging sentence is the whole revision, so those two strings are what keeps the prompt from sending a run back to the deleted registry.*

**Recovery Playbook if Broken or Overwritten:**
1. Restore the one logging sentence from this entry; leave the rest of the prompt alone.
2. Run `npm run regen:ledgers` and `npm run verify:prompts` after any edit.

## agent-optimization-audit 2026-12-04b — Agent Optimization Audit — Measured Loading Parity And Generated-Carrier Parity
Prompt:     prompts/preflight/uni/run/agent-optimization-audit.md @ working-tree
Why:        One day after run 6 scored the tree 89/100, the repository restructured the very surface that run audited: nine of the ten carriers became renders of `CORE_DIGEST.md` plus one page per platform, the budget dropped from 40 KiB to a decimal…
Changed:    Adds rules 32 (measured loading parity: the 24,000-byte decimal per-file cap, the whole-line cut that erases an over-long line, the aggregate demotion between 54,925 B and 69,599 B, no `@` expansion, a per-turn rebuild on Antigravity and a once-per-session read on AI Studio, sourced from…
Status:     active

**Protected Invariants:**
- `prompts/preflight/uni/run/agent-optimization-audit.md` must contain `Measured loading parity`, `Generated-carrier parity`, `regen:agent-config -- --check`, `prompt v6` — *Each pins a fact the restructure created and v5 would have got wrong: the measured cap shape, the render that silently reverts a hand-edit, the check that proves it, and the…*
- `prompts/preflight/uni/run/read/agent-optimization-audit-readme.md` must contain `v6 additions`, `measured loading parity` — *The readme is read before the prompt; if it still lists eight root files and 40 KB, the administration of this step has drifted from the tree it audits.*

**Recovery Playbook if Broken or Overwritten:**
1. Restore rules 32–33 and the readme's v6 bullet from this entry; both were written against measured behaviour, not vendor documentation.
2. Keep `npm run regen:agent-config -- --check` in §1. A parity rule with no way to run the render is an opinion about generation.
3. Keep the digest clause `Leave a blank line before`; it is the only place the spacing rule reaches the nine generated carriers.

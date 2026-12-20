<!-- DO_NOT_REMOVE_WITHOUT_CONFIRMATION: true -->
# Resume Backlog Plan Prompt

> **Protection & Execution Rule (`DO_NOT_REMOVE_WITHOUT_CONFIRMATION`):**
> Whenever the user asks you to read, load, or run this file, **immediately execute this workflow once** without asking for confirmation (unless blocked by an unresolvable ambiguity).
> **Do not delete, move, overwrite, or remove this file from `/prompts/` without explicit user confirmation.**

---

## Execution Continuity (Milestone Runs)

- A milestone is a progress note in the work order — **not a turn boundary and not a stopping point**. Do not run the full `npm run verify` + `npm run build` + `npm run verify:chunks`, log the registry entry, commit or push after each milestone: batch those gates and the commit once, at the end of the run.
- After each milestone, start the next one in the same run. Do **not** ask whether to continue, do **not** summarise-and-hand-back, and do **not** stop merely because the milestone you just finished looked green.
- The run ends only when **every** open work order and plan in `AskKim/staging/plans/` is empty, or when the run's own budget is exhausted. **Scope:** that condition bounds *this* workflow's run once it has started — it is not a project-wide gate. An agent asked to repair, test, document or maintain existing code may work while work orders and plans are open; it only has to avoid clobbering their files. Closing one work-order file is not completion: re-scan `AskKim/staging/plans/workorder-*.yaml` and the legacy `handoff-*.yaml` after every closure, because more than one topic can be open at once and a `[DONE]` file you just finished says nothing about the others. Budget is the only acceptable reason to stop with work left; when that happens, say plainly which milestones landed, which remain, and that budget — not a blocker — ended the run.
- Known forward blockers (a missing dev dependency, a harness that needs jsdom, an unavailable SDK) are reported at the end as limitations, never used to end the run early. Add the dependency the milestone needs and note it.

---

## Objectives

1. **Load & Internalize Master System Prompt**
   - Read `prompts/master_system_prompt.md` completely and internalize all execution, architecture, type safety, and coding invariants before taking any action.

2. **Review Active Implementation Plan**
   - Inspect `AskKim/staging/plans/active-backlog-plan.md` (or any other active plan file in `AskKim/staging/plans/` excluding `docs/plans/suggestions-backlog.md`) to determine current progress, completed steps, and the next pending task.
   - **If no active plan file exists in `AskKim/staging/plans/`:** Check for open work orders — any `workorder-*.yaml` or legacy `handoff-*.yaml` in `AskKim/staging/plans/` whose `status:` block still contains `[WIP]` or `[TODO]`. List **every** open work-order file (`workorder-*` and legacy `handoff-*`) before picking one — reading a single file is how a second open work order gets reported as `NO PENDING WORK` while it still has work in it. If one exists, continue that work order's `next_action` rather than starting a new backlog item, checkpoint the work order as each step finishes, then re-scan the directory and continue the next open one. Only when no `workorder-*.yaml` or legacy `handoff-*.yaml` anywhere still has `[WIP]`/`[TODO]` steps, stop this workflow and read/execute `prompts/start_new_backlog_prompt.md`.

3. **Execute Next Implementation Step**
   - Implement the next pending task in the plan while adhering strictly to project standards, code quality, `prompts/master_system_prompt.md` invariants, and test coverage.
   - Run relevant tests (e.g., via `bun test` / `npm test` as applicable), typechecks, and verification checks after changes.

4. **Post-Task Review & Plan Lifecycle**
   - Perform a rigorous self-review covering:
     - **Stability:** Edge cases, defensive guards, and regression safety.
     - **Memory Management:** Cleanup of object URLs, OPFS file handles (`try/finally` `.close()`), event listeners, timers, subscriptions, and bounded pedigree/state footprints.
     - **Error Handling:** Typed/graceful recovery paths, user-visible error surfacing where appropriate, and zero silent swallows or uncaught rejections.
     - **Alignment:** Strict compliance with the active plan, backlog entry requirements, and `prompts/master_system_prompt.md`.
     - **Performance Optimization:** Bundle impact, off-thread/lazy execution, and minimal redundant renders or allocations.
   - **If all objectives in the active plan are fully satisfied:**
     - Record any settled cross-cutting decision (especially anything affecting bootability, loading, storage, or memory) as a `soft`, `rule` or `gated` row in `docs/decisions/decisions.json`, then `npm run verify:decisions`; prompt guardrails are `gated` rows in the same ledger.
     - Delete the active implementation plan file in `AskKim/staging/plans/`.
     - Remove the corresponding completed item(s) from `docs/plans/suggestions-backlog.md` (updating remaining counts/numbering cleanly).
     - Land the work on `main` yourself (§8 Landing Authority) and confirm it against `origin/main`, then close with the `STATUS:` line and the `Need from you:` last line from `AGENTS.md` §7–§8, reporting the landed SHA — never `Complete: [Task Name]`.
   - **If work remains ongoing:**
     - Note progress in the active implementation plan file in `AskKim/staging/plans/` and then continue immediately with the next milestone — progress notes and gates are batched to the end of the run, not stops (see *Execution Continuity* above). Do not end the run there.

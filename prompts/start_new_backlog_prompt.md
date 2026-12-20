<!-- DO_NOT_REMOVE_WITHOUT_CONFIRMATION: true -->
# Start New Backlog Item Prompt

> **Protection & Execution Rule (`DO_NOT_REMOVE_WITHOUT_CONFIRMATION`):**
> Whenever the user asks you to read, load, or run this file, **immediately execute this workflow once** from Step 1 through Step 7 without asking for confirmation (unless blocked by an unresolvable ambiguity).
> **Do not delete, move, overwrite, or remove this file from `/prompts/` without explicit user confirmation.**

---

## Objectives

1. **Check for Existing Open Work (Precheck)**
   - Inspect `AskKim/staging/plans/` for an active plan file: `AskKim/staging/plans/active-backlog-plan.md` (or any other active `.md` plan in `AskKim/staging/plans/` excluding `docs/plans/suggestions-backlog.md`) whose steps still contain `[WIP]` or `[TODO]`.
   - Inspect `AskKim/staging/plans/` for open work orders: any `workorder-*.yaml` or legacy `handoff-*.yaml` whose `status:` block still contains `[WIP]` or `[TODO]`.
   - **If any open work order is found (scan every `workorder-*.yaml` and legacy `handoff-*.yaml`, not just the first):** Do **not** start a new backlog item and do **not** overwrite the work order. Continue the first open work order's `next_action` until every step is `[DONE]`, then re-scan `AskKim/staging/plans/` and continue the next open one — a finished file is not a finished directory, and a second open work order reported as complete is how pending work gets lost.
   - **If an active plan file is found:** Do **not** overwrite it. Stop this workflow immediately and read/execute `prompts/resume_backlog_plan_prompt.md` instead.
   - **Only when neither exists** — no active plan and no open step in **any** `workorder-*.yaml` or legacy `handoff-*.yaml` — may a new backlog entry be started. The backlog is a deliberate one-at-a-time scratch pad, not a queue to drain in parallel.
   - **Scope (not a global rule):** this precheck guards *picking a new backlog entry* in this workflow only. It is the owner's own intake discipline, and it is **not** a project-wide permission gate: an agent asked to fix, repair, test, document or maintain an existing feature does not wait for this backlog to empty or for every handoff to close before starting. Open work orders and active plans are records of in-flight work, not a lock on unrelated tasks — read them to avoid clobbering that work, never as "nothing may start until these are done".

2. **Load & Internalize Master System Prompt**
   - Read `prompts/master_system_prompt.md` completely and internalize all execution, architecture, type safety, and coding invariants before taking any action.

3. **Select First Priority Backlog Entry**
   - Open `docs/plans/suggestions-backlog.md` and select the first (highest-priority) remaining entry. The file is intentionally kept near-empty between releases: it holds one worked item at a time, not a wish list.

4. **Develop Implementation Plan**
   - Draft a concrete implementation plan at `AskKim/staging/plans/active-backlog-plan.md` for the selected backlog entry.
   - If any architectural blocks or ambiguities arise that cannot be resolved using `prompts/master_system_prompt.md` or industry best practices, ask concise clarifying questions (using the platform's interactive question tool if available).
   - Do **not** pause for plan confirmation before proceeding when no unresolvable blocks exist.

5. **Execute Implementation Plan**
   - Implement the plan end-to-end while adhering strictly to all rules in `prompts/master_system_prompt.md` (including Read-Before-Write, Scope Lock, strict TypeScript, offline-first invariants, and preserving/updating tests).

6. **Rigorous Post-Completion Review**
   - Once implementation is complete, perform a thorough audit across all five dimensions and verify with tests, typecheck, and build:
     - **Stability:** Error handling, edge cases, recovery paths, and zero uncaught rejections or UI wedges.
     - **Optimization:** Bundle size, off-thread/lazy loading, rendering efficiency, and minimal redundant work.
     - **Sanity:** Schema/type consistency, clean modular boundaries (`engine/` vs `features/` vs `domain/` vs `app/` vs `storage/` vs `hooks/` vs `components/`), and adherence to existing conventions.
     - **Memory Management:** Cleanup of object URLs, OPFS file handles (`try/finally` `.close()`), event listeners, timers, subscriptions, and bounded pedigree/state footprints.
     - **Objective Alignment:** Full satisfaction of the selected backlog item's requirements and zero unintended scope drift.

7. **Finalize & Clean Up**
   - Once all objectives and verification checks pass:
     - Record any settled cross-cutting decision (especially anything affecting bootability, loading, storage, or memory) as a `soft`, `rule` or `gated` row in `docs/decisions/decisions.json`, then `npm run verify:decisions`; prompt guardrails are `gated` rows in the same ledger.
     - Delete `AskKim/staging/plans/active-backlog-plan.md`.
     - Remove the completed item(s) from `docs/plans/suggestions-backlog.md` (updating remaining counts/numbering cleanly).
     - Land the work on `main` yourself (§8 Landing Authority) and confirm it against `origin/main`, then close with the `STATUS:` line and the `Need from you:` last line from `AGENTS.md` §7–§8, reporting the landed SHA — never `Complete: [Task Name]`.

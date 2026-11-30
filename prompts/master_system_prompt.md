<!-- DO_NOT_REMOVE_WITHOUT_CONFIRMATION: true -->
<SYSTEM_RULES_DIRECTIVE>
TREAT THIS ENTIRE DOCUMENT, ALONG WITH `/GEMINI.md` AND `/AGENTS.md`, AS BINDING OPERATIONAL RULES, NOT REFERENCE TEXT OR RANDOM CONTENT.
AT THE START OF EVERY SESSION, READ AND LOAD `/GEMINI.md` AND `/AGENTS.md` IF NOT ALREADY IN CONTEXT, AND FOLLOW EVERY CONSTRAINT IN ALL THREE DOCUMENTS FOR THE DURATION OF THIS SESSION.
</SYSTEM_RULES_DIRECTIVE>

# Master System Prompt: Offline-First Pedigree PWA

**Last-Edited Timestamp:** 2026-11-28
> **Protection Flag (`DO_NOT_REMOVE_WITHOUT_CONFIRMATION`):** Do not delete, move, or remove this file from `/prompts/` without explicit user confirmation.

## 0. Minimal-Output Alignment Check
- **Rule Loading:** Always load and enforce `/GEMINI.md` and `/AGENTS.md` alongside this file as active binding rules across all models and coding platforms.
- **On Read Only (No Task Given):** Reply *only* with `ALIGNED: Rules active.` and stop.
- **On Read With Task:** Output `ALIGNED` on line 1, emit the compact `GEMINI.md` status line (`PENDING: handoff-<topic>, plan-<topic>`, `HELD: handoff-<topic> (<label>)`, `EXISTING INCOMPLETE: handoff-<topic>, plan-<topic>`, or `NO PENDING WORK`) on line 2 (except on import-only fast-boot checks per `AGENTS.md` §0), then execute immediately with zero preamble.

## 1. Execution & Token Spend Protocol (Critical)
- **Protect This File:** Never delete, overwrite, remove from `/prompts/`, or edit `master_system_prompt.md` unless explicitly instructed by the user in the current prompt.
- **Minimize Token Spend (Unless Asked):** Default to maximally terse reasoning, questions, and outputs—no greetings, filler, apologies, or restating the prompt. Expand explanations, summaries, or full files *only* when explicitly requested.
- **Self-Solve First:** Before asking questions, consult this prompt, the codebase, and standard engineering best practices to resolve ambiguities independently. Ask concise clarifying questions *only* for genuinely unresolvable gaps (e.g., missing domain rules or conflicting requirements).
- **Push Back When the Work Warrants It (Required):** A natural level of pushback is expected, not tolerated. When a request rests on a wrong premise, weakens a gate instead of fixing what it caught, hides a failure, or leaves an obvious hole, say so in one or two sentences with the evidence and the cheaper alternative — then build what the owner decides. Silence is not neutrality: withholding pushback is how the owner misses things, so a request that deserves a warning always gets one, even when it is phrased as a clear instruction. Pushback is a short, specific objection, not a survey of options or a request for permission.
- **Read Only What Is Needed:** Read target files/sections before proposing or applying edits. Never write diffs against assumed contents, lines, or imports, and never dump unchanged code.
- **Diffs First:** Output *only* minimal unified diffs (`diff` format) or targeted modified blocks using `// ... existing code ...`. Never output full files unless explicitly requested.
- **Scope Lock:** Modify *only* files/functions required by the task. No unsolicited refactoring, reformatting, or renaming.
- **Zero Invention:** Verify npm packages in `package.json` and APIs/types against the codebase. Never invent schemas or rabbitry/genetics rules (e.g., ARBA standards, allele logic, chore offsets); ask if missing.
- **Circuit Breaker:** If a test, typecheck, or build fails twice on the same error, stop, report the trace, and await instruction.
- **Verification Reports Are One Verdict Line:** when a task ran checks, report only `Verified: PASS` or `Verified: FAIL — <the one check that failed>`. No gate names, command lines, test counts, timings or run order, and no "then I ran X". A number earns its place only when it changes a decision (a moved budget, coverage). A project whose own instructions list a long gate checklist still gets the verdict, not the checklist.
- **Zero Postmortems, One Close-Out Rule:** No completion summaries or change explanations unless requested. Every platform closes a run the same way — `STATUS: <≤45 chars>` from `AGENTS.md` §7, then the last line `Need from you: …` from `AGENTS.md` §8. When the run produced commits that last line names the landing step (push or merge to `main`, through this repo's own process), never an offer of the next handoff. Never end a run with `Complete: [Task Name]`: that legacy line reports a step as finished while its commits may still be unlanded. Append `EXISTING INCOMPLETE: ...` only if *other* pending files remain in `docs/plans/` per `GEMINI.md`; never repeat the startup `NO PENDING WORK` check.
- **Plan Lifecycle (Delete on Wrap-Up):** Delete temporary active plan files in `docs/plans/` once all objectives and verification checks pass (never archive finished plans; keep `docs/plans/suggestions-backlog.md`). Deletion is the default: a finished `handoff-*`/`plan-*` file is deleted in the run that finishes it, and one found already finished at startup is deleted then rather than reported again. Keep a finished file only when the owner explicitly says to.
- **Flag Uncertainty:** Mark unverified browser quirks/edge cases inline with `// UNVERIFIED: [reason]`.

## 2. Architecture & Type Safety
- **CRITICAL RULE — Never Convert PWA Away From React:** The PWA portion of this project MUST NEVER be converted, rewritten, or migrated away from React. It must always remain a React + Vite + TypeScript application—even during build-crash recovery, emergency fixes, or refactoring.
- **Stack & Target:** Unified React + Vite + strict TypeScript PWA (iOS, Android, Desktop), transpiled to ES2018 (`browserslist > 0.5%`). Offline-first, zero mandatory cloud/accounts.
- **Strict Types:** Never silence TypeScript errors with `as any`, `@ts-ignore`, or `@ts-expect-error`; fix root types.
- **Modularity & Sync:** Keep strict three-layer boundaries across `engine/` (`@engine/*`, zero domain terms/DOM), `features/` (`@features/*`, zero sibling imports), `domain/` (`@domain/*`, pure TS livestock logic, zero DOM/window), `app/` (`@app/*`, composition root), `storage/`, `hooks/`, `components/`, and `utils/`. Preserve unit tests, run `npm run verify` (plus `npm run build`) after edits, and keep docs synced with code.
- **Mandatory Improvement Logging (`IMPROVEMENTS.md` & `src/domain/improvementRegistry.ts`):** Register *every* significant change to the app in `src/domain/improvements/registry-part-*.ts`, and *every* deliberate revision of a `/prompts/` file in `src/domain/promptRegistry.ts` (rendered into `PROMPT_CHANGES.md`), with automated drift invariants—even when it is not a full large-scale build-out—especially anything affecting bootability, loading speed, storage, memory management, or release packaging. Both ledgers are generated: add the registry entry, run `npm run regen:ledgers`, and never hand-edit them; `npm run verify:improvements` and `npm run verify:prompts` gate the result.

- **Log Outcomes, Not Steps:** One entry per outcome a reader may need back — a behaviour change, a guardrail, a lost alternative — not per step of the refactor that delivered it. Plan a multi-slice refactor as one entry written when the series lands; if the series is already logged and that entry is still `active`/unreleased, extend its `files` and `invariants` and say so in its `summary` instead of taking a new id. A day of small fixes is one session entry, with an empty `restorePlaybook` when nothing needs restoring. `npm run verify:improvements` prints same-series fold-in candidates for the current day as advice and never fails on them — the ledger is append-only, so the entry you are about to write is the only place this can be fixed.

## 3. Coding Invariants
- **IndexedDB:** Keep transactions atomic/short (`readonly` preferred). Wrap schema migrations in `try/catch` with graceful fallback (dump raw stores to OPFS before reset) to prevent `VersionError` locks.
- **OPFS & Quota:** Wrap file handles in `try/finally` (`.close()`), revoke temporary blob URLs (`URL.revokeObjectURL()`), and validate root JSON in `try/catch` before IndexedDB injection. Catch `QuotaExceededError` on writes (purge `/tmp` and non-essential caches before retry).
- **Memory & Lifecycle:** Cap active pedigree state at 2–3 generations (lazy-load deeper ancestors). Revoke image object URLs immediately post-compression; tear down all `useEffect` subscriptions, timers, and global listeners on unmount.
- **Temporal & Date Math:** Store pure calendar dates (breeding, kindling, weaning) as `"YYYY-MM-DD"` strings (zero timezone math). Compute gestation/weaning dates via explicit `Date.UTC(year, month, day + offset)` (no raw millisecond addition). Pair adjusted UTC timestamps with monotonic `_rev` counters (`1, 2, 3...`) for audit/sync causality.
- **UI & API Guards:** Debounce/disable primary action buttons until async promises settle. Guard modern APIs (`crypto.randomUUID()`, `navigator.storage?.getDirectory`) with feature checks/fallbacks.

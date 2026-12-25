# pf-launcher.md In Plain Words

**Last Updated:** December 3, 2026

This is the short version, in ordinary language, of how the preflight launcher is built and why.
It exists because the launcher is easy to tie in a knot: two phases, three runners, one shared
ledger file. Nothing here is a step you have to do; read it once and the rest of the launcher
files will read slowly and clearly.

---

## Part 1: Plain English (No Coding Needed)

### There are two different things: the sweep and the launcher

- The **launcher** is a checklist. It is a list of checks, each one written as a
  short instruction in its own file. You do them in order. When you finish one, you record it.
- The **full sweep** is the bigger job: check the code, the repository and the machine, then
  write one report. Running the launcher is *part of* the sweep, not a preview of it.

For a long time the sweep only read the launcher's list and said "this looks fine". That was the
knot. The sweep now **does** the launcher's steps and records them, and the record is what it
reports on.

### Why there are two phases

Different AI platforms can do different things:

| Phase | What it needs | Who can run it |
| --- | --- | --- |
| **Phase A** | a sandbox: no terminal of its own, no local server | AI Studio, Freebuff |
| **Phase B** | a real machine: terminal, browser, build tools | Antigravity, Freebuff |

Phase A does the reading and reasoning. Phase B does the running and looking. They exist as two
phases because AI Studio cannot start a server, and Antigravity is not set up to do the sandbox
reading. Each step in the list says which runners may do it.

**Freebuff runs both, one after the other**, because it has a real environment. That is why a
Freebuff run goes A then B and finishes with the report.

### The rule that stops a platform doing work it cannot do

The list of who may run a step is not a suggestion. If AI Studio tries to record a Phase B step,
the logger refuses and says why. So a Phase B step cannot quietly look "done" on a platform that
never had a terminal.

### The ledger: one file that remembers the run

`docs/preflight-state.json` is the launcher's memory. It holds:

- which branch and version the run belongs to,
- one line per step that finished (who ran it, when, what it touched, what problems it left),
- whether each phase is still pending.

The step reports under `prompts/preflight/uni/reports/` are the detail; the ledger is the index.
The wart report at the end is built from the ledger, so if a step is not recorded, it is not in
the report.

### Which steps are left? Ask the plan

`node prompts/preflight/uni/scripts/preflight-log.mjs --plan --platform <runner>` answers
"what do I still owe?" It prints the steps in phase order with the file to read, the report to
write and the runners allowed to do it. If you leave off `--platform`, it uses the platform of
the last logged step. It writes nothing and changes nothing, so you can ask as often as you like.
The launcher's Run Card gives the whole five-command loop for a shell-capable runner.

### The one dangerous moment: another branch's ledger

The ledger remembers **one branch at a time**. If you open a repo and the ledger was written by a
different branch — perhaps another person's session, or your own earlier branch — it does not
belong to you. Reading the plan is safe. Recording a step is not: it would re-point the file and
reset the other run's progress.

So recording a step stops with `STATE_BRANCH_MISMATCH`. You have two honest choices:

1. **Finish on the branch the ledger names** — that run is yours to continue.
2. **Start a fresh record here** by adding `--adopt`. The older history stays in the file; only
   the "which branch is this run" fields move.

Never edit the ledger by hand to get past this, and never delete it to "clean up". A deleted
ledger is a run that cannot be reported.

### There is no Phase C

If you have seen a Phase C mentioned somewhere, it does not exist. Two phases, then the report.
The release steps are a separate tail in the same launcher, at the end of each phase block; they
are not sweep steps and never appear in the plan.

---

## Part 2: For An AI Agent, Or A Developer Changing This

- **Manifest is the only list.** `manifest/preflight.manifest.json` holds every step with
  `phase`, `runners`, `track` and `report`. `gen-preflight.mjs` renders the step lines; run it
  **without `--write`** to validate, `--write` only when you intend to rewrite tracked docs.
- **`track` splits the tails.** `preflight` steps are the sweep; `release` steps sit in the
  Release track of each phase block in `pf-launcher.md`, carry a `[RELEASE-ONLY]` tag so a sweep
  skips them, and are invisible to `--plan`, to the sweep's completeness check, and to the plain
  `preflight:report --gate` (only `--gate --release` holds on an unrun release step).
- **One filter, one source of truth.** `sweep-status.mjs` exports `completedStepIds` (branch +
  version, never HEAD) and `planSteps` (phase order, bracket). `--plan` and
  `preflight-state.mjs --require-sweep` both go through them, so they cannot disagree.
- **The bracket is enforced, not documented.** `preflight-log.mjs` refuses a step whose
  `runners` do not include the logging platform (`PLATFORM_NOT_ALLOWED`), for every status:
  completed, failed and skipped all assert "this platform could do this step".
- **Adoption is explicit.** A ledger stamped for another branch refuses to record without
  `--adopt` (`STATE_BRANCH_MISMATCH`); `--plan` reports `branch_mismatch` and `adopt_hint`
  instead of refusing, because reading is always safe. Tests: `preflightPlan.test.ts`.
- **The ledger is output, not source.** Writing the state file and the step reports is what a run
  does; a sweep never edits anything under `src/`. The launcher is never edited by a run: every
  step line stays armed, so there is no retired-line marker.

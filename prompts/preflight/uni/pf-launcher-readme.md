# pf-launcher.md Readme

**Last Updated:** November 28, 2026

This readme is a **dual-audience** breakdown, the same shape as `docs/ARCHITECTURE_GUIDE.md`: **Part 1** explains the preflight in plain English for whoever is running a release; **Part 2** is the technical reference for an AI agent or developer changing it. Read only the part that fits you.

---

## Part 1: Plain-English Guide (No Coding Needed)

### 1. What The Preflight Is

The preflight is a release checklist that runs itself. Instead of you ticking boxes by hand, you hand one file - `pf-launcher.md` - to an AI assistant, and it works through the jobs in a fixed order and ticks each one off as it finishes.

**Two different things share the word "preflight."** `Preflight CI` is the automated `.github/workflows/preflight.yml` job that lints the prompts and manifest on every push. A full-sweep release preflight is this checklist run end to end by an agent, which is the only thing that can pass or fail a release.

The jobs come in two blocks:
- **Block A** - setup and audits that only need the files (connect the repo, accessibility, crawl metadata, modularity).
- **Block B** - checks that need a real machine: a build, the CI results, a backup that was really taken.

The sweep finishes on its own, every time. The release-only jobs - the version bump, the release checks, the recovery plan and the cut plan - sit at the end of each phase block in the same launcher under **Release track**, and you run them only when you are actually cutting a release.

### 2. What You Actually Do

1. **Hand the launcher to AI Studio.** It does Block A, then prints a line telling you where to go next.
2. **Hand the same file to Anti-Gravity** for Block B. If you are using **Freebuff**, skip the hand-off entirely: it is named in both blocks, so it runs straight through without stopping in between.
3. **When you are cutting a release,** work through the **Release track** lists at the end of each phase block in `pf-launcher.md`. They carry the version bump, the release checks, the recovery plan and the cut plan. They will not be accepted until the sweep has finished.
4. **If a job did not finish,** do not edit the file yourself. Tell the AI *"re-arm the `<job-name>` step"*. It knows how, and the checklist stays honest.

### 3. Before You Copy This To Another Repo Or Branch

Finishing a job writes a "done" record into `docs/preflight-state.json` and its reports into `prompts/preflight/uni/reports/`, never into the launcher. The launcher itself stays fully armed: it never rewrites itself. Those outputs travel with the tree, so a copy taken to a new repository - or pushed from dev to `main` or `release` - arrives with this machine's done records and reports, and the new environment silently skips the setup it never did.

So before any copy, ask the AI to **reset to stock**, or run:

```bash
node prompts/preflight/uni/scripts/gen-preflight.mjs --write   # refresh the clean copy first
node prompts/preflight/uni/scripts/preflight-reset.mjs --full  # then restore the launcher and clear the state and reports
```

The launcher prints the same reminder as its very last line after `COMPLETE`, so it is hard to miss.

---

## Part 2: AI & Developer Technical Reference

### What This File Is

`prompts/preflight/uni/pf-launcher.md` is a pure token-lean executable modular two-platform release and setup launcher (**Phase A: AI Studio \-\> Phase B: Anti-Gravity**) paired with its wiring architecture doc (`prompts/preflight/uni/pf-launcher-wiring.md`). It starts with a short **Run Card**: the runner-to-platform-name map, the five-command shell loop (`preflight-run-context.mjs`, `preflight-log.mjs --plan`, read the one step, log it with its `SEVERITY:` counts, repeat), and the rule to read one step at a time. `--plan` prints each remaining step's prompt, report path and runner bracket, and reuses the last logged platform when `--platform` is omitted. Every generated step line also prints its `Report:` path. It is backed by `prompts/preflight/uni/preflight.config.json` (static repo parameters), `prompts/preflight/uni/preflight-state.schema.json` (Schema v2), `prompts/preflight/uni/templates/pf-launcher-clean.md` (pristine copy-ready template), and 8 zero-dependency Node.js helper scripts under `prompts/preflight/uni/scripts/` (`preflight-run-context.mjs`, `preflight-state.mjs`, `preflight-log.mjs`, `sweep-status.mjs`, `preflight-rollback.mjs`, `preflight-lint.mjs`, `preflight-final-report.mjs`, `preflight-reset.mjs`). It defines standard Exit Banners (`ALIGNED | GUARDED | PHASE_A_COMPLETE | STALE_BLOCKED | STEP_BLOCKED | COMPLETE`) and supports Execution Flags (`--dry-run | --force-rerun <step_id>`). The launcher never rewrites itself: every step line stays armed at all times, and completion is recorded only in `docs/preflight-state.json` (per-step state and timestamp logging) supporting cascade-start freshness checks and resume-on-restart behavior. The duplicate guard reads that state file and skips any step already completed for the same branch, version and HEAD. Every prompt and guide module sits in `prompts/preflight/uni/run/`, while its matching `*-readme.md` mate sits in `prompts/preflight/uni/run/read/` (the authoritative module, mate and phase list is rendered by `prompts/preflight/uni/scripts/gen-preflight.mjs` into `pf-launcher-wiring.md`; never copy a step count here, or it drifts — `prompts/preflight/uni/scripts/preflight-lint.mjs` already fails on any manifest step whose prompt file or mate readme is missing).

### The Final Report And The Wart Table

Every completed step states what it leaves **unresolved** — `--severity crit=<n>,high=<n>,med=<n>,low=<n>,info=<n>`, zeros included — and `preflight-log.mjs` refuses a `completed` entry without it, so a step cannot finish without being measured. Before printing `COMPLETE`, the launcher runs `npm run preflight:report -- --write`, which renders `prompts/preflight/uni/reports/final-report.md`: one row per manifest step with its counts, the report to dig into, and the totals. A `—` row means that step reported no counts — unknown, never zero. `--gate` exits 1 while a critical or high is open and 2 while any sweep step is unknown; not-run release-track steps do not fail a sweep gate. Add `--release` (the release workflow does) to also hold on an unrun release-track step. `release-plan.md` refuses the cut on either.

### How The Step List Stays Honest

There is exactly one step list: `prompts/preflight/uni/manifest/preflight.manifest.json` (described by `prompts/preflight/uni/manifest/manifest.schema.json`). `prompts/preflight/uni/scripts/gen-preflight.mjs` renders every step-shaped thing in this folder from it — the launcher's two `PHASE_*_STEPS` blocks (every line always armed), the module summary, the wiring table, and the pristine template — and `--check` (also wired into `preflight-lint.mjs`) fails the moment one drifts. The same run renders the two `PHASE_*_RELEASE_STEPS` blocks inside the launcher, so the release tail cannot drift from the manifest either. Hand-editing a step line is pointless now: the next `npm run preflight:gen -- --write` overwrites it.

Steps come in exactly **two** types. `FIRST_TIME` is setup work, recorded once per branch and version in `docs/preflight-state.json`. `REUSABLE` runs again on every sweep that reaches it. Nothing retires in the launcher: every step line stays armed, and the duplicate guard in `docs/preflight-state.json` skips any step when `history[]` holds a `completed` entry for the same branch + version + HEAD, so a separate per-release type only forced every consumer to branch on a third case.

Each step is also sorted by the **minimum environment it needs** — never by cost — and then carries an ordered **runner bracket**: `[ai-studio | freebuff]` in Phase A (no shell, git, build or device needed) or `[antigravity | freebuff]` in Phase B (one of those *is* needed). First listed is preferred; that position is the front-loading rule, so the cheapest capable runner takes the step. `freebuff` appears in both brackets because it has a shell and no marginal cost.

### How to Use It

1. Copy `prompts/preflight/uni/templates/pf-launcher-clean.md` into `prompts/preflight/uni/pf-launcher.md` in a target repository and optionally populate static configuration parameters in `prompts/preflight/uni/preflight.config.json` (or fill inline parameters: `<repo-url>`, `<live-url>`, `<subpath>`, `<dev-branch>`, `<release-branch>`, `<branch-name>`, and `<version-tag>`). Uses `--dry-run` and `--force-rerun <step_id>` flags when needed.  
2. Ensure `prompts/master_system_prompt.md` (`aligned`) and `prompts/preflight/uni/run/guardrails.md` (`guarded`) are in place to allow the pre-payload handshake to run.  
3. Hand the launcher to **AI Studio** first to execute Phase A; AI Studio auto-seeds `docs/preflight-state.json`, logs each step, and marks Phase A complete with a timestamp. It then either prints a notice to move to the next runner or continues straight on, depending on whether its bracket names it in Phase B - a runner named in both brackets (such as `freebuff`) never stops between the blocks. If AI Studio ran in a sandbox without Git CLI (logging "sandbox-uncommitted"), copy the modified files into your local repo so Anti-Gravity can perform the automatic hash handoff.  
4. Hand the launcher to **Anti-Gravity** to execute Phase B; Anti-Gravity skips Phase A, verifies Phase A is complete and not stale (by timestamp, commit delta, or version change), automatically runs `node prompts/preflight/uni/scripts/preflight-state.mjs --write-hash` on the first Phase B run if "sandbox-uncommitted" was logged, and runs Phase B—automatically resuming at any previously failed or incomplete step if prior work is still fresh.

### The Two Tracks: Sweep And Release

`pf-launcher.md` is one file with two tracks, rendered from the same manifest. The **preflight** (sweep) steps run for any piece of work - a refactor, a docs change, an ordinary merge - and always reach the end. The **release** steps sit under each phase block as **Release track**: `release-check-p1` and `ver-update` in Phase A; `release-check-p2`, `release-recovery` and `release-plan` in Phase B. Each is marked `[RELEASE-ONLY]` in its step line, so a sweep skips them cleanly; they only run when cutting a release.

The logger will not accept a release step until the sweep has finished for the same branch and version: it checks every sweep step for a `completed` entry and refuses with `RELEASE_BLOCKED`, naming the ones still missing. Release steps do not move the phase exits.

The preflight has no human gates: a release step records `completed` on the evidence its runner gathered, and the generator rejects any `human_signoff` in the manifest.

### Resetting The Launcher (Agent Runbook)

> **If an agent is asked to "reset the launcher", "rearm `<step_id>`", "clear the flags", "reopen Phase A" or "start fresh for a new repo", work from this section and nothing else.** All commands are zero-dependency Node scripts in `prompts/preflight/uni/scripts/`; run them from the repository root.

**Never do these, whatever the request sounds like:**
- Never hand-edit a step line in `prompts/preflight/uni/pf-launcher.md`. Those lines are *generated*; the next `gen-preflight.mjs --write` overwrites them. Change `prompts/preflight/uni/manifest/preflight.manifest.json` and regenerate.
- Never use `git checkout -- .`, `git reset --hard` or `git clean` to "reset" anything. Rollback is step-scoped through `preflight-rollback.mjs`.
- Never copy the tree to another repo or branch with a stale template (refresh first, below).
- Never delete a `history[]` entry by hand and call the step re-armed. Use `--rearm <step_id>`, which removes only that step's completed entries for the current branch and version.

**Step 1 - refresh the template (always, before any copy):** `node prompts/preflight/uni/scripts/gen-preflight.mjs --write`, then `--check`, which must print `generated files in sync`. The pristine template is generated from the launcher, so a copy taken without this carries older prose and a later `--full` silently restores that older wording.

**Step 2 - pick exactly one row of the table.** They are not interchangeable, and the last column is the one that loses data.

| What the human asked for | Command | Launcher flags | `docs/preflight-state.json` |
|---|---|---|---|
| "start fresh", "new repo", "reset everything" | `preflight-reset.mjs --full` | all re-armed | **file deleted, and every file under `prompts/preflight/uni/reports/`**; no backup is kept |
| "let me run `<step_id>` again", "rearm a step" | `preflight-reset.mjs --rearm <step_id>` | untouched (every line is always armed) | that step's completed entries for this branch and version removed, plus its unshared report and its triage lines when no other completed owner remains |
| "reopen Phase A / B so it runs again" | `preflight-reset.mjs --reopen-phase A` (or `B`) | untouched | that phase's status and timestamps, keeps `history[]` |
| "clear the last error" | `preflight-reset.mjs --clear-error` | untouched | `last_error` only |
| "this is a different branch or version now" | `preflight-reset.mjs --branch <b> --version <v>` | untouched | active fields; `history[]` kept |
| "there is no state file yet" | `preflight-reset.mjs --init --branch <b> --version <v>` | untouched | creates it |

Two traps: `--branch`/`--version` is a **no-op when the values already match** (it prints `changed: false`), so use the reopen-phase row instead. And `--full` is the only operation that discards the working state: it deletes `docs/preflight-state.json` and everything under `prompts/preflight/uni/reports/` (the step reports, `final-report.md` and `_triage.md`), so the tree looks never run. It keeps no backup.

**Step 3 - read the current lines and the ledger, do not guess them.**
Every step line is an active line: `` - [ ] `[REUSABLE]` `[ai-studio | freebuff]` `step_id: <id>` - `prompts/preflight/uni/run/...md` ``. Release-track lines also carry `[RELEASE-ONLY]`; a sweep skips them. The launcher never rewrites itself, so there is no retired form. Audit with `grep -c '^- \[ \]' prompts/preflight/uni/pf-launcher.md` (must equal the manifest step count) and confirm `grep -c 'SINGLE-USE-COMPLETED' prompts/preflight/uni/pf-launcher.md` is `0`; what is done lives only in `docs/preflight-state.json` `history[]`.

**Step 4 - verify before reporting success.**
- `node prompts/preflight/uni/scripts/gen-preflight.mjs --check` → `generated files in sync`
- `node prompts/preflight/uni/scripts/preflight-lint.mjs` → `PREFLIGHT_LINT_OK`
- `node prompts/preflight/uni/scripts/preflight-run-context.mjs --branch <b> --version <v> --dry-run` → `resume_step_id` is where the next run starts. If `ai_studio_status` reads `completed` while Phase A steps are still uncompleted in `history[]`, the next run will skip them: report that instead of calling the reset clean.

**Step 5 - quote what the command actually printed.** `--full` returns `mode`, `launcher_restored_from`, `state_removed`, `reports_removed`, `reports_dir`, `dry_run`; `--rearm` returns `mode`, `step_id`, `changed` (`false` means the step had no completed entry for this branch and version and nothing to clear), `cleared_entries`, `history_entries_kept`, `reports_removed`, `triage_lines_removed`, `dry_run`; `--init`, `--clear-error` and the branch reset return `mode` plus the fields they changed. Use `--dry-run` wherever the script documents it, especially when the human has not clearly authorised a destructive step.

**Manual fallback (no scripts available).** `--full` is exactly "copy the pristine template over the launcher, remove `docs/preflight-state.json`, and delete everything under `prompts/preflight/uni/reports/`", so the older by-hand instructions still hold:

**Full Reset (Copying To A Different Website Or Repository):**

0. **Refresh To Stock Before The Copy (do this first):** the pristine template at `prompts/preflight/uni/templates/pf-launcher-clean.md` is *generated* from the launcher, so it only learns about prose or constraint changes when you regenerate. Before copying this tree to another repository, or promoting `dev` → `main` / `main` → `release`, run `node prompts/preflight/uni/scripts/gen-preflight.mjs --write` and require `gen-preflight.mjs --check` to pass. Copying with a stale template means a later `--full` silently restores older wording. The launcher prints the same reminder as its final line after `COMPLETE`.

1. **1-Command Helper:** Run `node prompts/preflight/uni/scripts/preflight-reset.mjs --full` (or with `--init`, `--clear-error`, or `--rearm <step_id>`) to perform a full reset from the pristine template.  
2. **Manual Fallback:** Start from the pristine template in `prompts/preflight/uni/templates/pf-launcher-clean.md`. The launcher is never edited by a run, so there is nothing to revert in it.  
3. Replace `<repo-url>`, `<live-url>`, `<subpath>`, `<dev-branch>`, `<release-branch>`, `<branch-name>`, and `<version-tag>` with the new site's values (or update `prompts/preflight/uni/preflight.config.json`).  
4. Delete or omit any prior `docs/preflight-state.json` and every file under `prompts/preflight/uni/reports/` so the first Phase A (AI Studio) run auto-seeds a clean state log and writes fresh reports.

**Branch-Local Reset (Copying Or Working Inside An Editable Branch):**

1. **1-Command Helper:** Run `node prompts/preflight/uni/scripts/preflight-reset.mjs --branch <branch-name> --version <version-tag>` to reset active fields while preserving `history[]`.  
2. **Manual Fallback:** The launcher keeps every step line armed, so there is nothing to edit in it; to re-run one step on that branch use `preflight-reset.mjs --rearm <step_id>`. Commit your branch edits first so `HEAD` advances cleanly, then reset only the active checkpoint fields in `docs/preflight-state.json` (`active_branch`, `target_version`, `ai_studio_status: "pending"`, `ai_studio_completed_at: null`, `ai_studio_commit_sha: null`, `improvement_log_anchor: null`, `antigravity_status: "pending"`, `antigravity_completed_at: null`, `last_error: null`) while preserving `history[]`.

### Related Files

- `prompts/preflight/uni/pf-launcher.md`  
- `prompts/preflight/uni/pf-launcher-wiring.md`  
- `prompts/preflight/uni/templates/pf-launcher-clean.md`  
- `prompts/preflight/uni/manifest/preflight.manifest.json` (single source of truth; edit this, then regenerate)  
- `prompts/preflight/uni/manifest/manifest.schema.json`  
- `prompts/preflight/uni/preflight.config.json`  
- `prompts/preflight/uni/preflight-state.schema.json`  
- `prompts/preflight/uni/scripts/` (`preflight-run-context.mjs`, `preflight-state.mjs`, `preflight-log.mjs`, `sweep-status.mjs`, `preflight-rollback.mjs`, `preflight-lint.mjs`, `preflight-final-report.mjs`, `preflight-reset.mjs`)  
- `prompts/preflight/uni/run/` and `prompts/preflight/uni/run/read/` (paired modules: the shared guardrail, the sweep steps and the release-track steps; see `pf-launcher-wiring.md` for the list)
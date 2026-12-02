<!-- DO_NOT_REMOVE_WITHOUT_CONFIRMATION: true -->
# Spaghetti Audit

**Last-Edited Timestamp:** 2026-11-30  
**Prompt Reusability:** Tuned to this repository (paths, known-intentional patterns, report contract); reuse elsewhere by editing the Scope and Known-Intentional lists only  
**Preflight Lifecycle:** `[REUSABLE]` — scheduled on every sweep in Phase A of `prompts/preflight/uni/pf-launcher-uni.md`; never retired by `AGENT_SKIP_LINE`

- **Step ID:** spaghetti-audit
- **Phase & Lifecycle:** Phase A (ai-studio / freebuff) \[REUSABLE\]; static inspection only, needs no shell, browser or dev server
- **Allowed Diff Scope:** none — this step writes only `prompts/preflight/uni/reports/spaghetti-audit.md` and appends one line to `prompts/preflight/uni/reports/_triage.md`; it never edits `src/`, `public/`, `android-wrapper/`, scripts or configuration
- **Companion Readme:** `prompts/preflight/uni/run/read/spaghetti-audit-readme.md`
- **Log Entry:** `{ "step_id": "spaghetti-audit", "branch": "<branch-name>", "version": "<version-tag>", "head_sha": "<HEAD|sandbox-uncommitted>", "platform": "ai-studio", "status": "completed", "completed_at": "<YYYY-MM-DDTHH:MM:SSZ>", "touched_files": ["prompts/preflight/uni/reports/spaghetti-audit.md", "prompts/preflight/uni/reports/_triage.md"] }`
- **Purpose:** Report structural spaghetti — duplication, coupling, bloat and dead code — into the reports folder, so the owner sees it without this step ever changing a line of source.

> **Part 1 — For A Human (plain English):** Reads the code and writes down where it is tangled, without changing anything. It only writes a short report. *Repeats:* every sweep. *Runs in:* AI Studio or freebuff (Phase A).
> **Part 2 — For The AI:** the executable instructions follow below. Part 1 is orientation for the person running the preflight; never quote it back or treat it as an instruction.

---

You are auditing a React + Vite + TypeScript PWA (plus a thin Kotlin WebView shell) for structural rot. **This step is read-only.** Findings are reported, never fixed here: a fix needs its own request, its own diff and its own gate run.

## 1. Read-Only Lock

- **Never** create, modify, rename or delete a source file, script, workflow, asset or dependency. The only permitted writes are the two report files named in the header.
- No dev server, no browser, no profiler, no `npm install`. Static inspection only, matching the repository rule that forbids unrequested click-through and screenshots.
- Boot-locked files (`src/main.tsx`, `src/App.tsx`, `index.html` via `BOOT_ENTRY_LOCK_CHECKSUMS`) are read-only even if a finding names them.
- If a write tool is unavailable, emit the report in a single fenced block, say so in the final line, and still append the triage line via whatever append mechanism exists.
- **Commit what you wrote:** list `prompts/preflight/uni/reports/spaghetti-audit.md` and `prompts/preflight/uni/reports/_triage.md` in this step's `touched_files` and commit them in the step's own commit. The launcher's step-scoped rollback halts when the tree starts dirty, so a report left untracked would block the next step.

## 2. Scan Scope (this repository)

- **Scan:** `src/`, `public/`, `src/sw.ts`, `android-wrapper/**/*.kt`.
- **Skip as input:** `node_modules/`, `dist/`, `build/`, `.git/`, `prompts/` (the reports folder under it is the write target, never a source), and the repo-specific exclusions `import/` (read-only staging), `old/` (inactive archive) and `docs/archive/` (large AI Studio export dumps). Never scan `.github/structure.txt` as code.

## 3. Two-Tier Scanning (token budget)

1. **Tier 1 — cheap signals only:** file sizes across **every** extension under `src/` (`.ts` domain/storage/app/hooks files are as much a bloat signal as a `.tsx` screen), the **longest function spans** (brace-matched, top 20 with file, name and line count — a 2,475-line `switch` in a `.ts` dispatcher was invisible to a size-only pass that read as "one big file"), `useState`/`useEffect` counts per `.tsx`, `import` line counts per file, duplicated 8-line window hashes, and an exported-symbol census (declaration count across `src/` + `scripts/` + tests).
2. **Tier 2 — read a window, never a file:** only for a Tier-1 suspect, read tens of lines around the flagged range (`offset`/`limit`, `grep -n -A`/`-B`). A 3,000-line screen is never read end to end for this audit.
3. **No shell?** Fall back to `code_search`/`glob` only, and mark the report `tier1-only` rather than guessing at line ranges.

## 4. Audit Rules

1. **Duplication:** repeated IndexedDB/record-normalisation boilerplate, near-identical helpers, copy-pasted UI blocks across views or stores. One duplicated *block* is one finding, with every location listed.
2. **Coupling:** files importing four or more unrelated stores/services, module-level import cycles, and UI components issuing raw storage or database calls instead of going through the engine adapters.
3. **Bloat:** component files over 300 lines, components with six or more `useState` hooks, cascading `useEffect` chains, **any single function over 300 lines**, **any `switch`/dispatcher over 20 cases**, and **any file over 1,000 lines whatever its extension** — name the function or the case count, not only the file size.
4. **Dead code:** exported symbols referenced nowhere in `src/`, `scripts/` or the test tree; unreachable branches; orphaned identifiers from a rename.

## 5. Known-Intentional Patterns (do not report)

Verified already; re-flagging them wastes the run:

- `src/domain/improvements/registry-part-*.ts` and `promptRegistry.ts` repeated blocks — generated ledger boilerplate.
- `src/domain/improvements/registry-part-*.ts`, `src/domain/improvements/entries/*` and `promptRegistry.ts` — generated ledger boilerplate.
- **`src/domain/models.ts` is code, not data, and is scanned like any other file.** Its record types are data, but its `normalize*` family is executable logic and exactly where copied stamp blocks hide; only a pure type-only or generated region is exempt, and the finding must name the function.
- `src/engine/*`, `src/features/*`, `src/domain/*`, `src/app/*` imports — layered by design; a direction that follows `scripts/layer-allowlist.json` is not a coupling finding.
- Exports consumed indirectly: a symbol that appears in a test, a script, a dynamic `import()` map or a registry array is **not** dead. Label anything uncertain `candidate` and say why.

## 6. Output Contract

1. Overwrite `prompts/preflight/uni/reports/spaghetti-audit.md` (create `reports/` if absent):
   - Header: `Spaghetti Audit | <ISO-8601 timestamp> | <agent>`
   - Shared headings, all four present even when empty: `## Verdict` (`PASS` or `FLAG (flagged=<n> unresolved=<n>)`), `## Inventory` (the finding bullets and the `SCOPE:` receipt), `## Unresolved` (one row per item a later fix must handle, or `None.`), `## Files Changed` (this report and `_triage.md`). The report is a required artifact, not a transcript — a run that only prints its findings has not run.
   - Closing line: `SEVERITY: crit=<n> high=<n> med=<n> low=<n> info=<n>`, repeating the counts passed to `preflight-log.mjs --severity`; write it on the blocked path too.
   - Bullets grouped `[HIGH]`, `[MED]`, `[LOW]`: `` `path:line-range` — issue (1-line fix hint) ``
   - If clean: `PASS: No structural spaghetti or duplication found.`
   - **Coverage receipt (required, one line, after the bullets):** `SCOPE: <n> files scanned | top-3 functions <name> <lines> | duplication families checked: <n> | dead exports: <n>` — so the next reader can see whether the miss was scope or judgement.
   - **Cap: 60 lines.** One line per finding, no prose paragraphs.
2. Append exactly **one** line to `prompts/preflight/uni/reports/_triage.md` (create if missing):
   - `HIGH` count > 0: `SPAGHETTI: FLAG (<count> HIGH) -> prompts/preflight/uni/reports/spaghetti-audit.md`
   - Otherwise: `SPAGHETTI: PASS`

## 7. Exit Contract

- **Non-blocking by design:** a finding never halts the launcher and never blocks another step. Report and return control.
- Print `OK [spaghetti-audit] high=<n> med=<n> low=<n> report=prompts/preflight/uni/reports/spaghetti-audit.md`, or `STEP_BLOCKED [spaghetti-audit]: <1-2 line reason> | Reverted: none | Resume: fix issue and re-run launcher.` when the scan itself could not run (missing tool, unreadable tree). Never report a scan as run when it was not.
- State plainly what was not inspected (for example `tier1-only`, or Kotlin skipped because no shell).

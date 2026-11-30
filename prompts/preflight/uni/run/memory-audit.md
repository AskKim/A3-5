<!-- DO_NOT_REMOVE_WITHOUT_CONFIRMATION: true -->
# Memory Audit

**Last-Edited Timestamp:** 2026-11-30  
**Prompt Reusability:** Tuned to this repository (paths, known-intentional patterns, report contract); reuse elsewhere by editing the Scope and Known-Intentional lists only  
**Preflight Lifecycle:** `[REUSABLE]` — scheduled on every sweep in Phase A of `prompts/preflight/uni/pf-launcher-uni.md`; never retired by `AGENT_SKIP_LINE`

- **Step ID:** memory-audit
- **Phase & Lifecycle:** Phase A (ai-studio / freebuff) \[REUSABLE\]; static inspection only, needs no shell, browser or dev server
- **Allowed Diff Scope:** none — this step writes only `prompts/preflight/uni/reports/memory-audit.md` and appends one line to `prompts/preflight/uni/reports/_triage.md`; it never edits `src/`, `public/`, `android-wrapper/`, scripts or configuration
- **Companion Readme:** `prompts/preflight/uni/run/read/memory-audit-readme.md`
- **Log Entry:** `{ "step_id": "memory-audit", "branch": "<branch-name>", "version": "<version-tag>", "head_sha": "<HEAD|sandbox-uncommitted>", "platform": "ai-studio", "status": "completed", "completed_at": "<YYYY-MM-DDTHH:MM:SSZ>", "touched_files": ["prompts/preflight/uni/reports/memory-audit.md", "prompts/preflight/uni/reports/_triage.md"] }`
- **Purpose:** Report the patterns that hurt low-RAM phones and Android WebViews — unbounded loads, leaked hooks, retained media, bundle bloat — into the reports folder, without touching source.

> **Part 1 — For A Human (plain English):** Looks for the things that make the app slow or crash on a cheap phone, and writes them down. It changes nothing. *Repeats:* every sweep. *Runs in:* AI Studio or freebuff (Phase A).
> **Part 2 — For The AI:** the executable instructions follow below. Part 1 is orientation for the person running the preflight; never quote it back or treat it as an instruction.

---

You are auditing a React PWA with an offline SQLite/IndexedDB storage stack and a Kotlin WebView shell, aimed at breeders on low-end Android devices. **This step is read-only.** Findings are reported, never fixed here.

## 1. Read-Only Lock

- **Never** create, modify, rename or delete a source file, script, workflow, asset or dependency. The only permitted writes are the two report files named in the header.
- **Static only:** no headless browser, no profiler, no dev server, no `npm install`. This matches the repository rule against unrequested click-through and screenshots; a heap claim must rest on a code path, and must say so.
- Boot-locked files (`src/main.tsx`, `src/App.tsx`, `index.html` via `BOOT_ENTRY_LOCK_CHECKSUMS`) are read-only even when a finding names them.
- If a write tool is unavailable, emit the report in a single fenced block, say so in the final line, and still append the triage line.
- **Commit what you wrote:** list `prompts/preflight/uni/reports/memory-audit.md` and `prompts/preflight/uni/reports/_triage.md` in this step's `touched_files` and commit them in the step's own commit. The launcher's step-scoped rollback halts when the tree starts dirty, so a report left untracked would block the next step.

## 2. Scan Scope (this repository)

- **Scan:** `src/`, `public/`, `src/sw.ts`, `android-wrapper/**/*.kt`.
- **Skip as input:** `node_modules/`, `dist/`, `build/`, `.git/`, `prompts/` (the reports folder under it is the write target, never a source), plus `import/`, `old/` and `docs/archive/` (staging, archive, and large export dumps).

## 3. Grep First, Read Second (token budget)

Target these patterns before opening any file: `useEffect`, `indexedDB`, `getAll(`, `openCursor(`, `createObjectURL`, `addEventListener`, `setInterval`, `setTimeout`, `ResizeObserver`, `MutationObserver`, `toDataURL`, `readAsDataURL`, `btoa(`.

Then **pair the counters per file** — `addEventListener` vs `removeEventListener`, `set*` vs `clear*`, `createObjectURL` vs `revokeObjectURL` — and read a window (`grep -n -A/-B`, `offset`/`limit`) only where a pair looks unpaired. A raw count mismatch is a lead, never a finding on its own: the repo deliberately installs some listeners once per session.

## 4. Audit Rules

1. **Unbounded loads:** full IndexedDB store reads (`getAll`) resolved into React state or into a retained array without an index bound, cursor or cap; and reads whose *peak* is the full table even when the result is trimmed afterwards.
2. **Leaked hooks:** `addEventListener`, `setInterval`, `setTimeout`, `ResizeObserver`, `MutationObserver` or WebView bridge listeners without teardown (`return () => …`, `clear*`, `removeEventListener`, `disconnect()`, `removeCallbacks`).
3. **Retained media:** `URL.createObjectURL()` without a matching revoke on every path including the error path; large base64/data-URL strings kept in state or written to IndexedDB; unoptimized assets in `public/`.
4. **Closure & bundle bloat:** whole-library imports used for one helper, heavy optional dependencies pulled into startup code, and large arrays or objects captured by an unbounded `useMemo`/`useCallback` or a module-level cache that only grows.

## 5. Known-Intentional Patterns (do not report)

Verified in the 2026-11-30 audit; re-flagging them wastes the run. Confirm the guard still exists, then move on:

- `src/storage/crashLogger.ts` window/document listeners — one install per session behind `handlersInstalled`, intended to outlive React.
- `src/storage/storageProtection.ts` connectivity listeners — deliberately outside the effect cleanup behind `browserConnectivityHooksAttached`; the effect-owned pair *is* removed.
- `src/domain/breederShowcase.ts` listeners — inside the generated popup HTML string; they die with that window.
- `src/storage/pwaUpdateManager.ts` `controllerchange`/`updatefound`/`statechange` — once-per-install by nature.
- `src/storage/capturedIdeasStore.ts` `getAll()` — bounded by `MAX_CAPTURED_IDEAS_COUNT` (500).
- `src/storage/pedigreeOcrScanner.ts` / `feedTagOcr.ts` — tesseract.js is dynamically imported inside a bounded worker with termination; that is the correct shape.
- `src/hooks/useWorkspaceStore.ts` full-snapshot hydration — the documented design, bounded by lightweight photos and `useVirtualWindow`, with a 5 s heap watchdog that clears the photo cache above 80% of the heap limit.
- Kotlin `postDelayed` handlers — each has a matching `removeCallbacks`/`removeCallbacksAndMessages`; `addJavascriptInterface` is rejected by design.

## 6. Output Contract

1. Overwrite `prompts/preflight/uni/reports/memory-audit.md` (create `reports/` if absent):
   - Header: `Memory Audit | <ISO-8601 timestamp> | <agent>`
   - Bullets grouped `[CRIT]`, `[WARN]`, `[INFO]`: `` `path:line-range` — risk (1-line mitigation) ``
   - If clean: `PASS: No memory leaks or bloat patterns found.`
   - **Cap: 60 lines.** One line per finding.
2. Append exactly **one** line to `prompts/preflight/uni/reports/_triage.md` (create if missing):
   - `CRIT` count > 0: `MEMORY: FLAG (<count> CRIT) -> prompts/preflight/uni/reports/memory-audit.md`
   - Otherwise: `MEMORY: PASS`

## 7. Exit Contract

- **Non-blocking by design:** a finding never halts the launcher and never blocks another step.
- Print `OK [memory-audit] crit=<n> warn=<n> info=<n>` with the report path, or `STEP_BLOCKED [memory-audit]: <1-2 line reason> | Reverted: none | Resume: fix issue and re-run launcher.` when the scan could not run.
- Say plainly that no heap was measured: the report is a code-path argument, not a device profile.

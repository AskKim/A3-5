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

Target these patterns before opening any file: `useEffect`, `indexedDB`, `getAll(`, `openCursor(`, `createObjectURL`, `addEventListener`, `setInterval`, `setTimeout`, `ResizeObserver`, `MutationObserver`, `toDataURL`, `readAsDataURL`, `btoa(`, `toString('base64')`, `atob(`, `JSON.stringify(`, `structuredClone(`, `queryObjects(`, `SELECT *`, `new .*Database(`, `zipSync`, `unzipSync`, `arrayBuffer()`, `readAsArrayBuffer`, `new Map(`.

Then answer two questions the pattern list cannot: **who calls this helper**, and **does the same risk exist on the other storage engine**. A risky helper is only as safe as its worst caller — `dumpRawRecordsToOpfsRecoveryBackup` was fixed for the IndexedDB caller while the SQLite migration caller kept passing whole `SELECT *` result sets — so every shared dump/backup/sanitise helper gets its call sites enumerated (`code_search` for the name) before it is cleared.

Then **pair the counters per file** — `addEventListener` vs `removeEventListener`, `set*` vs `clear*`, `createObjectURL` vs `revokeObjectURL` — and read a window (`grep -n -A/-B`, `offset`/`limit`) only where a pair looks unpaired. A raw count mismatch is a lead, never a finding on its own: the repo deliberately installs some listeners once per session.

## 4. Audit Rules

1. **Unbounded loads:** full IndexedDB store reads (`getAll`) resolved into React state or into a retained array without an index bound, cursor or cap; and reads whose *peak* is the full table even when the result is trimmed afterwards.
2. **Leaked hooks:** `addEventListener`, `setInterval`, `setTimeout`, `ResizeObserver`, `MutationObserver` or WebView bridge listeners without teardown (`return () => …`, `clear*`, `removeEventListener`, `disconnect()`, `removeCallbacks`).
3. **Retained media:** `URL.createObjectURL()` without a matching revoke on every path including the error path; large base64/data-URL strings kept in state or written to IndexedDB; unoptimized assets in `public/`.
4. **Closure & bundle bloat:** whole-library imports used for one helper, heavy optional dependencies pulled into startup code, and large arrays or objects captured by an unbounded `useMemo`/`useCallback` or a module-level cache that only grows.
5. **Serialize-then-hash whole payloads:** `JSON.stringify` of a snapshot or store followed by a byte-length pass and a SHA-256 pass holds two or three full copies of the same payload at once, and base64 (`toString('base64')` / `btoa`) multiplies every binary by 1.33. The shape that is not a finding is a streaming writer (`openOpfsFileChunkWriter`) plus an incremental hash (`createSha256Stream`), because the recorded size and digest then describe the bytes that actually reached disk.
6. **Both storage engines, and every recovery path:** the same risk must be judged on the IndexedDB path *and* the SQLite/sql.js path, and inside the paths that run while the device is already in trouble — migration failure, corruption rescue, pre-upgrade snapshot, boot load of the whole SQLite file, import/export, backup writes. A recovery path that allocates the most is the finding, even when the same code on a happy path would be fine.
7. **Pair every wait with its teardown:** a `setTimeout` id kept only in a local (`const id = setTimeout(...)`) cannot be cleared on unmount even when the author intended to; report it as a leak of the closure it holds, not just as a stray timer.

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
- `src/storage/webSqliteAdapter.ts` loading the whole SQLite file (`idbGet<Uint8Array>(IDB_PRIMARY_KEY)` → `new SQL.Database(bytes)`) — inherent to sql.js, which has no partial-file mode. Do not report the load itself; do report every *additional* whole copy layered on top of it (a snapshot, a `SELECT *` result set, a serialised string).
- `MAX_RAW_DUMP_BINARY_BYTES` (16 MB) in the rescue dump — a deliberate per-field cap that turns an oversized binary into `{ omitted: true }`; the cap is the guard, not a finding.

## 6. Output Contract

1. Overwrite `prompts/preflight/uni/reports/memory-audit.md` (create `reports/` if absent):
   - Header: `Memory Audit | <ISO-8601 timestamp> | <agent>`
   - Shared headings, all four present even when empty: `## Verdict` (`PASS` or `FLAG (flagged=<n> unresolved=<n>)`), `## Inventory` (the finding bullets and the `SCOPE:` receipt), `## Unresolved` (one row per item a later fix must handle, or `None.`), `## Files Changed` (this report and `_triage.md`). The report is a required artifact, not a transcript — a run that only prints its findings has not run.
   - Closing line: `SEVERITY: crit=<n> high=<n> med=<n> low=<n> info=<n>`, repeating the counts passed to `preflight-log.mjs --severity`; write it on the blocked path too.
   - Bullets grouped `[CRIT]`, `[WARN]`, `[INFO]`: `` `path:line-range` — risk (1-line mitigation) ``
   - If clean: `PASS: No memory leaks or bloat patterns found.`
   - **Coverage receipt (required, one line, after the bullets):** `SCOPE: <n> files scanned | largest <path> <lines> | shared helpers checked: <name list> | recovery paths checked: <list>` — a reader must be able to see what was *not* looked at from the report alone.
   - **Cap: 60 lines.** One line per finding.
2. Append exactly **one** line to `prompts/preflight/uni/reports/_triage.md` (create if missing):
   - `CRIT` count > 0: `MEMORY: FLAG (<count> CRIT) -> prompts/preflight/uni/reports/memory-audit.md`
   - Otherwise: `MEMORY: PASS`

## 7. Exit Contract

- **Non-blocking by design:** a finding never halts the launcher and never blocks another step.
- Print `OK [memory-audit] crit=<n> warn=<n> info=<n> report=prompts/preflight/uni/reports/memory-audit.md`, or `STEP_BLOCKED [memory-audit]: <1-2 line reason> | Reverted: none | Resume: fix issue and re-run launcher.` when the scan could not run.
- Say plainly that no heap was measured: the report is a code-path argument, not a device profile.
